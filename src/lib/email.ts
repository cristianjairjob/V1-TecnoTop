import { Resend } from "resend";
import { money } from "./catalog-format";

export type ConfirmationEmail = {
  orderId: string; number: string; email: string; name: string;
  total: number; shipping: number; address: string; complement: string;
  city: string; state: string; notes: string; isTest: boolean;
  items: { name: string; quantity: number; total: number }[];
};
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!);
export function orderEmailTemplate(order: ConfirmationEmail) {
  const e = escapeHtml;
  const title = order.isTest ? "Pedido de prueba recibido" : "¡Recibimos tu pedido!";
  const rows = order.items.map(item => `<tr><td style="padding:12px 0;border-bottom:1px solid #d8eaf5;word-break:break-word">${item.quantity} × ${e(item.name)}</td><td style="padding:12px 0;border-bottom:1px solid #d8eaf5;text-align:right;white-space:nowrap">${e(money(item.total))}</td></tr>`).join("");
  const delivery = [order.address, order.complement, `${order.city} / ${order.state}`].filter(Boolean);
  const text = [`TecnoTop · ${title}`, `Hola ${order.name}`, `Pedido: ${order.number}`, ...order.items.map(item => `${item.quantity} × ${item.name}: ${money(item.total)}`), `Envío: ${order.shipping ? money(order.shipping) : "Gratis"}`, `Total contraentrega: ${money(order.total)}`, "Datos de entrega:", ...delivery, ...(order.notes ? [`Notas: ${order.notes}`] : []), order.isTest ? "Este pedido es de prueba y no se despacha." : "Pagarás al recibir. Te contactaremos para coordinar tu entrega.", "Gracias por elegir TecnoTop."].join("\n\n");
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#eef8ff;font-family:Arial,sans-serif;color:#082541"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td style="padding:24px 12px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:auto;background:#fff;border-radius:18px;overflow:hidden"><tr><td style="padding:24px;background:#082541;color:#42c7ff;font-size:28px;font-weight:bold">TecnoTop</td></tr><tr><td style="padding:24px"><h1 style="font-size:25px">${title}</h1><p>Hola ${e(order.name)}, gracias por tu compra.</p><p><strong>Pedido ${e(order.number)}</strong></p>${order.isTest ? '<p style="color:#b91c1c">Este pedido es de prueba y no se despacha.</p>' : ''}<table width="100%" cellspacing="0" cellpadding="0" style="font-size:14px">${rows}</table><p>Envío: <strong>${order.shipping ? e(money(order.shipping)) : 'Gratis'}</strong></p><p style="padding:16px;background:#eef8ff;border-radius:10px;font-size:21px"><strong>Total contraentrega: ${e(money(order.total))}</strong></p><h2 style="font-size:19px">Datos de entrega</h2><p style="line-height:1.7;overflow-wrap:anywhere">${delivery.map(e).join('<br>')}</p>${order.notes ? `<p style="white-space:pre-line;overflow-wrap:anywhere"><strong>Notas:</strong> ${e(order.notes)}</p>` : ''}<p>Pagarás al recibir. Te contactaremos para coordinar tu entrega.</p><p style="color:#35526c;font-size:13px">Si necesitas ayuda, responde a este correo. Gracias por elegir TecnoTop.</p></td></tr></table></td></tr></table></body></html>`;
  return { html, text };
}

// Called only after a newly created order commits; repeated checkout requests return earlier.
export async function sendOrderConfirmationEmail(order: ConfirmationEmail): Promise<{ success: boolean }> {
  try {
    const apiKey = process.env.RESEND_API_KEY?.trim();
    if (!apiKey) { console.warn("[email] RESEND_API_KEY_MISSING"); return { success: false }; }
    if (!order.email.trim()) return { success: false };
    const client = new Resend(apiKey);
    const { html, text } = orderEmailTemplate(order);
    const { data, error } = await client.emails.send({
      from: process.env.EMAIL_FROM?.trim() || "TecnoTop <info@tecnotop.com.co>",
      replyTo: process.env.EMAIL_REPLY_TO?.trim() || "tecnotop.com.co@gmail.com",
      to: [order.email.trim()], subject: `${order.isTest ? "PRUEBA · " : ""}Confirmación de pedido ${order.number} · TecnoTop`, html, text,
    }, { idempotencyKey: `order-confirmation/${order.orderId}`, signal: AbortSignal.timeout(8000) });
    if (error || !data?.id) { console.warn("[email] SEND_FAILED", { orderId: order.orderId }); return { success: false }; }
    console.info("[email] ORDER_CONFIRMATION_SENT", { orderId: order.orderId });
    return { success: true };
  } catch { console.warn("[email] SEND_FAILED", { orderId: order.orderId }); return { success: false }; }
}
