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
const short = (s: string, n: number) => Array.from(s).length > n ? `${Array.from(s).slice(0,n-1).join("")}…` : s;
const clean = (s: string) => s.replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim();
const money = (value?: number) => value !== undefined && Number.isFinite(value) ? new Intl.NumberFormat("es-CO", { style:"currency", currency:"COP", maximumFractionDigits:0 }).format(value) : "Por confirmar";
const templates: Record<string, [string, string]> = {
  "en transporte": ["🚚 EN TRANSPORTE 🛣️", "Tu pedido está en la ruta logística hacia tu ciudad o municipio. La transportadora continuará con el traslado y la preparación para la entrega."],
  "en transito": ["🚛 EN TRÁNSITO 💨", "Tu pedido se está desplazando entre sedes o ciudades de la transportadora para acercarse a su destino."],
  "en ruta": ["🚐 EN RUTA 🛣️", "Tu pedido está en recorrido activo hacia la entrega. Te informaremos cuando la transportadora registre el siguiente avance."],
  "en camino": ["🚗 EN CAMINO 💨", "Tu pedido avanza hacia su destino final. Seguimos atentos a las actualizaciones de la transportadora."],
  "en reparto": ["🚨📦 EN REPARTO HOY 💨🚨", "El mensajero está haciendo entregas hoy en tu zona. Por favor, mantente atento al celular y procura que alguien esté disponible para recibir el pedido."],
  "en procesamiento": ["📋 EN PROCESAMIENTO", "Estamos procesando tu pedido y revisando la información para continuar con su preparación."],
  "guia generada": ["🧾 GUÍA GENERADA", "La guía de tu pedido ya fue generada. Este registro no confirma todavía su recogida por la transportadora."],
  "admitida": ["📦 ADMITIDA", "La transportadora ha registrado la admisión de tu envío para continuar con el proceso logístico."],
  "en bodega de transportadora": ["🏬 EN BODEGA DE TRANSPORTADORA", "Tu pedido está en una bodega de la transportadora, a la espera del siguiente movimiento logístico."],
  "en terminal de origen": ["🏢 EN TERMINAL DE ORIGEN", "Tu pedido está en la terminal de origen, donde se organiza su traslado hacia el destino."],
  "en terminal de destino": ["📍 EN TERMINAL DE DESTINO", "Tu pedido llegó a la terminal de destino y está pendiente de la siguiente etapa de entrega."],
  "reclame en oficina": ["🏢 RECLAME EN OFICINA", "La transportadora indica que tu pedido debe reclamarse en oficina. Confirma con ella la sede y el horario antes de desplazarte, y lleva tu documento de identidad."],
  "entregado": ["✅ PEDIDO ENTREGADO", "La transportadora registró tu pedido como entregado. ¡Gracias por tu compra! Si necesitas ayuda con el producto o no lo has recibido, escríbenos."],
  "preparado para transportadora": ["📦 PREPARADO PARA TRANSPORTADORA", "Tu pedido está preparado y pendiente de ser recibido por la transportadora."],
  "recibido pau": ["📍 RECIBIDO PAU", "La transportadora registró tu pedido como recibido en un punto de atención. Consulta con ella el siguiente paso antes de desplazarte."],
  "en bodega dropi": ["🏬 PEDIDO EN BODEGA", "Tu pedido está en bodega, a la espera de continuar su proceso de despacho."],
  "entregado a transportadora": ["🚚 ENTREGADO A TRANSPORTADORA", "Tu pedido fue entregado a la transportadora para iniciar su recorrido logístico."],
  "en bodega de origen": ["🏬 EN BODEGA DE ORIGEN", "Tu pedido está en la bodega de origen mientras se organiza el traslado hacia su destino."],
  "en bodega de destino": ["📍 EN BODEGA DE DESTINO", "Tu pedido ya llegó a la bodega de destino y está pendiente de salir a reparto. ¿Sigues disponible para recibirlo?"],
  "novedad 1 a 3 dias habiles": ["📌 NOVEDAD · 1 A 3 DÍAS HÁBILES", "La transportadora registró una novedad con referencia de 1 a 3 días hábiles. Este plazo está sujeto a su operación. Ayúdanos confirmando tus datos y disponibilidad para coordinar la entrega."],
};
export function whatsappMessage(o: TrackingSnapshot, count: number) {
  const status = normalize(o.currentStatus);
  const key = isWarehouse(status) && count >= 1 ? "en bodega de destino" : status === "entregada" ? "entregado" : status === "en prosecamiento" ? "en procesamiento" : status === "bodega dropi" ? "en bodega dropi" : status;
  const [title, body] = templates[key] || ["📦 ACTUALIZACIÓN DE TU PEDIDO", "Hay una actualización en el seguimiento de tu pedido. Consulta la guía con la transportadora o escríbenos si necesitas ayuda."];
  const plain = (value: string, limit: number) => short(clean(value).replace(/[*_~`]/g,""),limit);
  // The stored snapshot has a full name only; do not guess which word is the first surname.
  return [`Hola ${plain(o.customerName || "cliente",80)}, ¿cómo estás?`, `*${title}*`, body,
    `${key === "reclame en oficina" ? "Valor a pagar" : "Valor de la compra"}: ${money(o.totalAmount)}`,
    `Guía: ${plain(o.trackingGuide || "Por confirmar",60)}\nTransportadora: ${plain(o.shippingCompany || "Por confirmar",80)}`,
    "Gracias por elegir TecnoTop. Estamos atentos para ayudarte. 💙"].join("\n\n");
}
export const escapeHtml = (s: string) => s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
export function trackingNotification(order: TrackingSnapshot, warehouseVisits: number, previousStatus?: string) {
  const phone = colombianPhone(order.customerPhone);
  const whatsappUrl = phone && whatsappEligible(order.currentStatus,warehouseVisits) ? `https://wa.me/${phone}?text=${encodeURIComponent(whatsappMessage(order,warehouseVisits))}` : null;
  const value = (s: string | undefined, limit = 180) => escapeHtml(short(clean(s || "No informado"),limit));
  const delivered = ["entregado","entregada"].includes(normalize(order.currentStatus));
  const text = [
    `<b>${delivered ? "✅ TECNOTOP · PEDIDO ENTREGADO" : "📦 TECNOTOP · ACTUALIZACIÓN DE ENVÍO"}</b>`,
    `👤 Cliente: <b>${value(order.customerName)}</b>`,
    `🔄 Estado: ${value(previousStatus || "Nuevo pedido")} → <b>${value(order.currentStatus)}</b>`,
    `🧾 Pedido: ${value(order.dropiOrderId,80)} · Total: ${value(money(order.totalAmount))}`,
    `🚚 Transportadora: ${value(order.shippingCompany)} · Guía: ${value(order.trackingGuide)}`,
    `📍 Ciudad / Depto: ${value([order.city,order.state].filter(Boolean).join(" / "))} · Tel: ${value(order.customerPhone,50)}`,
    `🛍️ Producto: ${value(order.products.join(", "),250)}`,
    `📌 Novedad: ${value(order.lastNovelty || order.lastMovement,300)} · Fecha: ${value(order.orderDate,80)}`,
    ...(whatsappUrl ? [`💬 <a href="${escapeHtml(whatsappUrl)}">Enviar mensaje por WhatsApp</a>`] : []),
  ].join("\n\n");
  return { text, whatsappUrl };
}
