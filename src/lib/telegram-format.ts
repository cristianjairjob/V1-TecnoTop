import { money } from "./catalog-format";
import { formatDeliveryDate } from "./delivery";
import { whatsappUrl } from "./whatsapp";

type Json = Record<string, unknown>;
const object = (v: unknown): Json => v && typeof v === "object" && !Array.isArray(v) ? v as Json : {};
export function colombiaDate(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
export function dailyMessage(now = new Date()) {
  const date = new Intl.DateTimeFormat("es-CO", { timeZone: "America/Bogota", weekday: "long", year: "numeric", month: "long", day: "numeric" }).format(now);
  return `🌙 ¡NUEVO DÍA EN TECNOTOP!\n\nHoy es ${date}.\n\n¡Que tengas un excelente día! 💙`;
}
// Plain text avoids HTML injection. Split only between complete lines/fields.
export function splitTelegramMessage(text: string, reference: string) {
  const chunks: string[] = []; let current = "";
  for (const line of text.split("\n")) {
    if (line.length > 3500) throw new Error("TELEGRAM_FIELD_TOO_LONG");
    if ((current + "\n" + line).length > 3500) { chunks.push(current); current = line; }
    else current += (current ? "\n" : "") + line;
  }
  if (current) chunks.push(current);
  if (chunks.length === 1 && /^(🛒 NUEVA COMPRA|🧪 PEDIDO DE PRUEBA)/u.test(text)) return chunks;
  return chunks.map((chunk, index) => `${reference} · Parte ${index + 1}/${chunks.length}\n\n${chunk}`);
}
export function orderTelegramMessage(order: {
  number: string; createdAt: Date; customer: { name: string; firstName: string | null; lastName: string | null; phone: string; email: string };
  address: unknown; pricingSnapshot?: unknown; subtotal: unknown; discount: unknown; shipping: unknown; total: unknown; promotionCode: string | null;
  items: { name: string; quantity: number; unitPrice: unknown; snapshot: unknown }[];
}) {
  const a = object(order.address), delivery = object(a.delivery), buyer = object(a.buyer), pricing = object(order.pricingSnapshot);
  const date = new Intl.DateTimeFormat("es-CO", { timeZone: "America/Bogota", dateStyle: "long", timeStyle: "short" }).format(order.createdAt);
  const phone = String(buyer.phone ?? order.customer.phone);
  const firstName = buyer.firstName ?? order.customer.firstName;
  const lastName = buyer.lastName ?? order.customer.lastName;
  const name = [firstName,lastName].filter(Boolean).join(" ").trim() || order.customer.name;
  const lines = [pricing.isTest === true ? "🧪 PEDIDO DE PRUEBA — TECNOTOP · NO DESPACHAR" : "🛒 NUEVA COMPRA — TECNOTOP",
    "", "🧾 PEDIDO: " + order.number, date, "", "👤 CLIENTE", name, "", "Teléfono: " + phone,
    "Correo: " + (buyer.email || order.customer.email || "NO ESPECIFICADO"), "", "📍 CIUDAD / DEPARTAMENTO",
    [a.city,a.state].filter(Boolean).join(" / "), "", "🏠 DIRECCIÓN", String(a.address || "SIN DIRECCIÓN"),
    "", "REFERENCIA PARA TRANSPORTADORA", String(a.complement || delivery.reference || "SIN INFORMACIÓN")];
  if (delivery.establishment) lines.push("", "Local / establecimiento: " + String(delivery.establishment));
  if (delivery.additionalNotes) lines.push("", "📝 NOTAS DE ENTREGA", String(delivery.additionalNotes));
  if (delivery.requestedDate) lines.push("", "📅 Fecha solicitada: " + formatDeliveryDate(String(delivery.requestedDate)));
  lines.push("", "🛍️ PRODUCTOS", "");
  let unit = 0;
  for (const item of order.items) {
    const snapshot = object(item.snapshot);
    const colors = Array.isArray(snapshot.colors) ? snapshot.colors : [];
    for (let index = 0; index < item.quantity; index++) {
      lines.push("Unidad " + (++unit) + ": " + item.name);
      if (colors[index]) lines.push("Color: " + String(colors[index]));
      const variant = String(snapshot.variant || "").trim();
      if (variant && !/^única$/i.test(variant) && !/^unica$/i.test(variant)) lines.push("Variante: " + variant);
      if (snapshot.offer) lines.push("Promoción: " + String(snapshot.offer));
      lines.push("");
    }
  }
  const thanks = "¡Hola " + name + "! 🛍️ Queremos agradecerte de corazón por realizar tu pedido con nosotros 🙌✨.\n\n\nYa recibimos tu orden y nuestro equipo empezará a alistarla con mucho cuidado para despacharla lo más pronto posible. Te iremos avisando por este medio cada avance de tu envío para que estés muy pendiente.\n\n\n¡Muchas gracias por elegir y confiar en TecnoTop! 🚀";
  const link = whatsappUrl(phone);
  lines.push("💰 TOTAL DEL PEDIDO · CONTRAENTREGA", money(Number(order.total)), "", "💬 CONTACTAR CLIENTE POR WHATSAPP", link ? link + "?text=" + encodeURIComponent(thanks) : "Número sin enlace válido");
  return lines.join("\n");
}
