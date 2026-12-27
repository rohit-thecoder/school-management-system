import { readFileSync, existsSync, writeFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { spawnSync } from "node:child_process";
import { environmentIssue } from "../src/environment.ts";
// Never mix release variables with the local development .env.
const file = ".env.release.local";
const config = existsSync(file)
  ? parseEnv(readFileSync(file, "utf8"))
  : process.env;
const url = config.EXPO_PUBLIC_SUPABASE_URL ?? "",
  key = config.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
const issue = environmentIssue(config.EXPO_PUBLIC_APP_ENV ?? "", url, key);
if (issue || config.EXPO_PUBLIC_APP_ENV !== "production")
  throw Error(issue || "Release requires production.");
const env = Object.fromEntries(
  Object.entries(process.env).filter(([k]) => !k.startsWith("EXPO_PUBLIC_")),
);
Object.assign(env, {
  EXPO_NO_DOTENV: "1",
  EXPO_PUBLIC_APP_ENV: "production",
  EXPO_PUBLIC_SUPABASE_URL: url,
  EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key,
});
const run = (script, ...args) => {
  const r = spawnSync(process.execPath, [script, ...args], {
    env,
    stdio: "inherit",
  });
  if (r.status !== 0) process.exit(r.status || 1);
};
run("node_modules/typescript/bin/tsc", "--noEmit");
run("node_modules/eslint/bin/eslint.js", "app", "src", "tests", "scripts");
run(
  "node_modules/expo/bin/cli",
  "export",
  "--clear",
  "--platform",
  "web",
  "--max-workers",
  "2",
  "--output-dir",
  "release-web",
);
const rules = "release-web/_headers";
const securityHeaders = readFileSync(rules, "utf8").replaceAll(
  "*.supabase.co",
  new URL(url).host,
);
if (!securityHeaders.includes(url))
  throw Error("Missing project origin in CSP");
writeFileSync(rules, securityHeaders);
