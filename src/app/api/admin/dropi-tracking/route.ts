import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin, rateLimit } from "@/lib/auth";
import { failure, sameOrigin } from "@/lib/http";
import { CONTROL_ID, DropiTrackingClient, TrackingError } from "@/services/dropi-tracking/client";
import { dateWindow } from "@/services/dropi-tracking/model";
import { syncDropiTracking } from "@/services/dropi-tracking/sync";
import { deliverTrackingNotifications } from "@/services/dropi-tracking/notifications";
export const runtime = "nodejs";
export const maxDuration = 300;
export async function GET(req: Request) {
  try {
    await requireAdmin();
    const params = new URL(req.url).searchParams;
    const page = Math.max(0, Math.min(100000, Number(params.get("page")) || 0));
    const q = (params.get("q") || "").slice(0, 100);
    const rows = await db.dropiTracking.findMany({ where: q ? { OR: [{ dropiOrderId: { contains: q } }, { customerName: { contains: q } }, { customerPhone: { contains: q } }] } : {}, orderBy: { updatedAt: "desc" }, skip: Math.floor(page) * 30, take: 30, include: { events: { orderBy: { createdAt: "desc" }, take: 10, select: { id: true, createdAt: true, snapshot: true, deliveryStatus: true, lastError: true } } } });
    const control = await db.dropiSyncControl.findUnique({ where: { id: CONTROL_ID }, select: { lastRunAt: true, lastSuccessAt: true, nextRunAt: true, lastError: true, cursor: true } });
    return NextResponse.json({ rows, control }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) { return failure(e); }
}
export async function POST(req: Request) {
  try {
    sameOrigin(req); await requireAdmin();
    if (new URL(req.url).searchParams.get("retryTelegram") === "1") {
      await rateLimit("dropi-tracking-telegram-retry", 2, 60);
      // Explicit 400 responses were not delivered. Never reset ambiguous or already-sent events.
      await db.dropiTrackingEvent.updateMany({ where: { deliveryStatus: "PENDING", lastError: { startsWith: "TELEGRAM_HTTP_400" } }, data: { nextAttemptAt: new Date() } });
      return NextResponse.json(await deliverTrackingNotifications());
    }
    if (new URL(req.url).searchParams.get("probe") === "1") {
      await rateLimit("dropi-tracking-probe", 1, 1800);
      const window = dateWindow();
      const rows = await new DropiTrackingClient().orders(window.from, window.until, 0, false);
      return NextResponse.json({ accessible: true, count: rows.length });
    }
    return NextResponse.json(await syncDropiTracking());
  } catch (e) { return e instanceof TrackingError ? NextResponse.json({ error: e.code }, { status: 502 }) : failure(e); }
}
