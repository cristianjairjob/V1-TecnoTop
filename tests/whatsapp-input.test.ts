import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanWhatsAppInput } from "../src/lib/whatsapp";
test("WhatsApp input cleans pasted and typed numbers before limiting length", () => {
 for (const value of ["+57 304 123 4567", "573041234567", "304-123-4567", "abc304.123.4567"]) assert.equal(cleanWhatsAppInput(value), "3041234567");
 assert.equal(cleanWhatsAppInput("573"), "3");
 assert.equal(cleanWhatsAppInput("304123456789"), "3041234567");
 assert.equal(cleanWhatsAppInput(""), "");
});
