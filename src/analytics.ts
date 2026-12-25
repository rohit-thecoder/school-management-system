import type { Snapshot } from "./api.ts";
import { balance } from "./fees.ts";
export const money = (n: number) =>
  "₹" + (n / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });
export function paise(input: string) {
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(input))
    throw Error("Enter an amount with up to two decimals");
  const [unit, fraction = ""] = input.split(".");
  return Number(unit) * 100 + Number(fraction.padEnd(2, "0"));
}
export function dayOffset(day: string, n: number) {
  const date = new Date(day + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + n);
  return date.toISOString().slice(0, 10);
}
export type Range = { from: string; to: string };
export function dates(mode: string, end: string, start = ""): Range {
  let from = end;
  if (mode === "Week") from = dayOffset(end, -6);
  if (mode === "Month") from = end.slice(0, 7) + "-01";
  if (mode === "Year") from = end.slice(0, 4) + "-01-01";
  if (mode === "Custom") from = start;
  if (
    !/^[12][0-9]{3}-[0-9]{2}-[0-9]{2}$/.test(from) ||
    !/^[12][0-9]{3}-[0-9]{2}-[0-9]{2}$/.test(end) ||
    from > end ||
    dayOffset(from, 0) !== from ||
    dayOffset(end, 0) !== end
  )
    throw Error("Check the date range.");
  return { from, to: end };
}
export function previous({ from, to }: Range, annual: boolean): Range {
  function back(day: string) {
    const d = Number(day.slice(0, 4)) - 1 + day.slice(4);
    return dayOffset(d, 0) === d ? d : d.slice(0, 8) + "28";
  }
  if (annual) return { from: back(from), to: back(to) };
  return {
    from: dayOffset(from, (Date.parse(from) - Date.parse(to)) / 86400000 - 1),
    to: dayOffset(from, -1),
  };
}
export const change = (now: number, before: number) =>
  money(now - before) +
  " · " +
  (before
    ? (((now - before) * 100) / Math.abs(before)).toFixed(1) + "%"
    : "N/A");
export function ledger(data: Snapshot) {
  const entries = data.payments.flatMap((p) => {
    const reverse = data.reversals.find((r) => r.payment_id === p.id);
    const item = {
      branch: "Fees",
      category: p.method,
      day: p.day,
      amount: p.amount,
      detail: p.receipt,
      id: p.id,
    };
    return reverse
      ? [
          item,
          {
            ...item,
            day: reverse.day,
            amount: -p.amount,
            detail: "Reversal · " + p.receipt,
          },
        ]
      : [item];
  });
  for (const x of data.expenses) {
    if (!x.paid) continue;
    const item = {
      branch: x.employee_id ? "Payroll" : "Operations",
      category: x.name,
      day: x.paid,
      amount: x.amount!,
      detail:
        x.vendor ||
        data.employees.find((e) => e.id === x.employee_id)?.name ||
        x.name,
      id: x.id,
    };
    entries.push(item);
    const rev = data.expense_reversals.find((v) => v.expense_id === x.id);
    if (rev)
      entries.push({
        ...item,
        day: rev.day,
        amount: -x.amount!,
        detail: "Reversal · " + item.detail,
      });
  }
  return entries.sort((a, b) => b.day.localeCompare(a.day));
}
export function totals(entries: ReturnType<typeof ledger>, period: Range) {
  const total = [0, 0, 0];
  for (const x of entries)
    if (x.day >= period.from && x.day <= period.to)
      total[["Fees", "Operations", "Payroll"].indexOf(x.branch)] += x.amount;
  return [...total, total[0] - total[1] - total[2]];
}
export function accounts(d: Snapshot) {
  const reversed = new Set(d.reversals.map((r) => r.payment_id));
  const paid = new Map<string, number>();
  for (const a of d.allocations)
    if (!reversed.has(a.payment_id))
      paid.set(a.charge_id, (paid.get(a.charge_id) ?? 0) + a.amount);
  const byEnrollment = new Map<string, Snapshot["charges"]>();
  for (const c of d.charges) {
    const list = byEnrollment.get(c.enrollment_id) ?? [];
    list.push(c);
    byEnrollment.set(c.enrollment_id, list);
  }
  return d.accounts.map((e) => {
    const charges = (byEnrollment.get(e.id) ?? []).map((c) => ({
      ...c,
      paid: paid.get(c.id) ?? 0,
      dueAmount: c.amount - c.discount - (paid.get(c.id) ?? 0),
    }));
    const total = charges.reduce((n, c) => n + c.amount - c.discount, 0);
    const collected = charges.reduce((n, c) => n + c.paid, 0);
    const { due, status } = balance(total, collected);
    return {
      ...e,
      charges,
      total,
      collected,
      due,
      status: charges.length ? status : "No charges",
      overdue: charges.some((c) => c.due < d.today && c.dueAmount > 0),
    };
  });
}
export function scores(d: Snapshot, examId: string) {
  const exam = d.examinations.find((x) => x.id === examId);
  if (!exam) return [];
  const byId = new Map(d.students.map((st) => [st.id, st]));
  const subjects = d.subjects.filter((x) => x.exam_id === exam.id);
  const results = new Map(
    d.results.map((x) => [x.enrollment_id + x.subject_id, x.earned]),
  );
  return d.enrollments
    .flatMap((e) => {
      const section = d.sections.find((z) => z.id === e.section_id)!;
      if (section.session_id !== exam.session_id) return [];
      const student = byId.get(e.student_id)!;
      const teacher =
        d.teacher_assignments.find(
          (a) =>
            a.section_id === section.id &&
            a.starts <= exam.day &&
            a.ends >= exam.day,
        )?.teacher || "Unassigned";
      const marks = subjects.map((x) => ({
        subject: x.name,
        possible: x.possible,
        earned: results.get(e.id + x.id),
      }));
      const possible = marks.reduce((n, x) => n + x.possible, 0),
        earned = marks.reduce((n, x) => n + (x.earned ?? 0), 0);
      const percentage =
        possible && marks.every((x) => x.earned !== undefined)
          ? (earned * 100) / possible
          : null;
      return [
        {
          ...e,
          student,
          teacher,
          percentage,
          marks,
          class_id: section.class_id,
        },
      ];
    })
    .sort(
      (a, b) =>
        (b.percentage ?? -1) - (a.percentage ?? -1) ||
        a.student.admission.localeCompare(b.student.admission),
    );
}
export function topTen<T extends { percentage: number | null }>(
  rows: T[],
  ties: boolean,
) {
  return rows.filter(
    (r, i) =>
      r.percentage !== null &&
      (i < 10 || (ties && r.percentage === rows[9]?.percentage)),
  );
}

export const branches = ["Fees", "Operations", "Payroll"] as const;
export type Branch = (typeof branches)[number];
export type Movement = ReturnType<typeof ledger>[number];
export function studentSummary(data: Snapshot) {
  const pupils = new Map<
    string,
    { total: number; paid: number; overdue: boolean }
  >();
  for (const e of accounts(data)) {
    if (!e.charges.length) continue;
    const current = pupils.get(e.student_id) ?? {
      total: 0,
      paid: 0,
      overdue: false,
    };
    current.total += e.total;
    current.paid += e.collected;
    current.overdue ||= e.overdue;
    pupils.set(e.student_id, current);
  }
  const summary = { Paid: 0, Partial: 0, Unpaid: 0, Overdue: 0, due: 0 };
  for (const item of pupils.values()) {
    const { due, status } = balance(item.total, item.paid);
    summary[status]++;
    summary.due += due;
    if (item.overdue) summary.Overdue++;
  }
  return summary;
}

export function groupPeriod(range: Range, entries: Movement[]) {
  const { from, to } = range;
  const days = 1 + (Date.parse(to) - Date.parse(from)) / 86400000;
  const buckets: Range[] = [];
  if (days > 60 && days <= 366) {
    for (let first = from; first <= to;) {
      const next = new Date(first + "T00:00:00Z");
      next.setUTCMonth(next.getUTCMonth() + 1, 1);
      const end = dayOffset(next.toISOString().slice(0, 10), -1);
      buckets.push({ from: first, to: end > to ? to : end });
      first = dayOffset(end, 1);
    }
  } else {
    const size = Math.ceil(days / 10);
    for (let i = 0; i < days; i += size)
      buckets.push({
        from: dayOffset(from, i),
        to: dayOffset(from, Math.min(days - 1, i + size - 1)),
      });
  }
  return buckets.map((b) => ({ ...b, values: totals(entries, b) }));
}

export function categoryTotals(entries: Movement[]) {
  const sums = new Map<string, number>();
  for (const x of entries)
    sums.set(x.category, (sums.get(x.category) ?? 0) + x.amount);
  return [...sums].sort((a, b) => b[1] - a[1]);
}
