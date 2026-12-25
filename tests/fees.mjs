import test from "node:test";
import assert from "node:assert/strict";
import { balance } from "../src/fees.ts";
test("net fees and statuses", () => {
  assert.deepEqual(balance(1000000, 600000), {
    due: 400000,
    status: "Partial",
  });
  assert.equal(balance(500, 400, 100).status, "Paid");
  assert.equal(balance(500, 0).status, "Unpaid");
});
test("invalid amounts", () => {
  for (const paid of [-1, 0.1, NaN, 501])
    assert.throws(() => balance(500, paid), RangeError);
});
