import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { CONTROL_ID, DropiTrackingClient, TrackingError } from "./client";
import { dateWindow, eventHash, parseOrder, warehouseCount, type TrackingSnapshot } from "./model";
import { trackingNotification } from "./messages";
import { deliverTrackingNotifications } from "./notifications";

export async function saveTracking(order: TrackingSnapshot) {
  const hash = eventHash(order);
  return db.$transaction(async tx => {
    const previous = await tx.dropiTracking.findUnique({ where: { dropiOrderId: order.dropiOrderId } });
    if (previous?.lastEventHash === hash) return false;
    const count = warehouseCount(previous, order.currentStatus);
    const data = { ...order, destinationWarehouseCount: count, lastEventHash: hash };
    const row = await tx.dropiTracking.upsert({ where: { dropiOrderId: order.dropiOrderId }, create: data, update: data });
    await tx.dropiTrackingEvent.create({ data: { trackingId: row.id, eventHash: hash, snapshot: data, telegramText: trackingNotification(order, count).text } });
    return true;
  }, { isolationLevel: "Serializable" });
}
export async function syncDropiTracking() {
  const now = new Date(), leaseId = randomUUID(), deadline = Date.now() + 230000;
  await db.dropiSyncControl.upsert({ where: { id: CONTROL_ID }, update: {}, create: { id: CONTROL_ID, nextRunAt: now } });
  const claimed = await db.dropiSyncControl.updateMany({ where: { id: CONTROL_ID, nextRunAt: { lte: now }, OR: [{ leaseUntil: null }, { leaseUntil: { lt: now } }] }, data: { leaseId, leaseUntil: new Date(Date.now() + 300000), lastRunAt: now, nextRunAt: new Date((Math.floor(Date.now() / 1800000) + 1) * 1800000) } });
  if (!claimed.count) return { skipped: true, reason: "RUNNING_OR_NOT_DUE" };
  let scanned = 0, changed = 0, complete = false; let error: string | null = null;
  const client = new DropiTrackingClient();
  try {
    const control = await db.dropiSyncControl.findUniqueOrThrow({ where: { id: CONTROL_ID } });
    const window = control.cursor && control.windowFrom && control.windowUntil ? { from: control.windowFrom, until: control.windowUntil } : dateWindow();
    let cursor = control.cursor;
    await db.dropiSyncControl.update({ where: { id: CONTROL_ID }, data: { windowFrom: window.from, windowUntil: window.until } });
    while (Date.now() < deadline - 45000) {
      const rows = await client.orders(window.from, window.until, cursor);
      for (const raw of rows) { if (await saveTracking(parseOrder(raw))) changed++; scanned++; }
      cursor += rows.length; complete = rows.length < 50;
      await db.dropiSyncControl.update({ where: { id: CONTROL_ID }, data: { cursor: complete ? 0 : cursor, ...(complete ? { windowFrom: null, windowUntil: null, lastSuccessAt: new Date() } : {}) } });
      if (complete || client.requests >= 10) break;
    }
  } catch (e) {
    error = e instanceof TrackingError ? e.code : e instanceof Error && e.message === "DROPI_ORDER_SHAPE_INVALID" ? e.message : "DROPI_SYNC_FAILED";
    await db.dropiSyncControl.update({ where: { id: CONTROL_ID }, data: { lastError: error, nextRunAt: new Date(Date.now() + (e instanceof TrackingError ? e.retrySeconds : 1800) * 1000) } });
  }
  let notification: { sent: number; reason?: string } = { sent: 0 };
  try { notification = await deliverTrackingNotifications(deadline); }
  catch { notification = { sent: 0, reason: "TG_STATUS_DISPATCH_FAILED" }; }
  finally { await db.dropiSyncControl.updateMany({ where: { id: CONTROL_ID, leaseId }, data: { leaseId: null, leaseUntil: null, lastError: error || notification.reason || null } }); }
  return { scanned, changed, complete, requests: client.requests, notification, error };
}

