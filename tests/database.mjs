import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { schoolFixture } from "./support/postgres.mjs";

test("Postgres 17 • fresh replay, staff, enrollment, results, finance and restoration", async (t) => {
  const {
    clients,
    admin,
    root,
    client,
    owner,
    vp,
    one,
    two,
    head,
    team,
    foreign,
  } = await schoolFixture(t);
  const no = async (promise) =>
    assert.ok((await promise).error, "Expected denied request");
  await no(one.call("snapshot", {}, foreign));
  await assert.rejects(
    one.c.query("select * from students"),
    /permission denied/,
  );
  await assert.rejects(
    one.c.query("select office.bootstrap(null,null,null)"),
    /permission denied/,
  );
  await assert.rejects(
    root.query("insert into auth.users(id) values(gen_random_uuid())"),
    /invitation/,
  );
  // Match the actual order used by GoTrue when a staff member is invited.
  await root.query("begin");
  const invited = randomUUID();
  await root.query("insert into auth.users(id) values($1)", [invited]);
  await root.query("update auth.users set invited_at=now() where id=$1", [
    invited,
  ]);
  await root.query("commit");
  for (const person of [vp, one, two, head, team]) {
    await owner.ok("invite", { email: person.email });
    assert.equal((await person.ok("me")).schools.length, 1);
  }
  const role = async (name) =>
    (await owner.snap()).roles.find((r) => r.name === name).id;
  const grant = async (issuer, person, name, expires) =>
    issuer.ok("grant", {
      member: person.id,
      role_id: await role(name),
      expires,
    });
  await grant(owner, vp, "Vice Principal");
  await grant(vp, head, "Finance Head");
  await no(
    vp.call("grant", { member: vp.id, role_id: await role("Finance Head") }),
  );
  await no(owner.call("access", { member: owner.id, active: false }));
  const year = Number((await owner.snap()).today.slice(0, 4)),
    day = year + "-01-01",
    ends = year + "-12-31";
  const setup = async (op, p) => (await vp.ok(op, p)).id;
  const session_id = await setup("session", {
    name: "Current",
    starts: day,
    ends,
  });
  const class_id = await setup("class", { name: "9" });
  const section = async (name) =>
    setup("section", { class_id, name, session_id });
  const A = await section("A"),
    B = await section("B");
  const assign = (person, section_id, starts, end) =>
    setup("assign", {
      member: person.id,
      section_id,
      starts,
      ends: end,
      entry: true,
    });
  const firstAssignment = await assign(one, A, day, ends);
  const plan = await one.ok("plan", {
    name: "Request entry access for this section",
  });
  await no(two.call("review", { id: plan.id, review: "Unauthorized" }));
  await vp.ok("review", { id: plan.id, review: "Approved" });
  assert.equal((await one.snap()).staff_plans[0].status, "Reviewed");
  await no(one.call("export"));
  await no(
    vp.call("grant", { member: two.id, role_id: await role("Vice Principal") }),
  );
  await assert.rejects(
    one.c.query("delete from audit_logs"),
    /permission denied/,
  );
  await vp.ok("entry", { id: firstAssignment, entry: false });
  await no(
    one.call("register", { section_id: A, token: randomUUID(), rows: [{}] }),
  );
  assert.equal((await one.snap()).entry.length, 0);
  await vp.ok("entry", { id: firstAssignment, entry: true });
  const C = await section("C");
  const extra = await assign(one, C, day, ends);
  assert.equal((await one.snap()).entry.length, 2);
  await vp.ok("unassign", { id: extra });
  assert.equal((await one.snap()).entry.length, 1);
  await assign(two, B, day, ends);
  const row = (i) => ({
    name: "Pupil " + i,
    roll: String(i),
    admission: "A" + i,
    guardian: "Guardian",
    phone: "1234567890",
    guardian_phone: "1234567890",
  });
  const batch = (section_id, rows) => ({
    section_id,
    rows,
    token: randomUUID(),
  });
  await no(two.call("register", batch(A, [row(0)])));
  const rows = Array.from({ length: 500 }, (_, i) => row(i % 470));
  const all = batch(A, rows);
  assert.equal((await one.ok("preview", all)).errors.length, 30);
  await no(one.call("register", all));
  assert.equal((await one.snap()).students.length, 0);
  const good = batch(A, rows.slice(0, 470));
  await one.ok("register", good);
  assert.ok((await one.ok("register", good)).replay);
  await two.ok("register", batch(B, [row(500)]));
  assert.equal((await owner.snap()).students.length, 471);
  assert.equal((await two.snap()).students.length, 1);
  const first = await one.snap(),
    e = first.enrollments[0],
    student_id = e.student_id;
  assert.equal(first.students.length, 470);
  assert.equal(first.charges.length, 0);
  await no(one.call("archive", { id: e.id }));
  await owner.ok("role", { name: "Senior", rights: ["archive"] });
  await grant(owner, one, "Senior", "2020-01-01");
  await no(one.call("archive", { id: e.id }));
  await grant(owner, one, "Senior");
  await one.ok("archive", { id: e.id });
  await no(one.call("settings", {}));
  await owner.ok("restore", { id: e.id });
  await owner.ok("revoke", { member: one.id, role_id: await role("Senior") });
  await no(one.call("archive", { id: e.id }));
  const doc = await one.ok("stage", { enrollment_id: e.id, name: "proof.pdf" });
  const upload = "insert into storage.objects values($1,$2)";
  await assert.rejects(two.c.query(upload, [doc.bucket, doc.path]));
  await one.c.query(upload, [doc.bucket, doc.path]);
  await one.ok("finish", { id: doc.id });
  assert.equal(
    (await two.c.query("select * from storage.objects")).rowCount,
    0,
  );
  assert.equal(
    (await owner.c.query("select * from storage.objects")).rowCount,
    0,
  );
  await no(two.call("documentLink", { id: doc.id }));
  assert.equal((await owner.ok("documentLink", { id: doc.id })).path, doc.path);
  await no(one.call("cancelUpload", { id: doc.id }));
  const pending = await one.ok("stage", {
    enrollment_id: e.id,
    name: "temporary.pdf",
  });
  await one.ok("cancelUpload", { id: pending.id });
  await assert.rejects(one.c.query(upload, [pending.bucket, pending.path]));
  const exam_id = await setup("exam", {
    session_id,
    day,
    name: "Year test",
    eligible: true,
  });
  const subject_id = await setup("subject", {
    exam_id,
    name: "Maths",
    possible: 100,
  });
  const mark = (earned) => ({
    section_id: A,
    subject_id,
    rows: [{ admission: "A0", earned }],
  });
  await no(one.call("marks", mark(101)));
  await no(two.call("marks", mark(70)));
  await one.ok("marks", mark(70));
  const department = async (branch, name, section_id, parent_id) =>
    (await head.ok("department", { branch, name, section_id, parent_id })).id;
  const parent = await department("Fees", "Fees"),
    fees = await department("Fees", "Team A", A, parent);
  const ops = await department("Operations", "Running costs"),
    pay = await department("Payroll", "Staff costs");
  await head.ok("join", { member: team.id, department_id: fees });
  assert.equal((await team.snap()).students.length, 0);
  assert.equal((await team.snap()).accounts.length, 470);
  await no(
    team.call("operation", {
      token: randomUUID(),
      department_id: ops,
      amount: 123,
      day,
      vendor: "Vendor",
      name: "Utility",
    }),
  );
  for (let i = 0; i < 2; i++)
    await team.ok("charge", {
      enrollment_id: e.id,
      name: "Fee " + i,
      amount: 500000,
      due: day,
    });
  const payment = {
    student_id,
    amount: 600000,
    method: "Cash",
    day,
    receipt: "R1",
  };
  const receipt = await team.ok("payment", payment);
  assert.ok((await team.ok("payment", payment)).replay);
  const competing = await Promise.all(
    [head, owner].map((person, i) =>
      person.call("payment", { ...payment, amount: 400000, receipt: "X" + i }),
    ),
  );
  assert.equal(competing.filter((r) => r.error).length, 1);
  await no(team.call("reverse", { id: receipt.id, day, reason: "Correction" }));
  await owner.ok("reverse", { id: receipt.id, day, reason: "Correction" });
  assert.equal(
    (await owner.snap()).allocations.reduce((a, b) => a + b.amount, 0),
    1000000,
  );
  await owner.ok("settings", {
    timezone: "Asia/Kolkata",
    include_ties: true,
    cross_grade: false,
    threshold: 1,
  });
  const expense = {
    token: randomUUID(),
    department_id: ops,
    amount: 100,
    day,
    vendor: "Vendor",
    name: "Utility",
  };
  const { id } = await head.ok("operation", expense);
  assert.ok((await head.ok("operation", expense)).replay);
  await no(head.call("operation", { ...expense, amount: 220 }));
  await no(head.call("disburse", { id, day }));
  await head.ok("return", { id, note: "Check" });
  await head.ok("resubmit", { ...expense, id });
  await head.ok("approve", { id });
  await head.ok("disburse", { id, day });
  const employee = await head.ok("employee", {
    name: "Sam",
    job: "Guard",
    department_id: pay,
  });
  await head.ok("payroll", {
    token: randomUUID(),
    department_id: pay,
    employee_id: employee.id,
    amount: 500,
    day,
    allowances: 100,
    reimbursement: 50,
    deductions: 75,
    period: "Jan",
  });
  assert.equal(
    (await head.snap()).expenses.find((x) => x.employee_id).amount,
    575,
  );
  const next = await setup("session", {
    starts: year + 1 + "-01-01",
    ends: year + 1 + "-12-31",
    name: "Next",
  });
  const nextSection = await setup("section", {
    name: "B",
    session_id: next,
    class_id: await setup("class", { name: "10" }),
  });
  await owner.ok("promote", {
    id: e.id,
    section_id: nextSection,
    roll: "2",
    status: "Promoted",
  });
  const history = await owner.snap();
  assert.equal(
    history.enrollments.filter((x) => x.student_id === student_id).length,
    2,
  );
  assert.equal(history.charges.length, 2);
  assert.equal(history.results.length, 1);
  assert.equal(history.documents.length, 1);
  const testPupil = history.enrollments.find((x) => x.section_id === B);
  await owner.ok("promote", { id: testPupil.id, status: "Transferred" });
  await no(owner.call("promote", { id: testPupil.id, status: "Graduated" }));
  const repeatedSection = await setup("section", {
    session_id: next,
    class_id,
    name: "Repeat",
  });
  await owner.ok("structure", {
    section_id: repeatedSection,
    amount: 5000,
    name: "Reading",
    due: year + 1 + "-01-15",
  });
  const repeated = await owner.ok("promote", {
    id: history.enrollments.find(
      (x) => x.section_id === A && x.status === "Active",
    ).id,
    status: "Repeated",
    section_id: repeatedSection,
    roll: "1",
  });
  assert.equal(
    (await owner.snap()).charges.filter((c) => c.enrollment_id === repeated.id)
      .length,
    1,
  );
  await owner.ok("promote", { id: repeated.id, status: "Graduated" });
  const revised = await owner.snap();
  assert.equal(
    revised.enrollments.find((x) => x.id === repeated.id).status,
    "Graduated",
  );
  await owner.ok("access", { member: one.id, active: false });
  await no(one.call("snapshot"));
  await root.query("delete from auth.sessions where user_id=$1", [two.id]);
  await assert.rejects(two.snap(), /Permission denied/);
  await Promise.all(clients.splice(1).map((c) => c.end()));
  await admin.query("create database restored template school");
  const restored = await client("restored");
  assert.equal((await restored.query("select * from students")).rowCount, 471);
});
