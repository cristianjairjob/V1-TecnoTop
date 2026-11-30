import test from "node:test";
import assert from "node:assert/strict";
import { parseOrder, eventHash, warehouseCount, dateWindow } from "../src/services/dropi-tracking/model";
import { whatsappEligible, trackingNotification, colombianPhone } from "../src/services/dropi-tracking/messages";
const raw = { id: 123, name: "Ana", surname: "Prueba", phone: "3041234567", city: "Cúcuta", state: "Norte de Santander", status: "En reparto", shipping_company: { name: "Transportadora" }, shipping_guide: "ABC", orderdetails: [{ product: { name: "Audífonos" } }], servientrega_movements: [{ nom_mov: "CENTRO ACOPIO", date: "2026-11-29" }] };
test("parses Dropi fields and ignores repeated movement timestamps", () => {
  const a = parseOrder(raw), b = parseOrder({ ...raw, servientrega_movements: [{ nom_mov: "CENTRO ACOPIO", date: "2026-11-30" }] });
  assert.equal(a.customerName, "Ana Prueba"); assert.deepEqual(a.products, ["Audífonos"]); assert.equal(eventHash(a), eventHash(b));
  for (const field of ["currentStatus", "trackingGuide", "lastNovelty", "lastMovement"] as const) assert.notEqual(eventHash(a), eventHash({ ...a, [field]: "changed" }));
  assert.throws(() => parseOrder({}), /SHAPE_INVALID/);
});
test("warehouse counts transitions, not guide or movement changes", () => {
  assert.equal(warehouseCount(null, "En bodega de destino"), 1);
  assert.equal(warehouseCount({ currentStatus: " EN BODEGA DE DESTINO ", destinationWarehouseCount: 1 }, "En bodega de destino"), 1);
  assert.equal(warehouseCount({ currentStatus: "En reparto", destinationWarehouseCount: 1 }, "En bodega de destino"), 2);
});
test("all exclusions omit only WhatsApp; Telegram still includes the order", () => {
  for (const status of ["Bodega Dropi", "Recogido Dropi", "En prosecamiento", "En procesamiento", " Devolución ", "DESPACHADA"]) {
    assert.equal(whatsappEligible(status, 0), false);
    const n = trackingNotification({ ...parseOrder(raw), currentStatus: status }, 0);
    assert.equal(n.whatsappUrl, null); assert.match(n.text, /123/);
  }
  assert.equal(whatsappEligible("En bodega de destino", 1), true);
  assert.equal(whatsappEligible("En bodega de destino", 2), false);
});
test("safe HTML, normalized phone and prefilled link without sending WhatsApp", () => {
  const n = trackingNotification({ ...parseOrder(raw), customerName: "<Ana & Juan>" }, 0);
  assert.match(n.text, /&lt;Ana &amp; Juan&gt;/); assert.match(n.whatsappUrl!, /^https:\/\/wa.me\/573041234567\?text=/);
  assert.match(decodeURIComponent(n.whatsappUrl!), /ya va en camino/);
  assert.equal(colombianPhone("+57 304 123 4567"), "573041234567"); assert.equal(colombianPhone("invalid"), null);
});
test("date window follows Colombia near midnight", () => assert.deepEqual(dateWindow(new Date("2026-11-30T03:00:00Z")), { from: "2026-11-14", until: "2026-11-29" }));
