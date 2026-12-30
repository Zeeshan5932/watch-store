import assert from "node:assert/strict";
import { test } from "node:test";
process.env.LOCAL_DB_DIR = "memory://";
delete process.env.DATABASE_URL;
const { addStaff, checkStaff, listStaff, removeStaff, setStaffAccess, setStaffPassword } = await import("../lib/staff.ts");
const { accessText, can, homeOf, readAccess, SECTIONS } = await import("../lib/access.ts");
const { query } = await import("../lib/db.ts");

test("staff log in with their own password only, until removed", async () => {
  const ali = { name: "Ali", email: "Ali@Example.com", password: "first-password", access: ["watches"] };
  assert.equal(await addStaff(ali), true);
  assert.equal(await addStaff({ ...ali, password: "another-password" }), false);
  const row = (await checkStaff(" ali@example.com ", "first-password"))!;
  assert.equal(row.name, "Ali");
  assert.deepEqual(row.access, ["watches"]);
  assert.equal(await checkStaff("ali@example.com", "another-password"), undefined);
  assert.equal(await checkStaff("nobody@example.com", "first-password"), undefined);
  assert.ok(!JSON.stringify(await query("select * from staff")).includes("first-password"));
  assert.ok(!("password_hash" in (await listStaff())[0]));
  await setStaffPassword(row.id, "second-password");
  assert.equal(await checkStaff("ali@example.com", "first-password"), undefined);
  assert.ok(await checkStaff("ali@example.com", "second-password"));
  await removeStaff(row.id);
  assert.equal(await checkStaff("ali@example.com", "second-password"), undefined);
});
test("staff may do only what the owner chose", async () => {
  const access = readAccess((s) => ({ orders: "look", reviews: "edit", dashboard: "edit", watches: "all" })[s as string]);
  assert.deepEqual(access, ["orders", "reviews", "reviews_edit"]);
  const user = { role: "staff" as const, name: "Sana", access };
  assert.deepEqual([can(user, "orders"), can(user, "orders_edit"), can(user, "watches"), can(user, "reviews_edit")], [true, false, false, true]);
  assert.equal(homeOf(user), "/admin/orders");
  assert.equal(homeOf({ ...user, access: [] }), "/");
  assert.ok(SECTIONS.every((s) => can({ role: "owner", name: "Owner", access: [] }, s.id)));
  assert.equal(accessText(access), "Orders: only look. Reviews: hide and show");
  await addStaff({ name: "Sana", email: "sana@example.com", password: "a-long-password", access });
  const [s] = await listStaff();
  await setStaffAccess(s.id, ["customers"]);
  assert.deepEqual((await listStaff())[0].access, ["customers"]);
});
test("colleagues from before keep the access they had", async () => {
  await query("delete from staff");
  await query("insert into staff (name, email, password_hash, can_edit) values ('A','a@example.com','x.y',true), ('B','b@example.com','x.y',false)");
  const { readFile } = await import("node:fs/promises");
  for (const line of (await readFile("db/schema.sql", "utf8")).split("\n").filter((l) => l.startsWith("update staff"))) await query(line.replace(/;$/, ""));
  assert.deepEqual((await query<{ access: string[] }>("select access from staff order by name")).map((r) => r.access), [["watches", "watches_edit"], ["watches"]]);
});
