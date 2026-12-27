import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { environmentIssue } from "../src/environment.ts";
import { authWarnings } from "./auth-settings.mjs";

async function checkHost() {
  const expected = process.argv[2];
  if (!["production", "development"].includes(expected))
    throw Error("Choose development or production.");
  const file = expected === "production" ? ".env.release.local" : ".env.local";
  const config = existsSync(file)
    ? parseEnv(readFileSync(file, "utf8"))
    : process.env;
  const mode = config.EXPO_PUBLIC_APP_ENV,
    url = config.EXPO_PUBLIC_SUPABASE_URL ?? "",
    key = config.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
  if (mode !== expected)
    throw Error(
      "Set EXPO_PUBLIC_APP_ENV=" + expected + " in " + file + " or CI.",
    );
  const issue = environmentIssue(mode, url, key);
  if (issue) throw Error(issue);
  console.log("Checking " + mode + " at " + new URL(url).host);
  const response = await fetch(url + "/auth/v1/settings", {
    headers: { apikey: key },
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok)
    throw Error(
      "Auth settings returned HTTP " +
        response.status +
        ". Check project availability and the matching publishable key.",
    );
  const warnings = authWarnings(await response.json());
  console.log(
    "Auth settings reached. No invitations sent and no data changed.",
  );
  if (warnings.length) {
    for (const warning of warnings) console.error("ACTION: " + warning);
    process.exitCode = 1;
    return;
  }
  console.log(
    "Public Auth checks passed. Still verify SMTP, redirects, MFA, school access and storage per RELEASE.md.",
  );
}
checkHost().catch((e) => {
  console.error(
    e instanceof TypeError || e.name === "TimeoutError"
      ? "Cannot reach Auth. Check the network and project state."
      : e.message,
  );
  process.exitCode = 1;
});
