import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { failure, sameOrigin } from "@/lib/http";
import { CONTROL_ID } from "@/services/dropi-tracking/client";
import { syncDropiTracking } from "@/services/dropi-tracking/sync";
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
  try { sameOrigin(req); await requireAdmin(); return NextResponse.json(await syncDropiTracking()); }
  catch (e) { return failure(e); }
}
