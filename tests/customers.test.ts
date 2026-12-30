import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
process.env.LOCAL_DB_DIR = "memory://";
delete process.env.DATABASE_URL;
const { query } = await import("../lib/db.ts");
const { addNote, customerById, customerCounts, customerNotes, customerOrders, followUpDone, lastDelivered, listCustomers, saveCustomer } = await import("../lib/customers.ts");
const { socialLink } = await import("../lib/shared.ts");

const order = async (phone: string, name: string, status: string, total: number, daysAgo: number) =>
  (await query<{ id: string }>(`insert into orders (order_no, token, request_key, name, phone, address, city, subtotal, delivery_fee, total, status, created_at)
    values ($1,$2,$3,$4,$5,'House 1, Street 2','Lahore',$6,0,$6,$7, now() - $8::int * interval '1 day') returning id`, [randomUUID(), randomUUID(), randomUUID(), name, phone, total, status, daysAgo]))[0].id;

test("orders with one phone number are one customer, with the newest name", async () => {
  const first = await order("03001111111", "A Khan", "delivered", 5000, 90);
  const second = await order("03001111111", "Ali Khan", "delivered", 6000, 80);
  await order("03001111111", "Ali Khan", "returned", 7000, 70);
  await order("03002222222", "Sara", "pending", 4000, 1);
  const c = (await customerById(second))!;
  assert.deepEqual([c.id, c.name, c.orders, c.delivered, c.back, c.spent], [first, "Ali Khan", 3, 2, 1, 11000]);
  assert.equal((await customerOrders(c.phone)).length, 3);
  assert.equal(await customerById(randomUUID()), undefined);
  assert.equal(await customerById("x"), undefined);
});
test("search finds phone numbers in every form, and names", async () => {
  for (const q of ["0300 1111111", "+92 300 1111111", "923001111111", "ali", "1111"]) assert.deepEqual((await listCustomers({ q })).map((c) => c.name), ["Ali Khan"], q);
  assert.equal((await listCustomers({ q: "%" })).length, 0);
});
test("lists, reminders and notes", async () => {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date());
  await saveCustomer("03002222222", { label: "vip", follow_up: today, follow_up_about: "Silver watch" });
  await saveCustomer("03001111111", { label: "", follow_up: "2099-01-01", follow_up_about: "" });
  assert.deepEqual(await customerCounts(), { all: 2, due: 1, repeat: 1, vip: 1, careful: 0, quiet: 1 });
  const [s] = await listCustomers({ show: "due" });
  assert.deepEqual([s.name, s.follow_up, s.due], ["Sara", today, true]);
  await followUpDone(s.phone);
  assert.equal((await customerCounts()).due, 0);
  assert.equal((await customerById(s.id))!.label, "vip");
  await addNote(s.phone, "Called");
  assert.deepEqual((await customerNotes(s.phone)).map((n) => n.body), ["Called"]);
  assert.equal((await customerNotes("03001111111")).length, 0);
});
test("a review is asked only for a delivered watch without one", async () => {
  const id = await order("03003333333", "Omar", "delivered", 5000, 3), [p] = await query<{ id: string; name: string }>("select id, name from products limit 1");
  await query("insert into order_items (order_id, product_id, product_name, quantity, price) values ($1,$2,$3,1,5000)", [id, p.id, p.name]);
  assert.equal((await lastDelivered("03003333333"))?.name, p.name);
  await query("insert into reviews (product_id, order_id, name, rating, body) values ($1,$2,'Omar',5,'Good')", [p.id, id]);
  assert.equal(await lastDelivered("03003333333"), undefined);
});
test("social links lead only to the right website", () => {
  assert.equal(socialLink("instagram", "@azvora.pk"), "https://www.instagram.com/azvora.pk");
  assert.equal(socialLink("tiktok", "azvora"), "https://www.tiktok.com/@azvora");
  assert.equal(socialLink("instagram", "https://www.instagram.com/azvora/?igsh=abc"), "https://www.instagram.com/azvora/");
  assert.equal(socialLink("facebook", "facebook.com/profile.php?id=123&ref=x"), "https://facebook.com/profile.php?id=123");
  assert.equal(socialLink("facebook", ""), "");
  for (const bad of ["javascript:alert(1)", "https://evil.com/instagram.com", "https://instagram.com.evil.com/a", "https://instagram.com@evil.com/a", "instagram.com", "two words"]) assert.equal(socialLink("instagram", bad), null, bad);
});
