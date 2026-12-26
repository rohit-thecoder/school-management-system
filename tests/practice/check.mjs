import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { chromium } from "playwright";

test("practice uses isolated identities and applies real grants", async (t) => {
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROME_BIN ||
      (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
  });
  t.after(() => browser.close());
  const page = await browser.newPage({
    viewport: { width: 1380, height: 900 },
  });
  const origin = process.env.PRACTICE_ORIGIN || "http://127.0.0.1:4173";
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 180));
  });
  await page.route("**/*", (route) => {
    const u = new URL(route.request().url());
    if (u.origin === origin) return route.continue();
    errors.push(u.hostname);
    return route.abort();
  });
  const btn = (name) => page.getByRole("button", { name, exact: true }).first();
  const see = (text) => page.getByText(text, { exact: true }).first().waitFor();
  const click = (name) => btn(name).click();
  const change = async (name) => {
    await click("Switch role");
    await click(name);
    await see("Overview");
  };
  page.setDefaultTimeout(40000);
  try {
    await page.goto(origin + "/practice/");
    await click("Explore Willow Academy");
    await see("Willow Academy");
    await see("Net collections");
    await click("Students");
    await see("Student directory · 15");
    for (const [user, menu, text, hidden] of [
      ["Vice Principal", "Classes", "Assign teacher", "Payroll"],
      ["Teacher A", "Students", "Student directory · 13", "Staff"],
      ["Teacher B", "Students", "Student directory · 2", "Student fees"],
      ["Finance Head", "Teams", "New department", "Students"],
      ["Fee clerk", "Student fees", "Fee accounts · 13", "Payroll"],
      ["Operations clerk", "Operations", "Campus Power", "Student fees"],
      ["Payroll clerk", "Payroll", "Jules Shah", "Operations"],
      ["Staff", "Work plans", "Submit plan", "Classes"],
    ]) {
      await change(user);
      await click(menu);
      await see(text);
      assert.equal(await btn(hidden).count(), 0);
    }
    await click("Submit plan");
    await page
      .getByLabel("Work plan or section entry request")
      .fill("Review my plan");
    await click("Save changes");
    await see("Review my plan");
    await change("Vice Principal");
    await click("Work plans");
    await see("Review my plan");
    await page.reload();
    await page.getByLabel("Practice school name").fill("Training campus");
    await click("Practice setup");
    await see("Training campus");
    await click("Staff");
    await click("Grant role");
    await click("Staff member Select");
    await click("vp@example.invalid");
    await click("Role Select");
    await click("Vice Principal");
    await click("Save changes");
    await see("Role grants · 1");
    await change("vp");
    await click("Classes");
    await see("Assign teacher");
    await page.setViewportSize({ width: 390, height: 844 });
    await click("Switch role");
    await click("Principal");
    await click("Menu");
    await click("Settings");
    await see("Edit school settings");
    assert.deepEqual(errors, []);
  } catch (e) {
    console.error(errors, (await page.locator("body").innerText()).slice(-950));
    throw e;
  }
});
