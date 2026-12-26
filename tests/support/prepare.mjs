export async function prepareSchool(fx) {
  const { owner, one, two } = fx;
  const today = (await owner.snap()).today,
    year = today.slice(0, 4);
  const ids = async (op, p) => (await owner.ok(op, p)).id;
  const session_id = await ids("session", {
    name: "Academic year " + year,
    starts: year + "-01-01",
    ends: year + "-12-31",
  });
  const class_id = await ids("class", { name: "Grade 10" });
  const team = await ids("department", {
    branch: "Operations",
    name: "Campus services",
  });
  const payroll = await ids("department", {
    branch: "Payroll",
    name: "Staff costs",
  });
  const employee_id = await ids("employee", {
    department_id: payroll,
    name: "Jules Shah",
    job: "Teacher",
  });
  const expense = await ids("operation", {
    token: crypto.randomUUID(),
    department_id: team,
    amount: 852500,
    day: today,
    name: "Electricity",
    vendor: "Campus Power",
  });
  await owner.ok("disburse", { id: expense, day: today });
  const salary = await ids("payroll", {
    token: crypto.randomUUID(),
    department_id: payroll,
    employee_id,
    amount: 2650000,
    period: today.slice(0, 7),
    day: today,
  });
  await owner.ok("disburse", { id: salary, day: today });
  const exam = await ids("exam", {
    name: "Term examination",
    session_id,
    eligible: true,
    day: today,
  });
  const subject_id = await ids("subject", {
    name: "English",
    exam_id: exam,
    possible: 100,
  });
  await owner.ok("settings", {
    timezone: "Asia/Kolkata",
    cross_grade: true,
    include_ties: true,
  });
  let first;
  for (const [section, teacher] of [
    ["A", one],
    ["B", two],
  ]) {
    await owner.ok("invite", { email: teacher.email });
    await teacher.ok("me");
    const section_id = await ids("section", {
      name: section,
      session_id,
      class_id,
    });
    first ??= section_id;
    await owner.ok("assign", {
      member: teacher.id,
      section_id,
      entry: true,
      starts: year + "-01-01",
      ends: year + "-12-31",
    });
    await owner.ok("structure", {
      section_id,
      amount: 1000000,
      name: "Tuition",
      due: today,
    });
    const names =
      section === "A"
        ? [
            "Mira Kapoor",
            "Aditya Rao",
            "Amal Singh",
            "Asha Thomas",
            "Priya Patel",
            "Disha Shah",
            "Mary Bell",
            "Pia West",
            "Nina Green",
            "Ari Das",
            "Theo John",
            "Will Chang",
            "Ivy Lake",
          ]
        : ["Sahil Kumar", "Noor Kaur"];
    const rows = names.map((name, i) => ({
      admission: section + (100 + i),
      name,
      roll: String(i + 1),
      phone: "0000000000",
      guardian: "Synthetic Guardian",
      guardian_phone: "0000000000",
    }));
    await teacher.ok("register", {
      section_id,
      rows,
      token: crypto.randomUUID(),
    });
    await teacher.ok("marks", {
      section_id,
      subject_id,
      rows: rows
        .slice(0, 5)
        .map((r, i) => ({ admission: r.admission, earned: 97 - i * 3 })),
    });
  }
  const all = await owner.snap();
  for (const [i, acc] of all.accounts.slice(0, 9).entries()) {
    await owner.ok("payment", {
      student_id: acc.student_id,
      amount: i % 3 ? 1000000 : 600000,
      receipt: "SO-" + (100 + i),
      day: today,
      method: i % 2 ? "Cash" : "Bank transfer",
    });
  }
  return first;
}
