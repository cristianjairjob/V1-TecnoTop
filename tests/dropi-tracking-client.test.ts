import test, { type TestContext } from "node:test";
import assert from "node:assert/strict";
import { db } from "../src/lib/db";
import { DropiTrackingClient, dropiHttp, sealToken, TrackingError } from "../src/services/dropi-tracking/client";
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
    assert.equal(config.method, "GET"); for (const key of ["filter_product", "status", "seller", "invoiced"]) assert.equal(config.params.has(key), false); assert.equal(config.params.get("supplier_id"), "false"); assert.equal(config.headers!.Origin, "https://app.dropi.co"); assert.equal(config.headers!.Referer, "https://app.dropi.co/"); assert.ok(config.headers!["User-Agent"]); assert.ok(config.headers!["Accept-Language"]); assert.equal(config.headers!["Content-Type"], "application/json"); assert.match(config.headers!["x-authorization"], /^Bearer /);
    return { status: 200, data: { objects: [] } };
  });
  await new DropiTrackingClient().orders("2026-11-15", "2026-11-30", 0); assert.equal(count, 4);
  await new DropiTrackingClient().orders("2026-11-15", "2026-11-30", 50); assert.equal(count, 5);
});

test("403 Access denied preserves cached session, spends one request and logs only sanitized diagnostics", async t => {
  process.env.CRON_SECRET = "test-only-encryption-key";
  const token = jwt("DROPI"), password = "private-password-403";
  process.env.DROPI_PASSWORD = password;
  mockControl(t, "findUnique", async () => ({ tokenCipher: sealToken(token), tokenExpiresAt: new Date(Date.now()+3600000) }));
  mockControl(t, "update", async () => { assert.fail("403 must not invalidate session"); });
  const logs: string[] = []; t.mock.method(console, "warn", (value: string) => logs.push(value));
  const http = t.mock.method(dropiHttp, "request", async () => ({ status: 403, headers: { server: "cloudflare", "cf-ray": "abc-test-BOG", "content-type": "application/json", "x-request-id": "request-id", "x-auth-token": token, "set-cookie": "private-cookie" }, data: { message: `Access denied ${password} ${token} buyer@example.com 123456`, password, token, data: { otp: "123456" } } }));
  const client = new DropiTrackingClient();
  await assert.rejects(client.orders("2026-11-15", "2026-11-30", 0), (e: unknown) => {
    assert.ok(e instanceof TrackingError); assert.equal(e.diagnostic?.status, 403); assert.equal(e.diagnostic?.headers["cf-ray"], "abc-test-BOG");
    const safe = JSON.stringify(e); for (const secret of [token,password,"buyer@example.com","123456","private-cookie"]) assert.ok(!safe.includes(secret)); return true;
  });
  assert.equal(http.mock.callCount(), 1); assert.equal(client.requests, 1); assert.equal(logs.length, 1);
  for (const secret of [token,password,"buyer@example.com","123456","private-cookie"]) assert.ok(!logs[0].includes(secret));
});

test("explicit expired-token 403 refreshes once; persistent denial never loops", async t => {
  process.env.CRON_SECRET = "test-only-encryption-key";
  mockControl(t, "findUnique", async () => ({ tokenCipher: sealToken(jwt("DROPI")), tokenExpiresAt: new Date(Date.now()+3600000) }));
  mockControl(t, "update", async () => ({})); t.mock.method(console, "warn", () => {});
  let count = 0;
  t.mock.method(dropiHttp, "request", async () => { count++; return count === 2 ? { status: 200, data: { token: jwt("DROPI") } } : { status: 403, headers: {}, data: { code: "TOKEN_EXPIRED" } }; });
  await assert.rejects(new DropiTrackingClient().orders("2026-11-15", "2026-11-30", 0), /DROPI_HTTP_403/);
  assert.equal(count, 3);
});

test("HTML denial is bounded and secret-free; insufficient refresh budget stops without login", async t => {
  process.env.CRON_SECRET = "test-only-encryption-key";
  mockControl(t, "findUnique", async () => ({ tokenCipher: sealToken(jwt("DROPI")), tokenExpiresAt: new Date(Date.now()+3600000) }));
  mockControl(t, "update", async () => { assert.fail("no budget for refresh"); }); t.mock.method(console, "warn", () => {});
  t.mock.method(dropiHttp, "request", async () => ({ status: 401, headers: { "content-type": "text/html" }, data: "<h1>Access denied</h1><script>secret script</script>" + "x".repeat(2000) }));
  const client = new DropiTrackingClient(); client.requests = 6;
  await assert.rejects(client.orders("2026-11-15", "2026-11-30", 0), (e: unknown) => { assert.ok(e instanceof TrackingError); assert.ok(e.diagnostic!.body.length <= 1200); assert.ok(!e.diagnostic!.body.includes("script")); return true; });
  assert.equal(client.requests, 7);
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
