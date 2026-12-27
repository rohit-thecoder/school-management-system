import { useState } from "react";
import { View } from "react-native";
import { Button, T, s, muted, Tag } from "./ui";
import {
  Grid,
  Panel,
  useOffice,
  f,
  pick,
  options,
  Select,
  Exports,
} from "./workspace";
import { accounts, money } from "./analytics";
import { Attachments } from "./Students";
const amount = f("amount", "Amount in INR", "amount"),
  due = f("due", "Due date", "date"),
  label = f("name", "Charge description");
export function Receipt({ id }: { id: string }) {
  const { d, can, form, staff } = useOffice();
  const p = d.payments.find((x) => x.id === id);
  if (!p) return null;
  const rev = d.reversals.find((x) => x.payment_id === id);
  const student = d.accounts.find((x) => x.student_id === p.student_id)!;
  const rows = d.allocations
    .filter((x) => x.payment_id === p.id)
    .map((a) => [
      d.charges.find((c) => c.id === a.charge_id)!.name,
      money(a.amount),
    ]);
  const values = [
    ["School", d.school.name],
    ["Receipt", p.receipt],
    ["Student", student.name],
    ["Admission", student.admission],
    ["Date", p.day],
    ["Method", p.method],
    ["Recorded by", staff(p.actor)],
    ...rows,
    ["Total", money(p.amount)],
    ["Status", rev ? "Reversed · " + rev.day + " · " + rev.reason : "Posted"],
  ];
  return (
    <Panel
      title={"Receipt · " + p.receipt}
      action={<Exports title={"Receipt " + p.receipt} values={values} />}
    >
      {values.map(([key, v], i) => (
        <View key={i} style={s.spread}>
          <T color={muted}>{key}</T>
          <T bold>{v}</T>
        </View>
      ))}
      {can("reverse") && !rev && (
        <Button
          danger
          label="Reverse receipt"
          onPress={() =>
            form({
              op: "reverse",
              title: "Reverse receipt?",
              params: { id },
              fields: [
                f("day", "Reversal date", "date", false, d.today),
                f("reason", "Reason"),
              ],
              button: "Post reversal",
            })
          }
        />
      )}
    </Panel>
  );
}
function Fees() {
  const { d, form, can, section } = useOffice();
  const [id, select] = useState(""),
    [payment, open] = useState(""),
    [sec, filter] = useState(""),
    [state, show] = useState("");
  const list = accounts(d),
    account = list.find((x) => x.id === id);
  const groups = d.sections
    .filter((z) => d.fee_sections.includes(z.id))
    .map((z) => ({ id: z.id, name: section(z.id) }));
  const rows = list.filter(
    (x) =>
      (!sec || sec === x.section_id) &&
      (!state || x.status === state || (state === "Overdue" && x.overdue)),
  );
  const payments = d.payments.filter(
    (p) => !account || p.student_id === account.student_id,
  );
  const receipts = (
    <Grid
      title="Receipts"
      headers={["Receipt", "Date", "Method", "Amount", "Status"]}
      rows={payments.map((p) => [
        p.receipt,
        p.day,
        p.method,
        money(p.amount),
        d.reversals.some((r) => r.payment_id === p.id) ? "Reversed" : "Posted",
      ])}
      open={(i) => open(payments[i].id)}
    />
  );
  if (payment)
    return (
      <>
        <Button
          label="Back to fees"
          icon="arrow-left"
          onPress={() => open("")}
        />
        <Receipt id={payment} />
      </>
    );
  if (account) {
    const outstanding = list
      .filter((x) => x.student_id === account.student_id)
      .reduce((a, x) => a + x.due, 0);
    return (
      <>
        <Button
          label="All accounts"
          icon="arrow-left"
          onPress={() => select("")}
        />
        <Panel
          title={account.name + " · " + account.admission}
          action={<Tag text={account.status} />}
        >
          <T>
            {section(account.section_id)} · {money(account.due)} due
          </T>
          <T bold size={22}>
            {money(outstanding)} outstanding across authorized sessions
          </T>
          <View style={s.row}>
            <Button
              label="Record payment"
              primary
              disabled={!outstanding}
              onPress={() =>
                form({
                  title: "Post offline payment",
                  op: "payment",
                  params: { student_id: account.student_id },
                  hint: "Oldest dues first, across all authorized enrollments. Use a unique receipt reference for retries.",
                  fields: [
                    f("receipt", "Receipt number"),
                    amount,
                    f("day", "Payment date", "date", false, d.today),
                    pick(
                      "method",
                      "Method",
                      options("Cash", "Cheque", "Bank transfer", "UPI"),
                    ),
                  ],
                  button: "Post receipt",
                })
              }
            />
            <Button
              label="Add charge"
              icon="plus"
              onPress={() =>
                form({
                  title: "Add fee charge",
                  op: "charge",
                  params: { enrollment_id: id },
                  fields: [
                    label,
                    amount,
                    f("discount", "Concession in INR", "amount", true),
                    due,
                  ],
                })
              }
            />
          </View>
        </Panel>
        <Grid
          title="Charges"
          headers={[
            "Description",
            "Due date",
            "Charge",
            "Discount",
            "Paid",
            "Balance",
          ]}
          rows={account.charges.map((c) => [
            c.name,
            c.due,
            money(c.amount),
            money(c.discount),
            money(c.paid),
            money(c.dueAmount),
          ])}
        />
        {receipts}
      </>
    );
  }
  return (
    <>
      <View style={[s.panel, s.row, { gap: 16 }]}>
        <View style={s.grow}>
          <Select
            label="Section"
            items={groups}
            value={sec}
            change={filter}
            optional
          />
        </View>
        <View style={s.grow}>
          <Select
            label="Status"
            items={options(
              "Paid",
              "Partial",
              "Unpaid",
              "Overdue",
              "No charges",
            )}
            value={state}
            change={show}
            optional
          />
        </View>
      </View>
      <Grid
        title="Fee accounts"
        headers={["Student", "Admission", "Section", "Status", "Balance"]}
        rows={rows.map((x) => [
          x.name,
          x.admission,
          section(x.section_id),
          x.status,
          money(x.due) + (x.overdue ? " · Overdue" : ""),
        ])}
        open={(i) => select(rows[i].id)}
      />
      {receipts}
      {can("finance") && (
        <Grid
          title="Fee rules"
          tools={
            <Button
              primary
              label="New rule"
              onPress={() =>
                form({
                  title: "Section fee rule",
                  op: "structure",
                  hint: "Applies once to current and future enrollments in this section.",
                  fields: [
                    pick("section_id", "Section", groups),
                    label,
                    amount,
                    due,
                  ],
                })
              }
            />
          }
          headers={["Section", "Description", "Amount", "Due"]}
          rows={d.fee_structures.map((x) => [
            section(x.section_id),
            x.name,
            money(x.amount),
            x.due,
          ])}
        />
      )}
    </>
  );
}
const expenseFields = [
  f("name", "Category"),
  f("vendor", "Vendor"),
  amount,
  f("day", "Expense date", "date"),
];
export function Cost({ id }: { id: string }) {
  const { d, can, form, staff } = useOffice();
  const e = d.expenses.find((x) => x.id === id);
  if (!e) return null;
  const rev = d.expense_reversals.find((x) => x.expense_id === id);
  const day = f("day", "Posting date", "date", false, d.today),
    note = f("note", "Reason");
  const reviews = d.approvals.filter((a) => a.expense_id === id);
  return (
    <>
      <Panel
        title={e.name + " · " + money(e.amount!)}
        action={<Tag text={rev ? "Reversed" : e.status} />}
      >
        <T>
          {e.vendor ?? d.employees.find((x) => x.id === e.employee_id)?.name} ·{" "}
          {e.period ?? e.day}
        </T>
        {e.employee_id && (
          <T>
            Base {money(e.base)} + allowances {money(e.allowances)} +
            reimbursement {money(e.reimbursement)} − deductions{" "}
            {money(e.deductions)}
          </T>
        )}
        {e.paid && <T>Paid on {e.paid}</T>}
        {rev && (
          <T>
            Reversed on {rev.day} · {rev.reason}
          </T>
        )}
        <View style={s.row}>
          {e.status === "Review" && can("finance") && (
            <>
              <Button
                label="Approve"
                primary
                onPress={() =>
                  form({
                    title: "Approve expense?",
                    op: "approve",
                    params: { id },
                  })
                }
              />
              <Button
                label="Return"
                onPress={() =>
                  form({
                    title: "Return for changes",
                    op: "return",
                    params: { id },
                    fields: [note],
                  })
                }
              />
            </>
          )}
          {e.status === "Returned" && (
            <Button
              label="Revise and resubmit"
              onPress={() =>
                form({
                  title: "Revise expense",
                  op: "resubmit",
                  params: { id },
                  fields: expenseFields.map((x, i) => ({
                    ...x,
                    initial: [e.name, e.vendor!, String(e.base / 100), e.day][
                      i
                    ],
                  })),
                })
              }
            />
          )}
          {e.status === "Pending" && (
            <Button
              label="Record disbursement"
              primary
              onPress={() =>
                form({
                  title: "Confirm disbursement",
                  op: "disburse",
                  params: { id },
                  fields: [day],
                  button: "Record as paid",
                })
              }
            />
          )}
          {e.paid && !rev && can("reverse") && (
            <Button
              label="Reverse expense"
              danger
              onPress={() =>
                form({
                  title: "Reverse expense",
                  op: "reverseExpense",
                  params: { id },
                  fields: [day, note],
                })
              }
            />
          )}
        </View>
      </Panel>
      {!e.employee_id && <Attachments id={id} invoice write />}
      <Grid
        title="Decisions"
        headers={["Actor", "Decision", "Note"]}
        rows={reviews.map((r) => [staff(r.actor), r.decision, r.note || "—"])}
      />
    </>
  );
}
export default function Finance({ page }: { page: string }) {
  const { d, form } = useOffice();
  const [id, select] = useState(""),
    [emp, filter] = useState(""),
    [team, setTeam] = useState("");
  if (page === "Student fees") return <Fees />;
  if (id)
    return (
      <>
        <Button
          label="Back to ledger"
          icon="arrow-left"
          onPress={() => select("")}
        />
        <Cost id={id} />
      </>
    );
  const payroll = page === "Payroll",
    depts = d.departments.filter((x) => x.branch === page),
    dept = pick("department_id", "Department", depts, false, team);
  const employee = (id: string | null) => d.employees.find((x) => x.id === id);
  const entries = d.expenses.filter(
    (e) =>
      !!e.employee_id === payroll &&
      (!emp || e.employee_id === emp) &&
      (!team || team === e.department_id),
  );
  return (
    <>
      <View style={[s.panel, s.row, { gap: 16 }]}>
        <View style={s.grow}>
          <Select
            label="Department"
            items={depts}
            value={team}
            change={setTeam}
            optional
          />
        </View>
        {payroll && (
          <View style={s.grow}>
            <Select
              label="Employee history"
              items={d.employees}
              value={emp}
              change={filter}
              optional
            />
          </View>
        )}
      </View>
      <View style={s.row}>
        {payroll ? (
          <>
            <Button
              label="Add employee"
              onPress={() =>
                form({
                  title: "Employee record",
                  op: "employee",
                  fields: [
                    dept,
                    f("name", "Employee name"),
                    f("job", "Job title"),
                  ],
                })
              }
            />
            <Button
              primary
              label="Prepare payroll"
              onPress={() =>
                form({
                  title: "Payroll entry",
                  op: "payroll",
                  fields: [
                    dept,
                    pick("employee_id", "Employee", d.employees, false, emp),
                    f("period", "Pay period"),
                    f("day", "Payable date", "date"),
                    f("amount", "Base pay", "amount"),
                    ...["allowances", "reimbursement", "deductions"].map((k) =>
                      f(k, k[0].toUpperCase() + k.slice(1), "amount", true),
                    ),
                  ],
                  button: "Save as pending",
                })
              }
            />
          </>
        ) : (
          <Button
            label="New expense"
            primary
            icon="plus"
            onPress={() =>
              form({
                title: "Record operating cost",
                op: "operation",
                hint: "Open the recorded item to attach a private invoice.",
                fields: [dept, ...expenseFields],
              })
            }
          />
        )}
      </View>
      <Grid
        title={page + " ledger"}
        headers={[
          payroll ? "Employee" : "Category",
          payroll ? "Period" : "Vendor",
          "Date",
          "Amount",
          "Status",
        ]}
        rows={entries.map((e) => [
          employee(e.employee_id)?.name || e.name,
          e.period || e.vendor!,
          e.day,
          money(e.amount!),
          d.expense_reversals.some((r) => r.expense_id === e.id)
            ? "Reversed"
            : e.status,
        ])}
        open={(i) => select(entries[i].id)}
      />
      {payroll && (
        <Grid
          title="Employees"
          headers={["Name", "Job", "Department"]}
          rows={d.employees.map((x) => [
            x.name,
            x.job,
            depts.find((t) => t.id === x.department_id)!.name,
          ])}
          open={(i) => filter(d.employees[i].id)}
        />
      )}
    </>
  );
}
