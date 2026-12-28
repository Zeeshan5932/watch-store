import assert from "node:assert/strict";
import { test } from "node:test";
import { caseSize, fitOf, goodSizes, look, moveMark, readMark } from "../lib/wrist.ts";
import { marksOf } from "../lib/wrist-samples.ts";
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
test("a mark from the admin form is checked", () => {
  const m = { x: 0.5, y: 0.6, r: 0.2, turn: 30, tall: 1, band: 0.5 };
  assert.deepEqual(readMark(JSON.stringify({ ...m, extra: 1 })), m);
  assert.deepEqual(readMark(JSON.stringify({ ...m, round: true })), { ...m, round: true });
  assert.deepEqual(readMark(JSON.stringify({ ...m, round: "yes" })), m);
  for (const bad of ["", "null", "{}", "[1]", JSON.stringify({ ...m, r: 0 }), JSON.stringify({ ...m, turn: "30" }), JSON.stringify({ ...m, x: 2 })]) assert.equal(readMark(bad), null);
});
test("dragging moves the photo with the pointer, also when it is turned", () => {
  const m = { x: 0.5, y: 0.6, r: 0.2, turn: 90, tall: 1, band: 0 };
  const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9);
  const right = moveMark(m, 1, 0);
  near(right.x, 0.5); near(right.y, 0.8);
  const back = moveMark(right, -1, 0);
  near(back.x, 0.5); near(back.y, 0.6);
});
test("every colour of a sample photo shares its mark, and the owner's own mark wins", () => {
  const own = { x: 0.1, y: 0.1, r: 0.1, turn: 0, tall: 1, band: 0 }, a = "/samples/aurum-42-1.webp", b = "/samples/aurum-42-1-silver.webp";
  const got = marksOf({ images: [a, b, "/uploads/new.webp"], wrist_marks: { [b]: own } });
  assert.deepEqual(Object.keys(got), [a, b]);
  assert.equal(got[b], own);
});
