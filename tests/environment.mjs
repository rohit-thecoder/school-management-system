import test from "node:test";
import assert from "node:assert/strict";
import { developmentRef, environmentIssue } from "../src/environment.ts";
test("reject wrong-project builds and wrong key types", () => {
  const development = "https://" + developmentRef + ".supabase.co",
    other = "https://abcdefghijklmnopqrst.supabase.co",
    publishable = "sb_publishable_syntheticKeyForTests";
  assert.equal(environmentIssue("development", development, publishable), "");
  assert.equal(environmentIssue("production", other, publishable), "");
  for (const url of [
    development,
    "http://localhost:54321",
    "https://example.com",
    "",
  ])
    assert.ok(environmentIssue("production", url, publishable));
  assert.ok(environmentIssue("development", other, publishable));
  assert.ok(
    environmentIssue("production", other, "sb_secret_notARealCredential"),
  );
});
import { authWarnings } from "../scripts/auth-settings.mjs";
test("deployment checks flag open registration, missing email verification and anonymous access", () => {
  const safe = {
    disable_signup: true,
    mailer_autoconfirm: false,
    external: { email: true, anonymous_users: false },
  };
  assert.deepEqual(authWarnings(safe), []);
  assert.equal(authWarnings({ ...safe, disable_signup: false }).length, 1);
  assert.equal(
    authWarnings({
      ...safe,
      mailer_autoconfirm: true,
      external: { email: false, anonymous_users: true },
    }).length,
    3,
  );
  assert.equal(authWarnings({}).length, 4);
});
