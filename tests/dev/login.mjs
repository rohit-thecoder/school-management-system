// React Native Web checks raw text children only in development.
// Start Expo with npm run web -- --localhost --port 8090 before this test.
import { chromium } from "playwright";
import { existsSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";

test("login and recovery render without React Native or Auth diagnostics", async (t) => {
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROME_BIN ||
      (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
  });
  t.after(() => browser.close());
  const page = await browser.newPage();
  const problems = new Set();
  page.on("pageerror", (error) => problems.add(error.message));
  page.on("console", (message) => {
    const text = message.text();
    if (text.includes("Unexpected text node"))
      problems.add("Unexpected text node");
    if (text.includes('"lock" option is deprecated'))
      problems.add("Deprecated Auth lock");
  });
  await page.goto("http://127.0.0.1:8090", { timeout: 300000 });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Open staff portal");
  await page.getByText("Welcome back").waitFor({ timeout: 180000 });
  await click("Sign in");
  await page.getByText("Enter your staff email address.").waitFor();
  await click("Forgot password?");
  await page.getByText("Reset password", { exact: true }).waitFor();
  await click("Back to sign in");
  await page.getByText("Welcome back").waitFor();
  assert.deepEqual([...problems], []);
});
