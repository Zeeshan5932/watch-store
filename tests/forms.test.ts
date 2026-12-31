import assert from "node:assert/strict";
import { test } from "node:test";
import { checkCustomer, visitAddress } from "../lib/shared.ts";
import { refuseRobots } from "../lib/spam.ts";

const good = { name: "Ali Khan", phone: "0300 1234567", address: "House 1, Street 2, Area", city: "Lahore" };
test("real details pass, in English and Urdu", () => {
  assert.deepEqual(checkCustomer(good), {});
  assert.deepEqual(checkCustomer({ ...good, name: "علی خان", address: "مکان نمبر 5، گلی 2، گلبرگ", city: "لاہور" }), {});
});
test("empty, wrong and spam details are marked", () => {
  assert.deepEqual(Object.keys(checkCustomer({ name: "", phone: "", address: "", city: "" })), ["name", "phone", "address", "city"]);
  assert.ok(checkCustomer({ ...good, name: "12345" }).name);
  assert.ok(checkCustomer({ ...good, phone: "042 1234567" }).phone);
  assert.ok(checkCustomer({ ...good, address: "1234567890123" }).address);
  assert.ok(checkCustomer({ ...good, address: "Cheap pills https://spam.example" }).address);
  assert.ok(checkCustomer({ ...good, city: "54000" }).city);
});
test("a filled hidden field is refused", () => {
  assert.throws(() => refuseRobots("http://spam.example"), /reload the page/);
  for (const empty of [undefined, null, ""]) assert.doesNotThrow(() => refuseRobots(empty));
});
test("visit counting never sees order keys, admin pages or searches", () => {
  assert.equal(visitAddress("https://shop.test/order/SECRET"), null);
  assert.equal(visitAddress("https://shop.test/admin/orders"), null);
  assert.equal(visitAddress("https://shop.test/products?q=ali#x"), "https://shop.test/products");
});
