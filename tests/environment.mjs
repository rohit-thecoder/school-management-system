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
