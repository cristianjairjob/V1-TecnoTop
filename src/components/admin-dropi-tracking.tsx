"use client";
import { useEffect, useState } from "react";
type Row = { id: number; dropiOrderId: string; customerName: string; customerPhone: string; city: string; state: string; currentStatus: string; shippingCompany: string; trackingGuide: string; lastNovelty: string; lastMovement: string; events: { id: string; createdAt: string; deliveryStatus: string; snapshot: { currentStatus?: string }; lastError: string | null }[] };
type Data = { rows: Row[]; control: { lastRunAt: string | null; lastError: string | null } | null };
export function AdminDropiTracking() {
  const [data, setData] = useState<Data | null>(null), [error, setError] = useState(""), [page, setPage] = useState(0), [q, setQ] = useState(""), [revision, setRevision] = useState(0), [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try { const r = await fetch(`/api/admin/dropi-tracking?${new URLSearchParams({ page: String(page), q })}`, { signal: controller.signal, cache: "no-store" }); const body = await r.json(); if (!r.ok) throw Error(body.error); setData(body); setError(""); }
      catch (e) { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "No se pudo cargar el seguimiento."); }
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [page, q, revision]);
  async function sync() {
    setBusy(true);
    try { const r = await fetch("/api/admin/dropi-tracking", { method: "POST" }); const body = await r.json(); if (!r.ok || body.error) throw Error(body.error || "No se completó la sincronización."); setRevision(n => n + 1); }
    catch (e) { setError(e instanceof Error ? e.message : "Error de sincronización."); }
    finally { setBusy(false); }
  }
  return <section className="panel" style={{ marginTop: 32 }}><h2>Seguimiento logístico de Dropi</h2><p>Consulta cada 30 minutos. Los estados logísticos no cambian el estado comercial de la tienda.</p>
    <button type="button" disabled={busy} onClick={() => void sync()}>{busy ? "Sincronizando…" : "Sincronizar si corresponde"}</button>
    <p>Última ejecución: {data?.control?.lastRunAt ? new Date(data.control.lastRunAt).toLocaleString("es-CO", { timeZone: "America/Bogota" }) : "Pendiente"}</p>
    {(error || data?.control?.lastError) && <p role="alert" className="form-error">{error || data?.control?.lastError}</p>}
    <label>Buscar pedido Dropi, cliente o teléfono<input value={q} onChange={e => { setQ(e.target.value); setPage(0); }} /></label>
    <div className="admin-orders-scroll" tabIndex={0} role="region" aria-label="Seguimiento Dropi"><table className="admin-orders-table"><thead><tr>{["Pedido / cliente", "Destino", "Estado", "Transportadora / guía", "Novedad / movimiento", "Historial / Telegram"].map(t => <th key={t}>{t}</th>)}</tr></thead><tbody>{data?.rows.map(row => <tr key={row.id}>
      <td><strong>#{row.dropiOrderId}</strong><small>{row.customerName}</small><small>{row.customerPhone}</small></td><td>{row.city}<small>{row.state}</small></td><td><span className="order-badge order-other">{row.currentStatus}</span></td><td>{row.shippingCompany}<small>{row.trackingGuide || "Sin guía"}</small></td><td>{row.lastNovelty || "Sin novedad"}<small>{row.lastMovement}</small></td><td><details><summary>Últimos {row.events.length} cambios</summary>{row.events.map(event => <p key={event.id}>{new Date(event.createdAt).toLocaleString("es-CO")} · {event.snapshot.currentStatus}<small>Telegram: {event.deliveryStatus}{event.lastError ? ` · ${event.lastError}` : ""}</small></p>)}</details></td>
    </tr>)}</tbody></table></div>
    {data && !data.rows.length && <p>No hay pedidos sincronizados con estos filtros.</p>}
    <div className="pagination"><button disabled={!page} onClick={() => setPage(p => p - 1)}>Anterior</button><span>Página {page + 1}</span><button disabled={!data || data.rows.length < 30} onClick={() => setPage(p => p + 1)}>Siguiente</button></div>
  </section>;
}
