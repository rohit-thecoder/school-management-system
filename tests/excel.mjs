import test from "node:test";
import assert from "node:assert/strict";
import { columns, workbook, parseSheet } from "../src/excel.ts";
test("Excel template roundtrip, Unicode, literal formulas and escaped text", () => {
  const row = [
    "001",
    "02",
    "=SUM(1+1)",
    "+91123456789",
    "अमित & Jay <B>",
    "9988776655",
  ];
  const rows = parseSheet(workbook([columns, ...Array(500).fill(row)]));
  assert.equal(rows.length, 500);
  assert.deepEqual(Object.values(rows[0]), row);
  assert.throws(() => parseSheet(workbook([["wrong"], row])));
  assert.throws(() => parseSheet(new Uint8Array(4000000)));
});
