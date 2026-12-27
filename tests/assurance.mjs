import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { schoolFixture } from "./support/postgres.mjs";
test("verified factors and installation policy require MFA before school access", async (t) => {
  const { owner, one, root } = await schoolFixture(t, 55151);
  await owner.ok("invite", { email: one.email });
  await one.ok("me");
  await root.query("insert into auth.mfa_factors values($1,'verified')", [
    one.id,
  ]);
  assert.equal((await one.call("snapshot")).error, "MFA_REQUIRED");
  for (const table of ["schools", "staff_memberships"])
    assert.equal(
      (await one.c.query("select * from public." + table)).rowCount,
      0,
    );
  await assert.rejects(
    one.c.query("select office.run_after_assurance(null,'me','{}')"),
    /permission denied/,
  );
  assert.ok((await owner.snap()).principal);
  await root.query(await readFile("supabase/checks/require-mfa.sql", "utf8"));
  const {
    rows: [check],
  } = await root.query(await readFile("supabase/checks/read-only.sql", "utf8"));
  assert.equal(check.mfa_required, true);
  assert.equal(check.anon_rpc, false);
  assert.equal(check.staff_rpc, true);
  assert.equal(check.bypass_allowed, false);
  assert.equal(check.direct_student_write, false);
  assert.equal((await owner.call("me")).error, "MFA_REQUIRED");
  assert.equal(
    (await owner.call("settings", { timezone: "UTC" })).error,
    "MFA_REQUIRED",
  );
  await owner.c.query("select set_config('request.jwt.claims',$1,false)", [
    JSON.stringify({ session_id: owner.sid, sub: owner.id, aal: "aal2" }),
  ]);
  assert.ok((await owner.snap()).principal);
  await owner.ok("access", { member: one.id, active: false });
  assert.ok(
    (
      await owner.call("grant", {
        member: one.id,
        role_id: (await owner.snap()).roles[0].id,
      })
    ).error,
  );
  await root.query("delete from auth.sessions where id=$1", [owner.sid]);
  await assert.rejects(owner.snap(), /Permission denied/);
});
