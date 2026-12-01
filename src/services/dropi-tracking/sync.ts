import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { CONTROL_ID, DropiTrackingClient, TrackingError } from "./client";
import { dateWindow, eventHash, parseOrder, warehouseCount, type TrackingSnapshot } from "./model";
import { trackingNotification } from "./messages";
import { deliverTrackingNotifications } from "./notifications";
import { fetchOrders } from "./extractor/dropi.js";
import { saveAndDetectChanges } from "./extractor/storage.js";

export async function saveTracking(order: TrackingSnapshot) {
  const hash = eventHash(order);
  return db.$transaction(async tx => {
    const previous = await tx.dropiTracking.findUnique({ where: { dropiOrderId: order.dropiOrderId } });
    if (previous?.lastEventHash === hash) return false;
    const count = warehouseCount(previous, order.currentStatus);
    const { totalAmount, orderDate, ...fields } = order;
    const data = { ...fields, destinationWarehouseCount: count, lastEventHash: hash };
    const row = await tx.dropiTracking.upsert({ where: { dropiOrderId: order.dropiOrderId }, create: data, update: data });
    await tx.dropiTrackingEvent.create({ data: { trackingId: row.id, eventHash: hash, snapshot: { ...data, ...(totalAmount !== undefined ? { totalAmount } : {}), ...(orderDate ? { orderDate } : {}), previousStatus: previous?.currentStatus ?? null }, telegramText: trackingNotification(order, count, previous?.currentStatus).text } });
    return true;
  }, { isolationLevel: "Serializable" });
}
export async function syncDropiTracking() {
  const now = new Date(), leaseId = randomUUID(), deadline = Date.now() + 230000;
  await db.dropiSyncControl.upsert({ where: { id: CONTROL_ID }, update: {}, create: { id: CONTROL_ID, nextRunAt: now } });
  const claimed = await db.dropiSyncControl.updateMany({ where: { id: CONTROL_ID, nextRunAt: { lte: now }, OR: [{ leaseUntil: null }, { leaseUntil: { lt: now } }] }, data: { leaseId, leaseUntil: new Date(Date.now() + 300000), lastRunAt: now, nextRunAt: new Date((Math.floor(Date.now() / 900000) + 1) * 900000) } });
  if (!claimed.count) return { skipped: true, reason: "RUNNING_OR_NOT_DUE" };
  let scanned = 0, changed = 0, complete = false; let error: string | null = null;
  const client = new DropiTrackingClient();
  try {
    const control = await db.dropiSyncControl.findUniqueOrThrow({ where: { id: CONTROL_ID } });
    const window = control.cursor && control.windowFrom && control.windowUntil ? { from: control.windowFrom, until: control.windowUntil } : dateWindow();
    let cursor = control.cursor;
    await db.dropiSyncControl.update({ where: { id: CONTROL_ID }, data: { windowFrom: window.from, windowUntil: window.until } });
    while (Date.now() < deadline - 45000) {
      const rows = await fetchOrders(client, { ...window, start: cursor });
      changed += await saveAndDetectChanges(rows, order => {
        if (Date.now() > deadline - 15000) throw new TrackingError("DROPI_PAGE_TIME_BUDGET");
        return saveTracking(parseOrder(order.raw));
      });
      scanned += rows.length;
      cursor += rows.length; complete = rows.length < 50;
      await db.dropiSyncControl.update({ where: { id: CONTROL_ID }, data: { cursor: complete ? 0 : cursor, ...(complete ? { windowFrom: null, windowUntil: null, lastSuccessAt: new Date() } : {}) } });
      if (complete || client.requests >= 10) break;
    }
  } catch (e) {
    error = e instanceof TrackingError ? e.code : e instanceof Error && e.message === "DROPI_ORDER_SHAPE_INVALID" ? e.message : "DROPI_SYNC_FAILED";
    const nextRunAt = e instanceof TrackingError && e.code === "DROPI_RATE_LIMIT"
      ? new Date(Date.now() + e.retrySeconds * 1000)
      : new Date((Math.floor(Date.now() / 900000) + 1) * 900000);
    await db.dropiSyncControl.update({ where: { id: CONTROL_ID }, data: { lastError: error, nextRunAt } });
  }
  let notification: { sent: number; reason?: string } = { sent: 0 };
  try { notification = await deliverTrackingNotifications(deadline); }
  catch { notification = { sent: 0, reason: "TG_STATUS_DISPATCH_FAILED" }; }
  finally { await db.dropiSyncControl.updateMany({ where: { id: CONTROL_ID, leaseId }, data: { leaseId: null, leaseUntil: null, lastError: error || notification.reason || null } }); }
  return { scanned, changed, complete, requests: client.requests, notification, error };
}

