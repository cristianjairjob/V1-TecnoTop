import test from "node:test";
import assert from "node:assert/strict";
import { db } from "../src/lib/db";
import { deliverTrackingNotifications, statusTelegramHttp } from "../src/services/dropi-tracking/notifications";

test("status alerts use the dedicated bot, preserve safe payload and only acknowledge successful sends", async t => {
  const keys = ["TG_STATUS_BOT_TOKEN", "TG_CHAT_ID", "TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID"];
  const saved = keys.map(k => process.env[k]);
  Object.assign(process.env, { TG_STATUS_BOT_TOKEN: "status-test-token", TG_CHAT_ID: "123", TELEGRAM_BOT_TOKEN: "store-test-token", TELEGRAM_CHAT_ID: "456" });
  t.after(()=>keys.forEach((k,i)=>{if(saved[i]===undefined)delete process.env[k];else process.env[k]=saved[i];}));
  const delegate = db.dropiTrackingEvent;
  const originals = { findMany: delegate.findMany, updateMany: delegate.updateMany, update: delegate.update };
  let status = "PENDING"; let accepted = true; let sentCalls = 0;
  Object.assign(delegate, {
    findMany: async () => status === "PENDING" ? [{id:"event",telegramText:"<b>Pedido:</b> 7\nCliente: Ana &amp; Luis"}] : [],
    updateMany: async ({where,data}: {where:{id?:string};data:{deliveryStatus?:string}}) => {if(!where.id)return {count:0}; if(status!=="PENDING")return {count:0}; status=data.deliveryStatus!;return {count:1};},
    update: async ({data}: {data:{deliveryStatus:string}}) => { status=data.deliveryStatus;return data; },
  });
  t.after(()=>Object.assign(delegate,originals));
  t.mock.method(statusTelegramHttp,"post",async (url:string,payload:{chat_id:string;text:string;parse_mode:string;protect_content:boolean})=>{
    sentCalls++; assert.equal(url,"https://api.telegram.org/botstatus-test-token/sendMessage"); assert.equal(payload.chat_id,"123"); assert.equal(payload.parse_mode,"HTML");assert.equal(payload.protect_content,false);assert.match(payload.text,/Ana &amp; Luis/);
    return accepted ? {status:200,data:{ok:true,result:{message_id:9}}} : {status:400,data:{ok:false,description:"Bad Request: chat not found status-test-token"}};
  });
  assert.equal((await deliverTrackingNotifications()).sent,1); assert.equal(status,"SENT");
  assert.equal((await deliverTrackingNotifications()).sent,0); assert.equal(sentCalls,1);
  status="PENDING"; accepted=false;
  const rejected=await deliverTrackingNotifications(); assert.equal(rejected.sent,0);assert.equal(status,"PENDING");assert.match(rejected.reason!,/chat not found/);assert.ok(!rejected.reason!.includes("status-test-token"));
});
