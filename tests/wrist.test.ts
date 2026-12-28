import assert from "node:assert/strict";
import { test } from "node:test";
import { caseSize, fitOf, goodSizes, look } from "../lib/wrist.ts";
import { colorHex } from "../lib/shared.ts";

test("case size is read from the admin text", () => {
  assert.equal(caseSize("42 mm"), 42);
  assert.equal(caseSize("38.5MM case"), 38.5);
  for (const t of ["", "large", "42", "5 mm", "420 mm"]) assert.equal(caseSize(t), undefined);
});
test("the advice follows the wrist, and agrees with the suggested sizes", () => {
  assert.equal(fitOf(28, 18), "small");
  assert.equal(fitOf(42, 17.5), "well");
  assert.equal(fitOf(46, 17.5), "bold");
  assert.equal(fitOf(46, 14), "large");
  for (let cm = 13; cm <= 21; cm += 0.5) {
    const [from, to] = goodSizes(cm);
    assert.ok(from < to);
    assert.deepEqual([fitOf(from, cm), fitOf(to, cm)], ["well", "well"]);
    assert.notEqual(fitOf(from - 1, cm), "well");
    assert.notEqual(fitOf(to + 1, cm), "well");
  }
});
test("the drawing uses the chosen colour for the right part", () => {
  assert.deepEqual(look("Gold-tone steel", "Silver"), { metal: true, strap: colorHex("Silver"), case: colorHex("Silver") });
  assert.deepEqual(look("Black rubber", "Silver"), { metal: false, strap: colorHex("Black"), case: colorHex("Silver") });
  assert.equal(look("Black leather", "Brown").strap, colorHex("Brown"));
});
