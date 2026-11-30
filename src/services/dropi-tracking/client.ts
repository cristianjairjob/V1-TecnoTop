import axios from "axios";
import { createGuardrails, generate } from "otplib";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { setTimeout as pause } from "node:timers/promises";
import { db } from "@/lib/db";

export const CONTROL_ID = "dropi-colombia-tracking";
type Diagnostic = { status: number; headers: Record<string, string>; body: string };
export class TrackingError extends Error {
  constructor(public code: string, public retrySeconds = 1800, public diagnostic?: Diagnostic, public expiredToken = false) { super(code); }
}
const baseHeaders = { "Content-Type": "application/json", Accept: "application/json, text/plain, */*", Origin: "https://app.dropi.co", Referer: "https://app.dropi.co/",
  "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1", "Accept-Language": "es-ES,es;q=0.6" };
export const dropiHttp = axios.create({ timeout: 15000, maxRedirects: 0, maxContentLength: 5_000_000, maxBodyLength: 20_000, validateStatus: () => true,
  headers: baseHeaders });
type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => v && typeof v === "object" && !Array.isArray(v) ? v as Obj : {};
function diagnostic(status: number, headers: Obj, body: unknown, secrets: string[]): Diagnostic {
  const clean = (value: string, limit: number) => {
    for (const secret of secrets.filter(Boolean).sort((a,b) => b.length-a.length)) {
      for (const encoded of [secret, encodeURIComponent(secret), JSON.stringify(secret).slice(1,-1)]) value = value.split(encoded).join("[redacted]");
    }
    return value.replace(/Bearer\s+[^\s"<>]+/gi, "Bearer [redacted]").replace(/\beyJ[A-Za-z0-9_.-]+/g, "[redacted]")
      .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, "[email]").replace(/\b\d{6}\b/g, "[code]")
      .replace(/((?:password|token|otp|secret|authorization|cookie)\s*["']?\s*[:=]\s*)[^\s,<>]+/gi, "$1[redacted]")
      .replace(/[\r\n\t]/g," ").slice(0,limit);
  };
  // Only diagnostic fields are retained; never serialize upstream data/objects or credential headers.
  const excerpt = (value: unknown, depth = 0): unknown => {
    if (typeof value === "string") return clean(value.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "").replace(/<[^>]+>/g, " "), 1200);
    if (typeof value === "number" || typeof value === "boolean") return value;
    if (depth > 2) return undefined;
    return Object.fromEntries(Object.entries(obj(value)).filter(([k]) => /^(message|error|errors|detail|title|status|status_reason|code|type|isSuccess)$/i.test(k)).map(([k,v]) => [k, excerpt(v,depth+1)]));
  };
  const selected: Record<string,string> = {};
  for (const [name,value] of Object.entries(headers)) if (/^(server|content-type|cf-ray|cf-cache-status|retry-after|x-request-id|x-correlation-id|x-cache|x-ratelimit-(limit|remaining|reset))$/i.test(name)) selected[name.toLowerCase()] = clean(String(value),200);
  const safeBody = excerpt(body);
  return { status, headers: selected, body: (typeof safeBody === "string" ? safeBody : JSON.stringify(safeBody)).slice(0,1200) };
}
function tokenInfo(token: string, type: string) {
  try { const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
    if (payload.token_type !== type || !Number.isFinite(payload.exp) || payload.exp * 1000 < Date.now() + 60000) throw Error();
    return payload as { exp: number; sub?: string | number };
  } catch { throw new TrackingError("DROPI_INVALID_SESSION_TOKEN"); }
}
function key() { const secret = process.env.CRON_SECRET; if (!secret) throw new TrackingError("CRON_SECRET_MISSING"); return createHash("sha256").update(`dropi-session:${secret}`).digest(); }
export function sealToken(token: string) {
  const iv = randomBytes(12); const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const encrypted = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map(b => b.toString("base64url")).join(".");
}
export function openToken(value: string) {
  try { const [iv, tag, data] = value.split(".").map(s => Buffer.from(s, "base64url")); const decipher = createDecipheriv("aes-256-gcm", key(), iv); decipher.setAuthTag(tag); return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8"); } catch { return null; }
}
export class DropiTrackingClient {
  requests = 0;
  private token: string | null = null;
  async request(url: string, method: "GET" | "POST", data?: unknown, params?: URLSearchParams, token?: string): Promise<Obj> {
    if (this.requests >= 10) throw new TrackingError("DROPI_REQUEST_BUDGET");
    this.requests++;
    let response;
    try { response = await dropiHttp.request({ url, method, data, params, headers: { ...baseHeaders, ...(token ? { "x-authorization": `Bearer ${token}` } : {}) } }); }
    catch { throw new TrackingError("DROPI_NETWORK_ERROR"); }
    let details: Diagnostic | undefined;
    if (response.status < 200 || response.status >= 300) {
      const request = obj(data);
      details = diagnostic(response.status, obj(response.headers), response.data, [process.env.DROPI_EMAIL, process.env.DROPI_PASSWORD, process.env.DROPI_2FA_SECRET, token, request.otp, request.code, request.token].filter((v): v is string => typeof v === "string"));
      if (new URL(url).pathname === "/api/orders/myorders/v2") console.warn(JSON.stringify({ event: "dropi_tracking_http_error", ...details }));
    }
    if (response.status === 429) {
      const retry = String(response.headers["retry-after"] || "");
      const seconds = /^\d+$/.test(retry) ? Number(retry) : Math.ceil((Date.parse(retry) - Date.now()) / 1000);
      throw new TrackingError("DROPI_RATE_LIMIT", Number.isFinite(seconds) ? Math.max(1800, seconds) : 1800, details);
    }
    if (response.status < 200 || response.status >= 300) {
      const body = obj(response.data);
      const expired = [body.code, body.message, body.status_reason, body.error].some(v => typeof v === "string" && /(?:token[ _-]*(?:has[ _-]*)?expired|expired[ _-]*token|jwt[ _-]*expired|token[ _-]*(?:ha[ _-]*)?(?:expirado|vencido))/i.test(v));
      throw new TrackingError(`DROPI_HTTP_${response.status}: ${details?.body || "No diagnostic body"}`, 1800, details, expired);
    }
    return obj(response.data);
  }
  async session(force = false) {
    if (!force && this.token) { try { tokenInfo(this.token, "DROPI"); return this.token; } catch { this.token = null; } }
    const saved = await db.dropiSyncControl.findUnique({ where: { id: CONTROL_ID } });
    if (!force && saved?.tokenCipher && saved.tokenExpiresAt && saved.tokenExpiresAt.getTime() > Date.now() + 60000) {
      const token = openToken(saved.tokenCipher);
      if (token) { try { tokenInfo(token, "DROPI"); this.token = token; return token; } catch {} }
    }
    const email = process.env.DROPI_EMAIL?.trim(), password = process.env.DROPI_PASSWORD;
    if (!email || !password) throw new TrackingError("DROPI_CREDENTIALS_MISSING");
    const payload = { email, password, white_brand_id: 1, brand: "", ipAddress: "", otp: null as string | null, with_cdc: false };
    const loginUrl = "https://api-v2.dropi.co/bff/auth/core/login";
    let result = await this.request(loginUrl, "POST", payload);
    let data = obj(result.data); let token = String(data.token || result.token || "");
    if (result.status_reason === "2fa" || data.status_reason === "2fa" || obj(data.objects || result.objects).required === true) {
      tokenInfo(token, "2FA");
      const secret = process.env.DROPI_2FA_SECRET?.replace(/\s/g, "").toUpperCase();
      if (!secret || !/^[A-Z2-7]+=*$/.test(secret)) throw new TrackingError("DROPI_2FA_SECRET_INVALID");
      const remaining = 30000 - Date.now() % 30000;
      if (remaining < 10000) await pause(remaining + 100);
      let code: string;
      // Accept existing provider-issued 80-bit seeds; this service never generates or replaces a seed.
      try { code = await generate({ secret, digits: 6, period: 30, algorithm: "sha1", guardrails: createGuardrails({ MIN_SECRET_BYTES: 10 }) }); } catch { throw new TrackingError("DROPI_TOTP_FAILED"); }
      const verified = await this.request("https://api.dropi.co/api/auth/2fa/verify", "POST", { code, token });
      const verification = verified.isSuccess === undefined ? obj(verified.data) : verified;
      if (verification.isSuccess !== true || Number(verification.status) !== 200) throw new TrackingError("DROPI_2FA_REJECTED");
      result = await this.request(loginUrl, "POST", { ...payload, otp: code });
      data = obj(result.data); token = String(data.token || result.token || "");
    }
    const claims = tokenInfo(token, "DROPI");
    await db.dropiSyncControl.update({ where: { id: CONTROL_ID }, data: { tokenCipher: sealToken(token), tokenExpiresAt: new Date(claims.exp * 1000) } });
    this.token = token; return token;
  }
  async orders(from: string, until: string, start: number, retryAuthentication = true) {
    const params = new URLSearchParams({ exportAs: "orderByRow", orderBy: "id", orderDirection: "desc", result_number: "50", start: String(start), from, until,
      // These literal values are part of the user's verified 200 OK browser request.
      textToSearch: "", status: "null", supplier_id: "false", filter_product: "undefined", haveIncidenceProcesamiento: "false", tag_id: "", warranty: "false", seller: "null", filter_date_by: "FECHA DE CREADO", invoiced: "null" });
    const get = async () => {
      const token = await this.session();
      const subject = tokenInfo(token, "DROPI").sub;
      const userId = subject === undefined || subject === null || subject === "" ? "988947" : String(subject);
      if (!/^[1-9]\d*$/.test(userId)) throw new TrackingError("DROPI_INVALID_USER_ID");
      params.set("user_id", userId);
      return this.request("https://api.dropi.co/api/orders/myorders/v2", "GET", undefined, params, token);
    };
    let result;
    try { result = await get(); } catch (e) {
      if (!retryAuthentication || !(e instanceof TrackingError) || !(e.diagnostic?.status === 401 || (e.diagnostic?.status === 403 && e.expiredToken))) throw e;
      // At most one refresh, and only if the full 2FA flow plus retry fits this execution's budget.
      if (this.requests > 6) throw e;
      this.token = null;
      await db.dropiSyncControl.update({ where: { id: CONTROL_ID }, data: { tokenCipher: null, tokenExpiresAt: null } });
      await this.session(true); result = await get();
    }
    const envelope = result.objects !== undefined ? result : obj(result.data);
    const rows = envelope.objects;
    if (!Array.isArray(rows) || result.isSuccess === false || envelope.isSuccess === false || (envelope.status !== undefined && Number(envelope.status) !== 200)) throw new TrackingError("DROPI_ORDERS_SHAPE_INVALID");
    return rows as unknown[];
  }
}
