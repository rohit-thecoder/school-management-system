import { environmentIssue } from "../src/environment.ts";
const config = process.env;
const mode = config.EXPO_PUBLIC_APP_ENV;
const expected =
  config.EAS_BUILD_PROFILE === "production" ? "production" : "development";
if (mode !== expected)
  throw Error("Wrong client environment for EAS build profile.");
const issue = environmentIssue(
  mode,
  config.EXPO_PUBLIC_SUPABASE_URL ?? "",
  config.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
);
if (issue) throw Error(issue);
if (!config.EXPO_PUBLIC_SUPABASE_URL.startsWith("https://"))
  throw Error("EAS builds need a hosted project.");
