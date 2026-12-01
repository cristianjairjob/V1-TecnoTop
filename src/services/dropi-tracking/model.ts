import { createHash } from "node:crypto";
import { normalizeOrder } from "./extractor/dropi.js";

export const normalize = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/\s+/g, " ");
export const isWarehouse = (s: string) => /^(?:en )?bodega (?:de )?destino$/.test(normalize(s));
export type TrackingSnapshot = {
  dropiOrderId: string; customerName: string; customerPhone: string; city: string; state: string;
  shippingCompany: string; trackingGuide: string; currentStatus: string; lastNovelty: string; lastMovement: string; products: string[];
  totalAmount?: number; orderDate?: string;
};
function object(v: unknown): Record<string, unknown> { return v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : {}; }
function text(v: unknown): string {
  if (typeof v === "string" || typeof v === "number") return String(v).trim();
  const o = object(v); return typeof o.name === "string" ? o.name.trim() : typeof o.description === "string" ? o.description.trim() : "";
}
export function parseOrder(raw: unknown): TrackingSnapshot {
  const o = object(raw), normalized = normalizeOrder(o); const dropiOrderId = normalized.id; const currentStatus = normalized.status;
  if (!/^\d+$/.test(dropiOrderId) || !currentStatus) throw new Error("DROPI_ORDER_SHAPE_INVALID");
  const movements = Array.isArray(o.servientrega_movements) ? o.servientrega_movements : [];
  const products = (Array.isArray(o.orderdetails) ? o.orderdetails : []).map(d => text(object(object(d).product).name)).filter(Boolean);
  return { dropiOrderId, customerName: normalized.customerName.slice(0,255), customerPhone: normalized.phone.slice(0,80),
    city: normalized.city.slice(0,255), state: normalized.department.slice(0,255), shippingCompany: normalized.carrier.slice(0,255), trackingGuide: normalized.shippingGuide.slice(0,255),
    currentStatus: currentStatus.slice(0,255), lastNovelty: text(o.novedad_servientrega).slice(0,8000), lastMovement: text(object(movements.at(-1)).nom_mov).slice(0,8000), products,
    ...(normalized.totalAmount !== undefined ? { totalAmount: normalized.totalAmount } : {}), ...(normalized.createdAt ? { orderDate: normalized.createdAt } : {}) };
}
export function eventHash(order: TrackingSnapshot) {
  return createHash("sha256").update(JSON.stringify([normalize(order.currentStatus), order.trackingGuide.trim(), normalize(order.lastNovelty), normalize(order.lastMovement)])).digest("hex");
}
export function warehouseCount(previous: { currentStatus: string; destinationWarehouseCount: number } | null, current: string) {
  return (previous?.destinationWarehouseCount ?? 0) + (isWarehouse(current) && (!previous || !isWarehouse(previous.currentStatus)) ? 1 : 0);
}
export function dateWindow(now = new Date()) {
  const until = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const start = new Date(`${until}T12:00:00Z`); start.setUTCDate(start.getUTCDate() - 15);
  return { from: start.toISOString().slice(0,10), until };
}
