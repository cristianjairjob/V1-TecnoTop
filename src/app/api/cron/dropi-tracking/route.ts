import { NextResponse } from "next/server";
import { requireCron } from "@/lib/cron-auth";
import { failure } from "@/lib/http";
import { syncDropiTracking } from "@/services/dropi-tracking/sync";
export const runtime = "nodejs";
export const maxDuration = 300;
export async function POST(req: Request) {
  try { requireCron(req); const result = await syncDropiTracking(); return NextResponse.json(result, { status: "error" in result && result.error ? 502 : 200 }); }
  catch (error) { return failure(error); }
}
