import test from "node:test";
import assert from "node:assert/strict";
import { BASE_HEADERS } from "../src/services/dropi-tracking/extractor/auth.js";
import { fetchOrders, normalizeOrder } from "../src/services/dropi-tracking/extractor/dropi.js";
import { saveAndDetectChanges } from "../src/services/dropi-tracking/extractor/storage.js";
import { parseOrder } from "../src/services/dropi-tracking/model";
import { trackingNotification } from "../src/services/dropi-tracking/messages";
import { dropiOrders200 } from "./fixtures/dropi-orders-200";
import { db } from "../src/lib/db";
import { saveTracking } from "../src/services/dropi-tracking/sync";

test("extractor retains headers and normalizes alternate fields, total and date", async () => {
  assert.equal(BASE_HEADERS["sec-fetch-site"], "same-site"); assert.equal(BASE_HEADERS["x-captcha-token"], "");
  const raw = { id: 7, shipping_status: "EN RUTA", guide_number: "ABC", carrier: "Transportadora", client_name: "Ana <Prueba>", client_phone: "3000000000", city: {name:"Cúcuta"}, department: "Norte de Santander", total: "124900", created_at: "2026-11-30T12:00:00Z" };
  const rows = await fetchOrders({ orders: async () => [raw] }, { from: "2026-11-15", until: "2026-11-30", start: 0 });
  assert.equal(rows[0].customerName, "Ana <Prueba>"); assert.equal(rows[0].totalAmount, 124900);
  const order = parseOrder(raw); assert.equal(order.state, "Norte de Santander"); assert.equal(order.trackingGuide, "ABC");
  const message = trackingNotification(order,0,"BODEGA DESTINO").text;
  assert.match(message,/BODEGA DESTINO → EN RUTA/); assert.match(message,/Ana &lt;Prueba&gt;/); assert.match(message,/124[.,]900/); assert.match(message,/2026-11-30/);
  assert.equal(normalizeOrder({total:"invalid"}).totalAmount,undefined);
});

test("storage stops on error and delegates deduplication without writing JSON files", async () => {
  const visited: number[] = [];
  await assert.rejects(saveAndDetectChanges([1,2,3], async n => { visited.push(n); if(n===2)throw Error("database unavailable");return true; }), /database unavailable/);
  assert.deepEqual(visited,[1,2]);
  assert.equal(await saveAndDetectChanges([1,1,2], async n => n===2),1);
});

test("MySQL transaction stores one event per change with previous state and normalized metadata", async t => {
  let previous: Record<string,unknown> | null = null;
  const events: Record<string,unknown>[] = [];
  const original = db.$transaction;
  const tx = { dropiTracking: {
    findUnique: async () => previous,
    upsert: async ({create}: {create: Record<string,unknown>}) => { assert.ok(!("totalAmount" in create)); previous = { id:1, ...create }; return previous; },
  }, dropiTrackingEvent: { create: async ({data}: {data: Record<string,unknown>}) => {events.push(data); return data;} } };
  Object.assign(db, { $transaction: async (work: (client: typeof db) => Promise<unknown>) => work(tx as unknown as typeof db) });
  t.after(()=>Object.assign(db,{$transaction:original}));
  const order = parseOrder({ ...dropiOrders200.objects[0], total_order: 99900, created_at:"2026-11-30T12:00:00Z" });
  assert.equal(await saveTracking(order),true); assert.equal(await saveTracking(order),false);
  assert.equal(await saveTracking({...order,currentStatus:"EN REPARTO"}),true);
  assert.equal(events.length,2); assert.match(String(events[1].telegramText),/BODEGA DESTINO → EN REPARTO/);
  assert.equal((events[1].snapshot as Record<string,unknown>).totalAmount,99900);
});
