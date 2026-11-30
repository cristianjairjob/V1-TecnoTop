import test, { type TestContext } from "node:test";
import assert from "node:assert/strict";
import { db } from "../src/lib/db";
import { DropiTrackingClient, dropiHttp, sealToken } from "../src/services/dropi-tracking/client";
function mockControl(t: TestContext, name: "findUnique" | "update", fn: unknown) { const original = db.dropiSyncControl[name]; Object.assign(db.dropiSyncControl, { [name]: fn }); t.after(() => { Object.assign(db.dropiSyncControl, { [name]: original }); }); }
const jwt = (type: string) => `test.${Buffer.from(JSON.stringify({ token_type: type, exp: Math.floor(Date.now()/1000)+3600, sub: "988947" })).toString("base64url")}.test`;
test("2FA flow uses six digits, final session and exact read-only query; cache avoids login", async t => {
  process.env.CRON_SECRET = "test-only-encryption-key"; process.env.DROPI_EMAIL = "test@example.com"; process.env.DROPI_PASSWORD = "test-only"; process.env.DROPI_2FA_SECRET = "JBSWY3DPEHPK3PXP";
  let saved: unknown = null; let count = 0; let otp: string | null = null;
  mockControl(t, "findUnique", async () => saved);
  mockControl(t, "update", async ({ data }: { data: unknown }) => { saved = data; return data; });
  t.mock.method(dropiHttp, "request", async (config: { url: string; method: string; data?: { otp?: string; code?: string }; params: URLSearchParams; headers?: Record<string,string> }) => {
    count++;
    if (count === 1) return { status: 200, data: { status_reason: "2fa", data: { objects: { required: true }, token: jwt("2FA") } } };
    if (count === 2) { assert.equal(config.url, "https://api.dropi.co/api/auth/2fa/verify"); assert.match(config.data!.code!, /^\d{6}$/); otp = config.data!.code!; return { status: 200, data: { isSuccess: true, status: 200 } }; }
    if (count === 3) { assert.equal(config.data!.otp, otp); return { status: 200, data: { token: jwt("DROPI") } }; }
    assert.equal(config.method, "GET"); assert.equal(config.params.get("filter_product"), "undefined"); assert.equal(config.params.get("status"), "null"); assert.match(config.headers!["x-authorization"], /^Bearer /);
    return { status: 200, data: { objects: [] } };
  });
  await new DropiTrackingClient().orders("2026-11-15", "2026-11-30", 0); assert.equal(count, 4);
  await new DropiTrackingClient().orders("2026-11-15", "2026-11-30", 50); assert.equal(count, 5);
});
test("401 reauthenticates once, 429 is surfaced and budget caps requests", async t => {
  process.env.CRON_SECRET = "test-only-encryption-key";
  mockControl(t, "findUnique", async () => ({ tokenCipher: sealToken(jwt("DROPI")), tokenExpiresAt: new Date(Date.now()+3600000) }));
  mockControl(t, "update", async () => ({}));
  let count = 0;
  t.mock.method(dropiHttp, "request", async () => { count++; return count === 1 ? { status: 401, headers: {}, data: {} } : count === 2 ? { status: 200, data: { token: jwt("DROPI") } } : { status: 200, data: { objects: [] } }; });
  const client = new DropiTrackingClient(); await client.orders("2026-11-15", "2026-11-30", 0); assert.equal(count, 3);
  client.requests = 10; await assert.rejects(client.orders("2026-11-15", "2026-11-30", 0), /REQUEST_BUDGET/);
  t.mock.method(dropiHttp, "request", async () => ({ status: 429, headers: { "retry-after": "3600" }, data: {} }));
  await assert.rejects(new DropiTrackingClient().orders("2026-11-15", "2026-11-30", 0), /RATE_LIMIT/);
});

