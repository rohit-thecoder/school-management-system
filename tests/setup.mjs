import test from "node:test";
import assert from "node:assert/strict";
import { schoolFixture } from "./support/postgres.mjs";
test("Only a verified, designated Principal can activate an empty school once", async (t) => {
  const { owner, one, root } = await schoolFixture(t, 55147, true);
  const issue = async () =>
    (await root.query("select office.issue_setup_code() code")).rows[0].code;
  const redeem = (code, c = root) =>
    c.query("select public.reserve_first_school($1,'First School',$2)", [
      code,
      owner.email,
    ]);
  await assert.rejects(
    one.c.query("select office.issue_setup_code()"),
    /permission denied/,
  );
  const expired = await issue();
  await root.query(
    "update office.initial_setup set valid_until=now()-interval '1 minute'",
  );
  await assert.rejects(redeem(expired), /Invalid/);
  const old = await issue(),
    code = await issue();
  await assert.rejects(redeem(old), /Invalid/);
  await assert.rejects(redeem(code, one.c), /permission denied/);
  await redeem(code);
  await assert.rejects(redeem(code), /Invalid/);
  assert.equal((await one.ok("me")).schools.length, 0);
  await root.query(
    "update auth.users set email_confirmed_at=null where id=$1",
    [owner.id],
  );
  await assert.rejects(owner.call("me"), /Permission denied/);
  await root.query(
    "update auth.users set email_confirmed_at=now() where id=$1",
    [owner.id],
  );
  const { schools } = await owner.ok("me");
  assert.equal(schools[0].name, "First School");
  const snap = await owner.ok("snapshot", {}, schools[0].id);
  assert.equal(snap.principal, true);
  assert.equal(snap.roles.length, 3);
  assert.equal((await owner.ok("me")).schools.length, 1);
  await assert.rejects(issue(), /already configured/);
});
