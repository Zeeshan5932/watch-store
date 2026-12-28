import assert from "node:assert/strict";
import { test } from "node:test";
process.env.LOCAL_DB_DIR = "memory://";
delete process.env.DATABASE_URL;
const { addStaff, checkStaff, listStaff, removeStaff, setStaffPassword } = await import("../lib/staff.ts");
const { query } = await import("../lib/db.ts");

test("staff log in with their own password only, until removed", async () => {
  const ali = { name: "Ali", email: "Ali@Example.com", password: "first-password", canEdit: false };
  assert.equal(await addStaff(ali), true);
  assert.equal(await addStaff({ ...ali, password: "another-password" }), false);
  const row = (await checkStaff(" ali@example.com ", "first-password"))!;
  assert.equal(row.name, "Ali");
  assert.equal(row.can_edit, false);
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
