import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
process.env.LOCAL_DB_DIR = "memory://sale";
delete process.env.DATABASE_URL;
const { query } = await import("../lib/db.ts");
const { placeOrder, changeStatus, orderByToken } = await import("../lib/orders.ts");
const { findProducts, getSettings, productBySlug, onSale, saleCount } = await import("../lib/products.ts");
const { percentOff } = await import("../lib/shared.ts");
const { periodStats, statusStats, watchStats, cityStats } = await import("../lib/stats.ts");
const { TODAY } = await import("../lib/prices.ts");

const sale = (percent: number, category = "", from = "null", to = "null") => query(`update settings set sale_percent=${percent}, sale_category='${category}', sale_starts=${from}, sale_ends=${to}`);
let n = 0;
const buy = (id: string, qty: number, color: string, expectedTotal: number, city = "Lahore") =>
  placeOrder({ name: "Test Buyer", phone: `0301${String(1000000 + n++)}`, address: "House 1, Street 2, Area", city, items: [{ id, qty, color }], expectedTotal, requestKey: randomUUID() });
const watch = async (slug: string) => (await productBySlug(slug))!;

test("a sale lowers the price everywhere, and only while it runs", async () => {
  const p = await watch("linea-38"); // Rs 4,500
  assert.equal(p.was, null); assert.equal(await saleCount(), 0);
  await sale(15);
  assert.deepEqual([(await watch("linea-38")).price, (await watch("linea-38")).was], [3820, 4500]); // 3,825 rounded down
  assert.equal(await saleCount(), (await findProducts({})).total); assert.equal((await getSettings()).sale_on, true);
  const low = (await findProducts({ sort: "price-low", max: "4000", sale: "1" })).products.map((x) => x.price);
  assert.ok(low.length && low.every((x, i) => x <= 4000 && (!i || x >= low[i - 1])));
  for (const [from, to, on] of [[`${TODAY} + 1`, "null", false], ["null", `${TODAY} - 1`, false], [TODAY, TODAY, true]] as const) {
    await sale(15, "", from, to);
    assert.equal((await watch("linea-38")).price, on ? 3820 : 4500); assert.equal((await getSettings()).sale_on, on);
  }
  await sale(15, p.category === "men" ? "women" : "men");
  assert.equal((await watch("linea-38")).price, 4500);
  assert.ok((await onSale()).every((x) => x.category !== p.category));
  await sale(0);
});
test("one watch's own sale price: the lower of the two counts, never both", async () => {
  await query("update products set sale_price=4000 where slug='linea-38'");
  assert.equal((await watch("linea-38")).price, 4000);
  assert.equal(percentOff({ price: 4050, was: 4500 }), 10);
  await sale(5); assert.equal((await watch("linea-38")).price, 4000);
  await sale(20); assert.equal((await watch("linea-38")).price, 3600);
  await sale(0);
});
test("the order charges the sale price, and the old price is refused", async () => {
  const p = await watch("linea-38");
  await assert.rejects(buy(p.id, 2, "Black", 4500 * 2 + 250), /price/);
  const o = (await orderByToken((await buy(p.id, 2, "Black", 4000 * 2 + 250)).token))!;
  assert.deepEqual([o.order.subtotal, o.items[0].price, o.items[0].full_price], [8000, 4000, 4500]);
  // The sale ends while the customer is at checkout: they must see the normal price first.
  await query("update products set sale_price=null where slug='linea-38'");
  await assert.rejects(buy(p.id, 1, "Black", 4250), /price/);
  assert.equal((await orderByToken((await buy(p.id, 1, "Black", 4750)).token))!.items[0].full_price, null);
});
test("dashboard tables count orders, sales, watches and cities", async () => {
  await query("delete from orders"); await query("update products set stock=50 where slug='linea-38'");
  const p = await watch("linea-38"), ids: string[] = [];
  for (const [qty, city] of [[1, "lahore "], [2, "Lahore"], [1, "Karachi"], [1, "Multan"]] as const) {
    const { order_no } = await buy(p.id, qty, "Black", 4500 * qty + 250, city);
    ids.push((await query<{ id: string }>("select id from orders where order_no=$1", [order_no]))[0].id);
  }
  for (const s of ["confirmed", "shipped", "delivered"] as const) for (const id of ids.slice(0, 2)) await changeStatus(id, s);
  await changeStatus(ids[3], "cancelled");
  await query(`update orders set created_at = ((${TODAY} - 1)::timestamp + interval '30 minutes') at time zone 'Asia/Karachi' where id=$1`, [ids[1]]);
  const by = Object.fromEntries((await periodStats()).map((r) => [r.name, r]));
  assert.deepEqual([by.Today.orders, by.Today.watches, by.Today.delivered, by.Today.lost, by.Today.sales], [3, 2, 1, 1, 4750]);
  assert.deepEqual([by.Yesterday.orders, by.Yesterday.watches, by.Yesterday.sales], [1, 2, 9250]);
  assert.deepEqual([by["All time"].orders, by["All time"].sales, by["All time"].average], [4, 14000, 7000]);
  assert.deepEqual((await statusStats()).map((r) => [r.status, r.orders]), [["pending", 1], ["confirmed", 0], ["shipped", 0], ["delivered", 2], ["cancelled", 1], ["returned", 0]]);
  const [w] = await watchStats(); assert.deepEqual([w.name, w.sold, w.value, w.stock], ["Linea 38", 4, 18000, 46]);
  assert.deepEqual((await cityStats()).map((c) => [c.name, c.orders]), [["Lahore", 2], ["Karachi", 1]]);
});
