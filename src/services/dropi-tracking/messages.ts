import { isWarehouse, normalize, type TrackingSnapshot } from "./model";
const excluded = new Set(["bodega dropi", "recogido dropi", "en prosecamiento", "en procesamiento", "devolucion", "despachada"]);
export function whatsappEligible(status: string, warehouseVisits: number) {
  return !excluded.has(normalize(status)) && !(isWarehouse(status) && warehouseVisits >= 2);
}
export function colombianPhone(raw: string) {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0057")) digits = digits.slice(2);
  if (/^57\d{10}$/.test(digits)) digits = digits.slice(2);
  return /^[36]\d{9}$/.test(digits) ? `57${digits}` : null;
}
const short = (s: string, n: number) => s.length > n ? `${s.slice(0,n-1)}…` : s;
export function whatsappMessage(o: TrackingSnapshot, count: number) {
  const name = short(o.customerName || "",80), product = short(o.products.join(", ") || "tu compra",140), city = short(o.city,60), carrier = short(o.shippingCompany || "la transportadora",60), guide = short(o.trackingGuide || "pendiente",60);
  const status = normalize(o.currentStatus), novelty = short(o.lastNovelty || o.lastMovement || o.currentStatus,180);
  if (status === "entregado" || status === "entregada") return `Hola ${name}, que alegria saludarte de TecnoTop! Confirmamos que tu pedido de ${product} ya fue entregado. Muchas gracias por tu compra, esperamos que lo disfrutes mucho. Si necesitas ayuda con algo, aqui estamos.`;
  if (o.lastNovelty || /novedad|intento de entrega/.test(status)) return `Hola ${name}, como estas? Te contactamos de TecnoTop porque ${carrier} (Guia: ${guide}) reporto una novedad con tu pedido de ${product} en ${city}: ${novelty}. Ayudanos confirmando tus datos o disponibilidad para coordinar la entrega y evitar devoluciones.`;
  if (isWarehouse(status) && count === 1) return `Hola ${name}, como estas? Te saludamos de TecnoTop. Tu pedido de ${product} ya llego a ${city} con ${carrier} (Guia: ${guide}) y esta proximo a salir a reparto. Nos confirmas si sigues disponible para recibirlo?`;
  if (/reparto|camino a entrega|en ruta de entrega/.test(status)) return `Hola ${name}, como estas? Te escribimos de TecnoTop para contarte que tu pedido de ${product} ya va en camino para entrega en ${city}. Transportadora: ${carrier} | Guia: ${guide}. Por favor mantente atento/a a tu telefono y a la direccion registrada para recibirlo.`;
  return `Hola ${name}, como estas? Te escribimos de TecnoTop para actualizarte el estado de tu pedido de ${product}: ${short(o.currentStatus,80)}. Transportadora: ${carrier} | Guia: ${guide}. Cualquier duda nos escribes por aqui.`;
}
export const escapeHtml = (s: string) => s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
export function trackingNotification(order: TrackingSnapshot, warehouseVisits: number, previousStatus?: string) {
  const phone = colombianPhone(order.customerPhone);
  const whatsappUrl = phone && whatsappEligible(order.currentStatus, warehouseVisits) ? `https://wa.me/${phone}?text=${encodeURIComponent(whatsappMessage(order, warehouseVisits))}` : null;
  const line = (label: string, value: string, length = 180) => `<b>${label}:</b> ${escapeHtml(short(value || "No informado", length))}`;
  const text = ["<b>TecnoTop · Actualización Dropi</b>", line("Pedido", order.dropiOrderId), line("Estado", `${previousStatus || "Nuevo pedido"} → ${order.currentStatus}`, 400), line("Cliente", order.customerName),
    line("Ciudad / departamento", [order.city,order.state].filter(Boolean).join(" / ")), line("Teléfono", order.customerPhone), line("Transportadora",order.shippingCompany), line("Guía",order.trackingGuide),
    line("Productos",order.products.join(", "),250), line("Novedad / movimiento",order.lastNovelty || order.lastMovement,300),
    ...(order.totalAmount !== undefined ? [line("Total", new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(order.totalAmount))] : []),
    ...(order.orderDate ? [line("Fecha del pedido", order.orderDate)] : []),
    ...(whatsappUrl ? [`<a href="${escapeHtml(whatsappUrl)}">Abrir WhatsApp con mensaje preparado</a>`] : ["Sin enlace de WhatsApp para este estado o teléfono."])].join("\n");
  return { text, whatsappUrl };
}
