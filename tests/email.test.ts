import { test, afterEach, mock } from "node:test";
import assert from "node:assert/strict";
import { orderEmailTemplate, sendOrderConfirmationEmail, type ConfirmationEmail } from "../src/lib/email";
const original = { ...process.env };
afterEach(() => { mock.restoreAll(); for (const key of ["RESEND_API_KEY", "EMAIL_FROM", "EMAIL_REPLY_TO"]) { if (original[key] === undefined) delete process.env[key]; else process.env[key] = original[key]; } });
const order: ConfirmationEmail = { orderId: "email-test-1", number: "TT-TEST", email: "test@example.com", name: "Ana <script>", total: 89900, shipping: 0, address: "Calle 10 # 2-3", complement: "Casa & local", city: "Bogotá", state: "Bogotá", notes: "<img src=x>", isTest: false, items: [{ name: 'Audífonos "azules"', quantity: 1, total: 89900 }] };
test("template escapes buyer content and includes order, products, total and delivery", () => {
 const {html,text}=orderEmailTemplate(order);
 assert.ok(html.includes("&lt;script&gt;")); assert.ok(html.includes("&lt;img src=x&gt;")); assert.ok(!html.includes("<script>"));
 for(const value of ["TT-TEST", "89.900", "Calle 10", "Audífonos", "Bogotá"]) assert.ok(text.includes(value));
 assert.ok(html.includes('name="viewport"'));
});
test("missing key or recipient does not send or throw", async()=>{
 delete process.env.RESEND_API_KEY; const fetchMock=mock.method(globalThis,"fetch",async()=>{throw Error("must not send");});
 mock.method(console,"warn",()=>{});
 assert.deepEqual(await sendOrderConfirmationEmail(order),{success:false});
 process.env.RESEND_API_KEY="test-key"; assert.deepEqual(await sendOrderConfirmationEmail({...order,email:""}),{success:false});
 assert.equal(fetchMock.mock.callCount(),0);
});
test("SDK sends configured envelope and stable idempotency key", async()=>{
 process.env.RESEND_API_KEY="test-key"; process.env.EMAIL_FROM="TecnoTop <test@tecnotop.com.co>"; process.env.EMAIL_REPLY_TO="reply@example.com";
 const fetchMock=mock.method(globalThis,"fetch",async(_url: unknown,options?: RequestInit)=>{
  const body=JSON.parse(String(options?.body)); assert.equal(body.from,process.env.EMAIL_FROM); assert.equal(body.reply_to,"reply@example.com");
  assert.deepEqual(body.to,[order.email]); assert.equal(new Headers(options?.headers).get("Idempotency-Key"),"order-confirmation/email-test-1"); assert.ok(options?.signal);
  return new Response(JSON.stringify({id:"mock-email"}),{status:200,headers:{"content-type":"application/json"}});
 });
 assert.deepEqual(await sendOrderConfirmationEmail(order),{success:true});assert.equal(fetchMock.mock.callCount(),1);
});
test("Resend rejection and transport failure are non-fatal", async()=>{
 process.env.RESEND_API_KEY="test-key";mock.method(console,"warn",()=>{});
 const fetchMock=mock.method(globalThis,"fetch",async()=>new Response(JSON.stringify({name:"validation_error",message:"rejected"}),{status:422,headers:{"content-type":"application/json"}}));
 assert.deepEqual(await sendOrderConfirmationEmail(order),{success:false});fetchMock.mock.restore();
 mock.method(globalThis,"fetch",async()=>{throw Error("network unavailable");});
 assert.deepEqual(await sendOrderConfirmationEmail(order),{success:false});
});
