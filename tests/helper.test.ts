import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
process.env.LOCAL_DB_DIR = "memory://helper";
delete process.env.DATABASE_URL;
const { query } = await import("../lib/db.ts");
const { answer, budget } = await import("../lib/helper.ts");
const { placeOrder } = await import("../lib/orders.ts");
const { faqs } = await import("../lib/faq.ts");
const { getSettings } = await import("../lib/products.ts");

test("budgets are understood, phone numbers are not budgets", () => {
  assert.equal(budget("under 30,000"), 30000);
  assert.equal(budget("30k watch"), 30000);
  assert.equal(budget("40 hazar tak"), 40000);
  assert.equal(budget("rs 25000"), 25000);
  assert.equal(budget("03001234567"), null);
  assert.equal(budget("2 watches"), null);
});
test("finds watches by type, budget and colour, only from the shop", async () => {
  const men = await answer("Men's watches under 40,000");
  assert.ok(men.watches!.length);
  for (const w of men.watches!) {
    const [p] = await query<{ category: string; price: number }>("select category, price from products where slug=$1", [w.slug]);
    assert.equal(p.category, "men"); assert.ok(p.price <= 40000);
  }
  const gold = await answer("mujhe rose gold ghari chahiye");
  assert.match(gold.text, /dekhein/); assert.equal(gold.watches![0].slug, "rosalind-34");
  assert.equal((await answer("watch under 1000")).watches, undefined);
  assert.match((await answer("price of linea 38?")).text, /Linea 38 is Rs 19,900/);
});
test("answers questions from the FAQ in both languages", async () => {
  const f = faqs(await getSettings());
  assert.equal((await answer("How can I pay?")).text, f.find((x) => x.q === "How can I pay?")!.a);
  assert.match((await answer("What does delivery cost?")).text, /Rs 250/);
  assert.match((await answer("delivery kitne ki hai")).text, /Pakistan mein/);
  assert.match((await answer("watch kharab nikli to wapsi")).text, /wapsi/);
  assert.match((await answer("is there a warranty")).text, /warranty/);
  assert.match((await answer("order kaise karun")).text, /Buy now/);
  assert.ok((await answer("what is the weather")).links!.length);
});
test("every FAQ question typed as it is gets its own answer", async () => {
  await query("update settings set easypaisa_number='03001234567'");
  for (const f of faqs(await getSettings())) assert.equal((await answer(f.q)).text, f.a, f.q);
});
test("order status needs number and phone, and shows no name or address", async () => {
  const [p] = await query<{ id: string; price: number }>("select id, price from products where slug='linea-38'");
  const o = await placeOrder({ name: "Sana Malik", phone: "03111111111", address: "House 9, Secret Street", city: "Multan", items: [{ id: p.id, qty: 1, color: "Black" }], expectedTotal: p.price + 250, requestKey: randomUUID() });
  const a = await answer(`where is my order ${o.order_no}`);
  assert.equal(a.orderNo, o.order_no); assert.match(a.text, /mobile number/);
  const b = await answer("0311 1111111", { orderNo: a.orderNo });
  assert.match(b.text, /Pending/); assert.doesNotMatch(JSON.stringify(b), /Sana|Secret|Multan/);
  assert.match((await answer(`${o.order_no} 03222222222`)).text, /No order matches/);
  assert.match((await answer(o.order_no, { urdu: true })).text, /mobile number likhein/);
  assert.match((await answer("mera order kahan hai")).text, /order number/);
});
