// Browser-only integration fixture. No Supabase client, secrets or live accounts.
import { prepareSchool } from "./prepare";

let active, closeOffice;
export const message = (e) => e.message || "Could not complete this action.";
export function choose(actor, exit) {
  active = actor;
  closeOffice = exit;
}
export function request(s, op, p = {}) {
  if (op === "stage") throw Error("Private storage is disabled in practice.");
  return active.ok(op, p, s);
}
export const db = {
  auth: {
    signOut() {
      closeOffice();
      return {};
    },
  },
  functions: {
    invoke() {
      throw Error(
        "Email and private files require a connected school. They are disabled in practice.",
      );
    },
  },
};

export async function practiceSchool(populated, name) {
  const [{ PGlite }, schema] = await Promise.all([
    window.loadPracticeDB(),
    fetch("/practice/schema.json").then((r) => r.json()),
  ]);
  const pg = await PGlite.create();
  for (const sql of schema) await pg.exec(sql);
  const school = { name: populated ? "Willow Academy" : name };
  const people = [];
  async function person(name, label, task) {
    const id = crypto.randomUUID(),
      sid = crypto.randomUUID(),
      email = name + "@example.invalid";
    await pg.query("insert into auth.users values ($1,$2,now(),null,now())", [
      id,
      email,
    ]);
    await pg.query("insert into auth.sessions values ($1,$2,null)", [sid, id]);
    const ok = (op, p = {}, s = school.id) =>
      pg.transaction(async (tx) => {
        await tx.exec("set local role authenticated");
        await tx.query("select set_config('request.jwt.claims',$1,true)", [
          JSON.stringify({ sub: id, session_id: sid }),
        ]);
        const { rows } = await tx.query(
          "select public.office_request($1,$2,$3) as result",
          [s, op, JSON.stringify(p)],
        );
        const answer = rows[0].result;
        if (answer.error) throw Error(answer.error);
        return answer;
      });
    const actor = { label, id, email, ok, snap: () => ok("snapshot"), task };
    people.push(actor);
    return actor;
  }
  const owner = await person(
    "principal",
    "Principal",
    "Open Staff to inspect grants, or Classes to create a session, class and section.",
  );
  school.id = (
    await pg.query("select office.bootstrap($1,$2,$3) as id", [
      owner.id,
      owner.email,
      school.name,
    ])
  ).rows[0].id;
  const vp = await person(
    "vp",
    "Vice Principal",
    "Open Classes to manage teacher assignments. Review staff requests in Work plans.",
  );
  const one = await person(
    "teacher-a",
    "Teacher A",
    "Open Students to preview an admission. Check your section in Results.",
  );
  const two = await person(
    "teacher-b",
    "Teacher B",
    "Compare your roster with Teacher A. Submit a request under Work plans.",
  );
  const head = await person(
    "finance",
    "Finance Head",
    "Open Teams to review scopes. Create fee rules under Student fees.",
  );
  const fees = await person(
    "fees",
    "Fee clerk",
    "Open Student fees to record a partial payment against an unpaid balance.",
  );
  const ops = await person(
    "operations",
    "Operations clerk",
    "Use Operations to enter a vendor expense and record disbursement.",
  );
  const pay = await person(
    "payroll",
    "Payroll clerk",
    "Use Payroll to add an employee and prepare a new pay period.",
  );
  await person(
    "staff",
    "Staff",
    "Submit a plan and switch to Vice Principal to review it.",
  );
  if (populated) await prepareSchool({ owner, one, two });
  for (const member of people.slice(1)) {
    if (populated && [one, two].includes(member)) continue;
    await owner.ok("invite", { email: member.email });
    await member.ok("me");
  }
  if (populated) {
    const { roles, sections, departments } = await owner.snap();
    for (const [member, name] of [
      [vp, "Vice Principal"],
      [one, "Class Teacher"],
      [two, "Class Teacher"],
      [head, "Finance Head"],
    ]) {
      await owner.ok("grant", {
        member: member.id,
        role_id: roles.find((r) => r.name === name).id,
      });
    }
    const section_id = sections.find((s) => s.name === "A").id;
    const feeTeam = await head.ok("department", {
      name: "Grade 10 A fees",
      branch: "Fees",
      section_id,
    });
    for (const [member, department_id] of [
      [fees, feeTeam.id],
      [ops, departments.find((d) => d.branch === "Operations").id],
      [pay, departments.find((d) => d.branch === "Payroll").id],
    ]) {
      await head.ok("join", { member: member.id, department_id });
    }
  }
  return { school, people };
}
