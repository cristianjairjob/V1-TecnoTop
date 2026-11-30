import axios from "axios";
import { createGuardrails, generate } from "otplib";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { setTimeout as pause } from "node:timers/promises";
import { db } from "@/lib/db";

export const CONTROL_ID = "dropi-colombia-tracking";
export class TrackingError extends Error {
  constructor(public code: string, public retrySeconds = 1800) { super(code); }
}
export const dropiHttp = axios.create({ timeout: 15000, maxRedirects: 0, maxContentLength: 5_000_000, maxBodyLength: 20_000, validateStatus: () => true,
  headers: { "Content-Type": "application/json", Accept: "application/json, text/plain, */*", Origin: "https://app.dropi.co", Referer: "https://app.dropi.co/" } });
type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => v && typeof v === "object" && !Array.isArray(v) ? v as Obj : {};
function tokenInfo(token: string, type: string) {
  try { const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
    if (payload.token_type !== type || !Number.isFinite(payload.exp) || payload.exp * 1000 < Date.now() + 60000) throw Error();
    return payload as { exp: number; sub?: string };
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
    try { response = await dropiHttp.request({ url, method, data, params, ...(token ? { headers: { "x-authorization": `Bearer ${token}` } } : {}) }); }
    catch { throw new TrackingError("DROPI_NETWORK_ERROR"); }
    if (response.status === 429) {
      const retry = String(response.headers["retry-after"] || "");
      const seconds = /^\d+$/.test(retry) ? Number(retry) : Math.ceil((Date.parse(retry) - Date.now()) / 1000);
      throw new TrackingError("DROPI_RATE_LIMIT", Number.isFinite(seconds) ? Math.max(1800, seconds) : 1800);
    }
    if (response.status < 200 || response.status >= 300) {
      const body = obj(response.data);
      let reason = [body.message, body.status_reason, typeof body.error === "string" ? body.error : null].filter(v => typeof v === "string").join("; ");
      for (const secret of [process.env.DROPI_EMAIL, process.env.DROPI_PASSWORD, process.env.DROPI_2FA_SECRET, token]) if (secret) reason = reason.split(secret).join("[redacted]");
      reason = reason.replace(/eyJ[A-Za-z0-9_.-]+/g, "[redacted]").replace(/[\r\n]/g, " ").slice(0, 200);
      throw new TrackingError(`DROPI_HTTP_${response.status}${reason ? `: ${reason}` : ""}`);
    }
    return obj(response.data);
  }
  async session(force = false) {
    if (!force && this.token) return this.token;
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
    if (claims.sub !== undefined && String(claims.sub) !== "988947") throw new TrackingError("DROPI_ACCOUNT_MISMATCH");
    await db.dropiSyncControl.update({ where: { id: CONTROL_ID }, data: { tokenCipher: sealToken(token), tokenExpiresAt: new Date(claims.exp * 1000) } });
    this.token = token; return token;
  }
  async orders(from: string, until: string, start: number, retryAuthentication = true) {
    const params = new URLSearchParams({ exportAs: "orderByRow", orderBy: "id", orderDirection: "desc", result_number: "50", start: String(start), user_id: "988947", from, until,
      textToSearch: "", status: "null", supplier_id: "false", filter_product: "undefined", haveIncidenceProcesamiento: "false", tag_id: "", warranty: "false", seller: "null", filter_date_by: "Created Date", invoiced: "null" });
    const get = async () => this.request("https://api.dropi.co/api/orders/myorders/v2", "GET", undefined, params, await this.session());
    let result;
    try { result = await get(); } catch (e) {
      if (!retryAuthentication || !(e instanceof TrackingError) || !/^DROPI_HTTP_(401|403)(:|$)/.test(e.code)) throw e;
      this.token = null;
      await db.dropiSyncControl.update({ where: { id: CONTROL_ID }, data: { tokenCipher: null, tokenExpiresAt: null } });
      await this.session(true); result = await get();
    }
    const rows = obj(result.data).objects ?? result.objects;
    if (!Array.isArray(rows) || result.isSuccess === false) throw new TrackingError("DROPI_ORDERS_SHAPE_INVALID");
    return rows as unknown[];
  }
}
