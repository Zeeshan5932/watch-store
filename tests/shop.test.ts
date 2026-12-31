import assert from "node:assert/strict";
import { test } from "node:test";
process.env.LOCAL_DB_DIR = "memory://shop";
delete process.env.DATABASE_URL;
const { query } = await import("../lib/db.ts");
const { findProducts, getSettings, menBudget, productBySlug } = await import("../lib/products.ts");
const { answer, isUrdu } = await import("../lib/helper.ts");
const { faqs } = await import("../lib/faq.ts");
const slugs = async (f: object) => (await findProducts(f)).products.map((p) => p.slug).sort();

test("searching men never shows women's watches", async () => {
  const men = await slugs({ category: "men" }), women = await slugs({ category: "women" });
  assert.ok(men.length && women.length);
  for (const q of ["men", "Mens", "men's", "men’s", "mens watch", "watches for men"]) assert.deepEqual(await slugs({ q }), men, q);
  for (const q of ["women", "women's watches", "ladies"]) assert.deepEqual(await slugs({ q }), women, q);
});
test("search finds colours as whole words, alone and in a category", async () => {
  assert.deepEqual(await slugs({ q: "silver", category: "men" }), ["aurum-42", "verdant-gold"]);
  assert.deepEqual(await slugs({ q: "gray" }), await slugs({ q: "grey" }));
  for (const p of (await findProducts({ q: "red" })).products) assert.ok(p.colors.includes("Red"), p.name);
  assert.ok((await slugs({ q: "leather black" })).includes("linea-38"));
});
test("prices may have commas and Rs, and a reversed range is turned around", async () => {
  const plain = await slugs({ min: "4300", max: "6000" });
  assert.ok(plain.length);
  assert.deepEqual(await slugs({ min: "4,300", max: "Rs 6,000" }), plain);
  const turned = await findProducts({ min: "6000", max: "4300" });
  assert.deepEqual([turned.min, turned.max], [4300, 6000]);
  assert.deepEqual(turned.products.map((p) => p.slug).sort(), plain);
});
test("the shop never reads staff names", async () => {
  await query("update products set added_by='Sana', changed_by='Sana' where slug='linea-38'");
  assert.doesNotMatch(JSON.stringify([await productBySlug("linea-38"), await findProducts({})]), /Sana|added_by|changed_by|created_at/);
});
test("the helper follows the language of each message", async () => {
  assert.equal(isUrdu("gift box wali watch hai?"), true);
  assert.equal(isUrdu("which watches are in stock?", true), false);
  assert.equal(isUrdu("I want to buy a watch"), false);
  assert.equal(isUrdu("WS-7K2M9QA", true), true);
  assert.match((await answer("which watches are in stock?", { urdu: true })).text, /Here is what we have/);
});
test("the first suggested question always finds a watch", async () => {
  const n = (await menBudget())!;
  assert.ok((await answer(`Men's watches under ${n.toLocaleString("en-US")}`)).watches!.length);
  await query("update products set price = price * 7");
  const high = (await menBudget())!;
  assert.ok(high > n && (await answer(`Men's watches under ${high.toLocaleString("en-US")}`)).watches!.length);
});
test("sold out watches are shown as sold out, not as missing", async () => {
  await query("update products set stock = 0");
  const r = await answer("Show me women watches under 99000");
  assert.match(r.text, /sold out/); assert.ok(r.watches!.length && r.watches!.every((w) => w.soldOut));
  assert.match((await answer("which watches are in stock?")).text, /Every watch is sold out/);
  await query("update products set stock = 5 where slug='taupe-32'");
  assert.deepEqual((await answer("Show me women watches under 99000")).watches!.map((w) => [w.slug, w.soldOut]), [["taupe-32", false]]);
});
test("the gift box answer fits the watches in the shop", async () => {
  const box = async () => faqs(await getSettings()).find((f) => /gift box/.test(f.q))!.a;
  assert.match(await box(), /black Azvora box/);
  await query("update products set gift_box = false");
  assert.match(await box(), /Not at the moment/);
});
