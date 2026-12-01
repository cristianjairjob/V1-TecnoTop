// The injected client owns timeouts, session refresh, diagnostics and the 10-request budget.
const label = value => typeof value === 'string' || typeof value === 'number' ? String(value).trim() : String(value?.name || value?.description || '').trim();
export function normalizeOrder(raw) {
  const amount = raw.total_order ?? raw.total;
  const totalAmount = amount !== null && amount !== undefined && amount !== '' && Number.isFinite(Number(amount)) && Number(amount) >= 0 ? Number(amount) : undefined;
  const date = raw.created_at;
  return {
    id: label(raw.id), status: label(raw.status || raw.shipping_status),
    shippingGuide: label(raw.shipping_guide || raw.guide_number),
    carrier: label(raw.shipping_company) || label(raw.carrier) || label(raw.distributionCompany),
    customerName: [label(raw.name), label(raw.surname)].filter(Boolean).join(' ') || label(raw.client_name),
    phone: label(raw.phone || raw.client_phone), city: label(raw.city), department: label(raw.state) || label(raw.department),
    address: label(raw.dir || raw.address), totalAmount,
    createdAt: typeof date === 'string' && Number.isFinite(Date.parse(date)) ? date : undefined,
    raw,
  };
}

/** @param {{orders: (from: string, until: string, start: number) => Promise<unknown[]>}} client
 * @param {{from: string, until: string, start: number}} window */
export async function fetchOrders(client, window) {
  return (await client.orders(window.from, window.until, window.start)).map(normalizeOrder);
}
