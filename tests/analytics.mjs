import test from "node:test";
import assert from "node:assert/strict";
import {
  paise,
  ledger,
  totals,
  dates,
  previous,
  groupPeriod,
  categoryTotals,
  accounts,
  studentSummary,
  topTen,
  scores,
  change,
} from "../src/analytics.ts";

test("parse rupees without floating point drift", () => {
  assert.equal(paise("10000.01"), 1000001);
  assert.equal(paise("0.1"), 10);
  for (const bad of ["1.001", "NaN", "-10", "1e5", ""])
    assert.throws(() => paise(bad));
});

test("calendar windows cover leap day, rolling weeks, prior year and invalid ranges", () => {
  const month = dates("Month", "2024-02-29");
  assert.deepEqual(month, { from: "2024-02-01", to: "2024-02-29" });
  assert.deepEqual(previous(month, false), {
    from: "2024-01-03",
    to: "2024-01-31",
  });
  assert.deepEqual(previous(month, true), {
    from: "2023-02-01",
    to: "2023-02-28",
  });
  assert.equal(dates("Week", "2025-01-04").from, "2024-12-29");
  assert.equal(dates("Day", "2025-01-04").from, "2025-01-04");
  assert.throws(() => dates("Custom", "2025-01-04", "2025-02-01"));
  assert.throws(() => dates("Month", "2025-02-29"));
  assert.match(change(101, 0), /N\/A/);
  assert.match(change(101, 100), /1\.0%/);
});

const fixture = {
  today: "2025-05-01",
  accounts: [
    { id: "previous", student_id: "A" },
    { id: "current", student_id: "A" },
    { id: "new", student_id: "B" },
  ],
  charges: [
    {
      id: "C1",
      enrollment_id: "previous",
      amount: 1000000,
      discount: 0,
      due: "2024-01-01",
    },
    {
      id: "C2",
      enrollment_id: "current",
      amount: 50000,
      discount: 500,
      due: "2026-01-01",
    },
  ],
  allocations: [
    { charge_id: "C1", payment_id: "P1", amount: 600000 },
    { charge_id: "C1", payment_id: "P2", amount: 400000 },
  ],
  payments: [
    { id: "P1", day: "2024-01-01", method: "Cash", amount: 600000 },
    { id: "P2", day: "2024-02-29", method: "Cheque", amount: 400000 },
  ],
  reversals: [{ payment_id: "P2", day: "2024-03-01" }],
  employees: [{ id: "E1", name: "Alex" }],
  expenses: [
    {
      id: "X1",
      paid: "2024-01-01",
      name: "Power",
      vendor: "Supplier",
      amount: 10000,
    },
    {
      id: "X2",
      paid: "2024-01-02",
      name: "Payroll",
      employee_id: "E1",
      amount: 20000,
    },
    { id: "X3", paid: null, name: "Payroll", employee_id: "E1", amount: 50000 },
  ],
  expense_reversals: [{ expense_id: "X1", day: "2024-03-02" }],
};

test("gross, reversals and pending costs reconcile by day, month, year and categories", () => {
  const rows = ledger(fixture),
    year = dates("Year", "2024-12-31");
  assert.deepEqual(
    totals(rows, dates("Day", "2024-01-01")),
    [600000, 10000, 0, 590000],
  );
  assert.deepEqual(
    totals(rows, dates("Month", "2024-03-31")),
    [-400000, -10000, 0, -390000],
  );
  assert.deepEqual(totals(rows, year), [600000, 0, 20000, 580000]);
  assert.equal(categoryTotals(rows).find((x) => x[0] === "Power")[1], 0);
  for (const period of [
    year,
    dates("Custom", "2024-03-01", "2024-01-03"),
    dates("Custom", "2026-05-04", "2023-04-01"),
  ]) {
    const groups = groupPeriod(period, rows);
    assert.deepEqual(
      groups.reduce(
        (sum, b) => sum.map((n, i) => n + b.values[i]),
        [0, 0, 0, 0],
      ),
      totals(rows, period),
    );
    assert.equal(groups[0].from, period.from);
    assert.equal(groups.at(-1).to, period.to);
  }
});

test("student counts deduplicate promotions and distinguish no rule from a paid account", () => {
  assert.deepEqual(studentSummary(fixture), {
    Paid: 0,
    Partial: 1,
    Overdue: 1,
    Unpaid: 0,
    due: 449500,
  });
  assert.equal(accounts(fixture)[0].due, 400000);
  assert.equal(accounts(fixture)[2].status, "No charges");
});

test("historical teacher, weighted subjects, incomplete results and tenth place ties", () => {
  const data = {
    examinations: [{ id: "X", session_id: "Y", day: "2026-01-31" }],
    subjects: [
      { id: "s", exam_id: "X", possible: 50 },
      { id: "t", exam_id: "X", possible: 100 },
    ],
    enrollments: [
      { id: "1", student_id: "a", section_id: "A" },
      { id: "2", student_id: "b", section_id: "A" },
    ],
    students: [
      { id: "a", admission: "001" },
      { id: "b", admission: "002" },
    ],
    sections: [{ id: "A", session_id: "Y" }],
    teacher_assignments: [
      {
        section_id: "A",
        teacher: "New",
        starts: "2026-02-01",
        ends: "2026-12-31",
      },
      {
        section_id: "A",
        teacher: "Former",
        starts: "2025-12-01",
        ends: "2026-01-31",
      },
    ],
    results: [
      { enrollment_id: "1", subject_id: "s", earned: 50 },
      { enrollment_id: "1", subject_id: "t", earned: 40 },
      { enrollment_id: "2", subject_id: "s", earned: 25 },
    ],
  };
  const rank = scores(data, "X");
  assert.equal(rank[0].percentage, 60);
  assert.equal(rank[0].teacher, "Former");
  assert.equal(rank[1].percentage, null);
  assert.equal(topTen(rank, true).length, 1);
  const tied = Array.from({ length: 12 }, (_, i) => ({
    percentage: 100 - Math.min(9, i),
  }));
  assert.equal(topTen(tied, false).length, 10);
  assert.equal(topTen(tied, true).length, 12);
});
