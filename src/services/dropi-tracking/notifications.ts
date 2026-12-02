import axios from "axios";
import { db } from "@/lib/db";
import { setTimeout as pause } from "node:timers/promises";

// Channel adapter: no WhatsApp messages are sent. A future adapter can consume the same history events.
export const statusTelegramHttp = axios.create({ timeout: 10000, maxRedirects: 0, maxContentLength: 100_000, validateStatus: () => true });
export async function deliverTrackingNotifications(deadline = Date.now() + 45000) {
  // Tracking uses its dedicated bot first; the storefront's bot is only a fallback.
  const dedicatedConfigured = Boolean(process.env.TG_STATUS_BOT_TOKEN?.trim() && process.env.TG_CHAT_ID?.trim());
  const token = (dedicatedConfigured ? process.env.TG_STATUS_BOT_TOKEN : process.env.TELEGRAM_BOT_TOKEN)?.trim();
  const chatId = (dedicatedConfigured ? process.env.TG_CHAT_ID : process.env.TELEGRAM_CHAT_ID)?.trim();
  if (!token || !chatId || !/^-?\d+$/.test(chatId)) return { sent: 0, reason: "TG_STATUS_CONFIGURATION_MISSING" };
  // Telegram has no idempotency key: an interrupted send is ambiguous, not automatically safe to resend.
  await db.dropiTrackingEvent.updateMany({ where: { deliveryStatus: "SENDING", startedAt: { lt: new Date(Date.now() - 5 * 60000) } }, data: { deliveryStatus: "UNKNOWN", lastError: "INTERRUPTED_SEND_REVIEW_REQUIRED" } });
  const pending = await db.dropiTrackingEvent.findMany({ where: { deliveryStatus: "PENDING", nextAttemptAt: { lte: new Date() } }, orderBy: { createdAt: "asc" }, take: 50 });
  let sent = 0;
  for (const event of pending) {
    if (Date.now() > deadline) break;
    const claim = await db.dropiTrackingEvent.updateMany({ where: { id: event.id, deliveryStatus: "PENDING" }, data: { deliveryStatus: "SENDING", startedAt: new Date(), attempts: { increment: 1 } } });
    if (!claim.count) continue;
    try {
      const response = await statusTelegramHttp.post(`https://api.telegram.org/bot${token}/sendMessage`, { chat_id: chatId, text: event.telegramText, parse_mode: "HTML", disable_web_page_preview: true, protect_content: false });
      if (response.data?.ok === true && Number.isInteger(response.data.result?.message_id)) {
        await db.dropiTrackingEvent.update({ where: { id: event.id }, data: { deliveryStatus: "SENT", sentAt: new Date(), messageId: String(response.data.result.message_id), lastError: null } }); sent++;
        if (Date.now() + 1100 < deadline) await pause(1100);
      } else if (response.data?.ok === false) {
        const retry = Math.max(900, Number(response.data.parameters?.retry_after) || 0);
        let description = typeof response.data.description === "string" ? response.data.description : "Rejected by Telegram";
        for (const secret of [token, chatId, process.env.TELEGRAM_BOT_TOKEN, process.env.TG_STATUS_BOT_TOKEN]) if (secret) description = description.split(secret).join("[redacted]");
        const reason = `TELEGRAM_HTTP_${response.status}: ${description.replace(/[\r\n\t]/g," ").slice(0,180)}`;
        await db.dropiTrackingEvent.update({ where: { id: event.id }, data: { deliveryStatus: "PENDING", nextAttemptAt: new Date(Date.now() + retry * 1000), lastError: reason } });
        return { sent, reason };
      } else {
        await db.dropiTrackingEvent.update({ where: { id: event.id }, data: { deliveryStatus: "UNKNOWN", lastError: "TELEGRAM_RESULT_UNKNOWN" } }); return { sent, reason: "TELEGRAM_RESULT_UNKNOWN" };
      }
    } catch {
      await db.dropiTrackingEvent.update({ where: { id: event.id }, data: { deliveryStatus: "UNKNOWN", lastError: "TELEGRAM_SEND_OR_ACK_UNKNOWN" } }); return { sent, reason: "TELEGRAM_SEND_OR_ACK_UNKNOWN" };
    }
  }
  return { sent };
}
