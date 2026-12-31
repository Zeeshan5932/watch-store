import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
process.env.LOCAL_DB_DIR = "memory://";
delete process.env.DATABASE_URL;
const { query } = await import("../lib/db.ts");
const { placeOrder, changeStatus, markPhoto, trackOrder, orderById } = await import("../lib/orders.ts");
const { findProducts } = await import("../lib/products.ts");
const { normalizePhone } = await import("../lib/shared.ts");

const product = async (slug: string) => (await query<{ id: string; price: number; stock: number }>("select * from products where slug=$1", [slug]))[0];
let n = 0;
// Uses the first colour of a watch unless the test names one.
const order = async (list: { id: string; qty: number; color?: string }[], expectedTotal: number, over = {}) => {
  const colors = await query<{ id: string; c: string | null }>("select id, colors[1] as c from products where id = any($1::uuid[])", [list.map((i) => i.id)]);
  const items = list.map((i) => ({ ...i, color: i.color ?? colors.find((x) => x.id === i.id)?.c ?? "" }));
  return placeOrder({ name: "Test Buyer", phone: `0300${String(1000000 + n++)}`, address: "House 1, Street 2, Area", city: "Lahore", items, expectedTotal, requestKey: randomUUID(), ...over });
};
const idOf = async (no: string) => (await query<{ id: string }>("select id from orders where order_no=$1", [no]))[0].id;

test("two buyers order the last watch: only one succeeds", async () => {
  const p = await product("calibre-skeleton");
  await query("update products set stock=1 where id=$1", [p.id]);
  const r = await Promise.allSettled([order([{ id: p.id, qty: 1 }], p.price + 250), order([{ id: p.id, qty: 1 }], p.price + 250)]);
  assert.equal(r.filter((x) => x.status === "fulfilled").length, 1);
  assert.equal((await product("calibre-skeleton")).stock, 0);
});
test("a price changed in the browser is refused and nothing is saved", async () => {
  const p = await product("verdant-gold");
  await assert.rejects(order([{ id: p.id, qty: 1 }], 1), /price/);
  assert.equal((await product("verdant-gold")).stock, p.stock);
});
test("bad phone, bad quantity and empty cart are refused", async () => {
  const p = await product("verdant-gold");
  for (const phone of ["", "12345", "04212345678"]) await assert.rejects(order([{ id: p.id, qty: 1 }], p.price + 250, { phone }), /details/);
  for (const qty of [0, -1, 1.5]) await assert.rejects(order([{ id: p.id, qty }], p.price + 250), /cart/);
  await assert.rejects(order([], 250), /cart/);
  assert.equal(normalizePhone("+92 300-1234567"), "03001234567");
});
test("a double tap makes one order", async () => {
  const p = await product("verdant-gold");
  const same = { requestKey: randomUUID(), phone: "03111111111" };
  const [a, b] = await Promise.all([order([{ id: p.id, qty: 1 }], p.price + 250, same), order([{ id: p.id, qty: 1 }], p.price + 250, same)]);
  assert.equal(a.order_no, b.order_no);
  assert.equal((await product("verdant-gold")).stock, p.stock - 1);
});
test("return restores stock once only; steps cannot be skipped", async () => {
  const p = await product("rosalind-34");
  const id = await idOf((await order([{ id: p.id, qty: 2 }], p.price * 2 + 250)).order_no);
  await assert.rejects(changeStatus(id, "delivered"), /already pending/);
  for (const s of ["confirmed", "shipped", "delivered", "returned"] as const) await changeStatus(id, s);
  await assert.rejects(changeStatus(id, "returned"));
  assert.equal((await product("rosalind-34")).stock, p.stock);
});
test("a deleted watch stays on its old order", async () => {
  const p = await product("taupe-32");
  const o = await order([{ id: p.id, qty: 1 }], p.price + 250);
  const id = await idOf(o.order_no);
  await query("delete from products where id=$1", [p.id]);
  assert.equal((await orderById(id))!.items[0].product_name, "Taupe 32");
  await changeStatus(id, "cancelled");
});
test("one phone cannot keep more than 3 orders waiting", async () => {
  const p = await product("orbit-smart"), phone = "03222222222";
  for (let i = 0; i < 3; i++) await order([{ id: p.id, qty: 1 }], p.price + 250, { phone });
  await assert.rejects(order([{ id: p.id, qty: 1 }], p.price + 250, { phone }), /3 orders/);
});
test("tracking needs both the order number and the phone", async () => {
  const p = await product("orbit-smart");
  const o = await order([{ id: p.id, qty: 1 }], p.price + 250, { phone: "03333333333" });
  assert.ok(await trackOrder(o.order_no.toLowerCase(), "+923333333333"));
  assert.equal(await trackOrder(o.order_no, "03334444444"), undefined);
});
test("shop search, filter and sort", async () => {
  assert.equal((await findProducts({ category: "smart" })).total, 3);
  assert.equal((await findProducts({ q: "steel verdant" })).products[0].slug, "verdant-gold");
  assert.equal((await findProducts({ q: "%" })).total, 0);
  const r = (await findProducts({ sort: "price-low", min: "4300", max: "6000" })).products.map((p) => p.price);
  assert.ok(r.length > 1 && r.every((x, i) => x >= 4300 && x <= 6000 && (!i || x >= r[i - 1])));
  await findProducts({ sort: "constructor", page: "999", min: "abc" });
});

const { markPaid, ordersByTokens } = await import("../lib/orders.ts");
const { addReview, productReviews } = await import("../lib/reviews.ts");
const { productBySlug } = await import("../lib/products.ts");
test("a watch that has colours needs one", async () => {
  const p = await product("verdant-gold");
  await assert.rejects(order([{ id: p.id, qty: 1, color: "" }], p.price + 250), /colour/);
});
test("two colours of one watch share its stock, and a wrong colour is refused", async () => {
  const p = await product("linea-38");
  await query("update products set stock=3 where id=$1", [p.id]);
  const line = (color: string, qty: number) => ({ id: p.id, qty, color });
  await assert.rejects(order([line("Pink", 1)], p.price + 250), /colour/);
  await assert.rejects(order([line("Black", 2), line("Brown", 2)], p.price * 4 + 250), /Only 3/);
  const id = await idOf((await order([line("Black", 1), line("Brown", 2)], p.price * 3 + 250)).order_no);
  assert.equal((await product("linea-38")).stock, 0);
  assert.deepEqual((await orderById(id))!.items.map((i) => i.color), ["Black", "Brown"]);
  await changeStatus(id, "cancelled");
  assert.equal((await product("linea-38")).stock, 3);
});
test("every order is cash on delivery, and an old wallet order can still be finished", async () => {
  const p = await product("aurum-42"), items = [{ id: p.id, qty: 1, color: "Gold" }];
  await query("update settings set easypaisa_number='03001234567'");
  const a = await order(items, p.price + 250, { payment: "easypaisa" }), id = await idOf(a.order_no);
  assert.equal((await orderById(id))!.order.payment_method, "cod");
  await assert.rejects(markPaid(id));
  await query("update orders set payment_method='easypaisa' where id=$1", [id]);
  await changeStatus(id, "confirmed"); await markPaid(id); await changeStatus(id, "shipped");
  assert.equal((await orderById(id))!.order.paid, true);
});
test("a customer finds all orders of their browser again, with the newest status", async () => {
  const p = await product("aurum-42"), items = [{ id: p.id, qty: 1, color: "Gold" }];
  const a = await order(items, p.price + 250), b = await order(items, p.price + 250);
  await changeStatus(await idOf(a.order_no), "confirmed");
  const list = await ordersByTokens([a.token, "x".repeat(32), b.token]);
  assert.deepEqual(list.map((x) => [x.order.order_no, x.order.status, x.items.length]), [[b.order_no, "pending", 1], [a.order_no, "confirmed", 1]]);
  assert.deepEqual(await ordersByTokens(["x".repeat(32)]), []);
});
test("only a buyer whose order was delivered can review, once", async () => {
  const p = await product("halo-white"), phone = "03444444444";
  const o = await order([{ id: p.id, qty: 1, color: "White" }], p.price + 250, { phone, name: "Ayesha Khan" });
  const r = { productId: p.id, orderNo: o.order_no, phone, rating: 4, body: "Good watch, light on the wrist." };
  await assert.rejects(addReview(r), /after your watch is delivered/);
  for (const s of ["confirmed", "shipped", "delivered"] as const) await changeStatus(await idOf(o.order_no), s);
  await assert.rejects(addReview({ ...r, phone: "03445555555" }), /no order/);
  await assert.rejects(addReview({ ...r, body: "Buy at https://spam.example" }), /web addresses/);
  await assert.rejects(addReview({ ...r, productId: (await product("frame-black")).id }), /no order/);
  await assert.rejects(addReview({ ...r, rating: 6 }), /stars/);
  await addReview(r);
  await assert.rejects(addReview(r), /already reviewed/);
  assert.equal((await productReviews(p.id))[0].name, "Ayesha");
  const shown = (await productBySlug("halo-white"))!;
  assert.deepEqual([shown.rating, shown.reviews], [4, 1]);
});

const { photosFor } = await import("../lib/shared.ts");
test("each colour shows its own photos", async () => {
  const p = (await productBySlug("aurum-42"))!;
  assert.deepEqual(photosFor(p, "Gold"), ["/samples/aurum-42-1.webp", "/samples/aurum-42-2.webp"]);
  assert.deepEqual(photosFor(p, "Silver"), ["/samples/aurum-42-1-silver.webp", "/samples/aurum-42-2-silver.webp"]);
  const q = { images: ["a", "b", "c"], photo_colors: { b: "Black" } };
  assert.deepEqual(photosFor(q, "Black"), ["b", "a", "c"]);
  assert.deepEqual(photosFor(q, "Gold"), ["a", "c"]);
  assert.deepEqual(photosFor({ images: ["a"], photo_colors: { a: "Black" } }, "Gold"), ["a"]);
});
test("the photo note works only on a confirmed order, and can be taken back", async () => {
  const p = await product("aurum-42"), id = await idOf((await order([{ id: p.id, qty: 1 }], p.price + 250)).order_no);
  const sent = async () => (await orderById(id))!.order.photo_sent_at;
  await assert.rejects(markPhoto(id, true), /confirmed/);
  await changeStatus(id, "confirmed");
  await markPhoto(id, true);
  const first = await sent();
  assert.ok(first);
  await markPhoto(id, true);
  assert.deepEqual(await sent(), first);
  await markPhoto(id, false);
  assert.equal(await sent(), null);
  await markPhoto(id, true);
  await changeStatus(id, "shipped");
  await assert.rejects(markPhoto(id, false), /confirmed/);
  assert.ok(await sent());
});
