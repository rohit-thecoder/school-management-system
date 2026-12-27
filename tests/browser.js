// The browser cannot reach a hosted project. Auth is a disposable test transport,
// while each office request runs the actual SQL as its selected authenticated user.
import test from "node:test";
import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve, extname, sep } from "node:path";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { prepareSchool } from "./support/prepare.mjs";
import { schoolFixture } from "./support/postgres.mjs";
import { columns, workbook } from "../src/excel.ts";
const output = resolve("dist");
const captureDir = process.env.SCHOOL_CAPTURE_DIR;
const mime = {
  ".js": "text/javascript",
  ".ttf": "font/ttf",
  ".css": "text/css",
  ".png": "image/png",
  ".html": "text/html",
};
async function start(t) {
  await readFile(resolve(output, "index.html"));
  const csp = (await readFile(resolve(output, "_headers"), "utf8"))
    .match(/Content-Security-Policy: (.+)/)[1]
    .replace("connect-src ", "connect-src http://127.0.0.1:54321 ");
  const server = createServer(async (req, res) => {
    try {
      const file = resolve(
        output,
        "." +
          new URL(req.url, "http://localhost").pathname.replace(
            /^\/(?:login|setup|[a-z-]+\/[a-z-]+)?$/,
            "/index.html",
          ),
      );
      if (!file.startsWith(output + sep)) throw Error("path");
      const bytes = await readFile(file);
      res.writeHead(200, {
        "content-security-policy": csp,
        "content-type": mime[extname(file)] || "application/octet-stream",
      });
      res.end(bytes);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  return "http://127.0.0.1:" + server.address().port;
}
async function intercept(context, users) {
  const signed = new Map();
  await context.route("**/*", async (route) => {
    const request = route.request(),
      url = new URL(request.url());
    if (
      url.hostname === "127.0.0.1" &&
      url.pathname !== "/rest/v1/rpc/office_request" &&
      !url.pathname.startsWith("/auth/")
    )
      return route.continue();
    const headers = {
      "access-control-allow-origin": "*",
      "access-control-allow-headers": "*",
      "access-control-allow-methods": "*",
    };
    const reply = (json, status = 200) =>
      route.fulfill({ json, status, headers });
    if (request.method() === "OPTIONS")
      return route.fulfill({ status: 204, headers });
    if (url.pathname === "/auth/v1/token") {
      const match = users.find((u) => u.email === request.postDataJSON().email);
      if (!match)
        return reply(
          { error_code: "invalid_credentials", msg: "Invalid credentials" },
          400,
        );
      const token = randomUUID();
      signed.set("Bearer " + token, match);
      return reply({
        access_token: token,
        expires_in: 3600,
        token_type: "bearer",
        refresh_token: randomUUID(),
        user: {
          id: match.id,
          email: match.email,
          role: "authenticated",
          app_metadata: {},
          user_metadata: {},
        },
      });
    }
    const auth = request.headers().authorization;
    if (url.pathname === "/auth/v1/logout") {
      signed.delete(auth);
      return route.fulfill({ status: 204, headers });
    }
    const identity = signed.get(auth);
    if (url.pathname === "/rest/v1/rpc/office_request" && identity) {
      const { op, p, s } = request.postDataJSON();
      return reply(await identity.call(op, p, s));
    }
    return reply({ message: "Test network blocked" }, 403);
  });
}
test("Expo browser journey • disposable Principal and teacher sessions", async (t) => {
  const origin = await start(t);
  const fx = await schoolFixture(t, 55133);
  await prepareSchool(fx);
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROME_BIN ||
      (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
    headless: true,
  });
  t.after(() => browser.close());
  const context = await browser.newContext({
    viewport: { width: 1440, height: 990 },
  });
  await intercept(context, [fx.owner, fx.one]);
  const page = await context.newPage();
  page.setDefaultTimeout(25000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 180)));
  const screenshot = async (name) => {
    if (!captureDir) return;
    await mkdir(captureDir, { recursive: true });
    await page.waitForTimeout(300);
    await page.screenshot({ path: resolve(captureDir, name + ".png") });
  };
  const button = (name) =>
    page.getByRole("button", { name, exact: true }).first();
  const see = (name) => page.getByText(name, { exact: true }).first().waitFor();
  const fill = (name, value) =>
    page.getByLabel(name, { exact: true }).fill(value);
  async function login(person) {
    await fill("Email address", person.email);
    await fill("Password", randomUUID());
    await button("Sign in").click();
    await see("Willow Academy");
    await see("Overview");
  }
  try {
    await page.goto(origin);
    await button("Open staff portal").waitFor();
    await screenshot("home");
    await button("Services").click();
    await page.waitForTimeout(460);
    await screenshot("services");
    await button("Student records").click();
    await see("Bring your class roster up to date");
    await page.waitForTimeout(460);
    await screenshot("how");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await button("Sign in").waitFor();
    await screenshot("home-phone");
    await page.setViewportSize({ width: 1440, height: 990 });
    await button("Open staff portal").click();
    await see("Welcome back");
    await button("Read staff handbook").waitFor();
    await button("Set up school").click();
    await see("Principal email");
    await screenshot("setup");
    await button("Send Principal invitation").click();
    await see("Enter a school name of up to 180 characters.");
    await button("Back to sign in").click();
    await screenshot("login");
    await button("Sign in").click();
    await see("Enter your staff email address.");
    await login(fx.owner);
    await see("Net collections");
    await screenshot("overview");
    const download = page.waitForEvent("download");
    await button("Excel").click();
    const saved = await download;
    assert.match(saved.suggestedFilename(), /Financial-overview.xlsx/);
    assert.equal(await saved.failure(), null);
    await button("PDF").click();
    await page
      .frameLocator("iframe")
      .getByText("Financial overview", { exact: true })
      .waitFor();
    await button("Show values").click();
    await button("Show chart").click();
    await button("Prior year").click();
    await button("Week").click();
    await see("Cash surplus");
    await page.reload();
    await see("Net collections");
    await button("Students").click();
    await see("Student directory · 15");
    await screenshot("roster");
    await button("Next").click();
    await see("2 / 2");
    await button("Previous").click();
    await fill("Search student directory", "Mira Kapoor");
    await see("Student directory · 1");
    await page.getByText("Mira Kapoor", { exact: true }).click();
    await see("Enrollment history · 1");
    await see("Academic progress · 1");
    await screenshot("profile");
    await button("Change enrollment").click();
    await see("Enrollment outcome");
    await screenshot("promote");
    await button("Cancel").click();
    await button("Back to roster").click();
    await button("Results").click();
    await see("Top ten · 7");
    await screenshot("results");
    await button("Enter marks").click();
    await see("Enter or correct marks");
    await screenshot("marks");
    await button("Cancel").click();
    await button("Student fees").click();
    await see("Fee accounts · 15");
    await screenshot("fees");
    await page.getByText("Mira Kapoor", { exact: true }).first().click();
    await button("Add charge").waitFor();
    await screenshot("charges");
    await button("Add charge").click();
    await button("Save changes").waitFor();
    await screenshot("charge-form");
    await button("Cancel").click();
    await button("All accounts").click();
    await page.getByText("Partial", { exact: true }).first().click();
    await button("Record payment").click();
    await see("Post offline payment");
    await screenshot("receipt");
    await button("Cancel").click();
    await button("Operations").click();
    await see("Campus Power");
    await screenshot("operations");
    await button("New expense").click();
    await see("Record operating cost");
    await screenshot("expense-form");
    await button("Cancel").click();
    await button("Payroll").click();
    await see("Jules Shah");
    await screenshot("payroll");
    await button("Prepare payroll").click();
    await see("Payroll entry");
    await screenshot("pay-form");
    await button("Cancel").click();
    await button("Staff").click();
    await see("School staff · 3");
    await button("Activity").click();
    await see("Actor");
    await screenshot("activity");
    await button("Settings").click();
    await button("Edit school settings").waitFor();
    await screenshot("settings");
    await button("Edit school settings").click();
    await see("School settings");
    await screenshot("settings-edit");
    await button("Cancel").click();
    await button("Work plans").click();
    await button("Submit plan").waitFor();
    await screenshot("plans");
    await button("Sign out").click();
    await see("Welcome back");
    await page.setViewportSize({ width: 390, height: 844 });
    await screenshot("login-phone");
    await login(fx.one);
    await screenshot("teacher-phone");
    await button("Menu").click();
    assert.equal(await button("Staff").count(), 0);
    assert.equal(await button("Student fees").count(), 0);
    await button("Students").click();
    await see("Student directory · 13");
    await screenshot("roster-phone");
    await fill("Search student directory", "Sahil Kumar");
    await see("No matching records");
    await fill("Search student directory", "");
    await button("New admission").click();
    for (const [k, v] of Object.entries({
      "Admission number": "A900",
      "Roll number": "90",
      "Full name": "Aster Field",
      Phone: "1111111111",
      Guardian: "Chris Field",
      "Guardian phone": "1111111111",
    }))
      await fill(k, v);
    await button("Preview admission").click();
    await see("1 valid · 0 errors · 1 total");
    await button("Confirm valid rows").click();
    await button("Confirm").click();
    await see("Student directory · 14");
    await button("Import Excel").click();
    const chooser = page.waitForEvent("filechooser");
    await button("Choose workbook").click();
    const row = [
      "A901",
      "91",
      "Alex Field",
      "1111111111",
      "Chris Field",
      "1111111111",
    ];
    await (
      await chooser
    ).setFiles({
      name: "admissions.xlsx",
      mimeType:
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      buffer: Buffer.from(workbook([columns, row, row])),
    });
    await see("1 valid · 1 errors · 2 total");
    await button("Cancel").click();
    await see("Student directory · 14");
    assert.equal((await fx.one.snap()).students.length, 14);
    await fx.owner.ok("access", { member: fx.one.id, active: false });
    await button("Refresh").click();
    await see("No active school access");
    await button("Sign out").click();
    await see("Welcome back");
    assert.deepEqual(errors, []);
  } catch (e) {
    await screenshot("failure");
    console.error("Browser errors", errors);
    console.error(
      "Visible content",
      (await page.locator("body").innerText()).slice(0, 650),
    );
    throw e;
  }
});

test("Delegation from Principal to VP and section teacher", async (t) => {
  const origin = await start(t),
    fx = await schoolFixture(t, 55143);
  const { owner, vp, one, two, head, team } = fx;
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROME_BIN ||
      (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
  });
  t.after(() => browser.close());
  const context = await browser.newContext({
    viewport: { width: 1440, height: 990 },
  });
  await intercept(context, [owner, vp, one, two, head, team]);
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const button = (n) =>
    page.getByRole("button", { name: n, exact: true }).first();
  const click = (n) => button(n).click();
  const fill = (name, val) => page.getByLabel(name, { exact: true }).fill(val);
  const see = (n) => page.getByText(n, { exact: true }).first().waitFor();
  const shot = async (name) => {
    if (!captureDir) return;
    await mkdir(captureDir, { recursive: true });
    await page.waitForTimeout(320);
    await page.screenshot({ path: resolve(captureDir, name + ".png") });
  };
  const login = async (user) => {
    await page.goto(origin + "/login");
    await fill("Email address", user.email);
    await fill("Password", randomUUID());
    await click("Sign in");
    await see("Overview");
  };
  const logout = async () => {
    await click("Sign out");
    await see("Welcome back");
  };
  const choose = async (label, value) => {
    await click(label + " Select");
    await page.getByRole("button", { name: value, exact: true }).last().click();
  };
  const save = async () => {
    await click("Save changes");
    await button("Save changes").waitFor({ state: "hidden" });
  };
  const grant = async (who, role, n) => {
    await click("Grant role");
    await choose("Staff member", who.email);
    await choose("Role", role);
    await shot(n);
    await save();
  };
  const year = (await owner.snap()).today.slice(0, 4);
  const dates = async () => {
    await fill("Start date", year + "-01-01");
    await fill("End date", year + "-12-31");
  };
  const assign = async (who, section, n) => {
    await click("Assign teacher");
    await choose("Staff member", who.email);
    await choose("Section", "Grade 10 – " + section + " · " + year);
    await dates();
    await page.getByRole("checkbox").click();
    await shot(n);
    await save();
  };
  try {
    await login(owner);
    await shot("01");
    await click("Manage staff");
    await see("Invite staff");
    await shot("02");
    await click("New role");
    await see("Create role");
    await shot("permissions");
    await click("Cancel");
    await click("Invite staff");
    await fill("Staff email", vp.email);
    await shot("03");
    await click("Cancel");
    // Exercise acceptance through the real SQL without sending mail.
    await owner.ok("invite", { email: vp.email });
    await vp.ok("me");
    await click("Refresh");
    await see(vp.email);
    await grant(vp, "Vice Principal", "04");
    await logout();
    await login(vp);
    await see("Staff & academic coordination");
    await shot("05");
    assert.equal(await button("Settings").count(), 0);
    await click("Manage staff");
    await click("Invite staff");
    await fill("Staff email", one.email);
    await shot("06");
    await click("Cancel");
    for (const user of [one, two]) {
      await vp.ok("invite", { email: user.email });
      await user.ok("me");
    }
    await click("Refresh");
    await see(one.email);
    await grant(one, "Class Teacher", "07");
    await grant(two, "Class Teacher", "07b");
    await click("Open classes");
    await click("Session");
    await fill("Name", year);
    await dates();
    await shot("08");
    await save();
    await click("Class");
    await fill("Name", "Grade 10");
    await shot("09");
    await save();
    for (const name of ["A", "B"]) {
      await click("Section");
      await choose("Session", year);
      await choose("Class", "Grade 10");
      await fill("Name", name);
      await shot("10" + name);
      await save();
    }
    await assign(one, "A", "11");
    await assign(two, "B", "12");
    await see("Teacher assignments · 2");
    await page
      .getByText("Enabled", { exact: true })
      .last()
      .scrollIntoViewIfNeeded();
    await shot("13");
    await click("Overview");
    await see("Section coverage");
    await shot("13b");
    await logout();
    await login(one);
    await see("Assigned sections");
    await shot("14");
    await click("My access");
    await see("My sections");
    await shot("15");
    await click("View roster");
    await see("New admission");
    await shot("16");
    await click("New admission");
    for (const [k, v] of Object.entries({
      "Admission number": "A900",
      "Roll number": "01",
      "Full name": "Mira Kapoor",
      Phone: "0000000000",
      Guardian: "Asha Kapoor",
      "Guardian phone": "0000000000",
    }))
      await fill(k, v);
    await shot("17");
    await click("Preview admission");
    await see("1 valid · 0 errors · 1 total");
    await shot("18");
    await click("Confirm valid rows");
    await see("Confirm");
    await shot("19");
    await click("Confirm");
    await see("Mira Kapoor");
    await shot("20");
    await click("Import Excel");
    await see("Choose workbook");
    await shot("21");
    await click("Cancel");
    assert.equal((await two.snap()).students.length, 0);
    assert.equal((await owner.snap()).students.length, 1);
    assert.equal(await button("Staff").count(), 0);
    assert.ok(
      (
        await one.call("grant", {
          member: two.id,
          role_id: (await owner.snap()).roles.find(
            (r) => r.name === "Vice Principal",
          ).id,
        })
      ).error,
    );
    await page.goto(origin + "/principal/settings");
    await see("Overview");
    await shot("denied");
    assert.equal(await button("Edit school settings").count(), 0);
    await logout();
    await login(owner);
    await click("Students");
    await see("Mira Kapoor");
    await shot("22");
    await logout();
    for (const user of [head, team]) {
      await vp.ok("invite", { email: user.email });
      await user.ok("me");
    }
    await login(vp);
    await click("Staff");
    await grant(head, "Finance Head", "23");
    await logout();
    await login(head);
    await click("Teams");
    await click("New department");
    await fill("Name", "Grade 10 A fees");
    await choose("Branch", "Fees");
    await choose("Section for fee teams (optional)", "Grade 10 – A · " + year);
    await shot("24");
    await save();
    await click("Add member");
    await choose("Staff member", team.email);
    await choose("Team", "Grade 10 A fees");
    await shot("25");
    await save();
    await logout();
    await login(team);
    await click("Student fees");
    await see("Mira Kapoor");
    assert.equal(await button("Payroll").count(), 0);
    assert.equal(await button("Teams").count(), 0);
    await shot("26");
    await logout();
    await page.route("**/auth/v1/user", (route) =>
      route.fulfill({
        json: { id: owner.id, email: owner.email, factors: [] },
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-headers": "*",
        },
      }),
    );
    await page.route("**/rest/v1/rpc/office_request", (route) =>
      route.fulfill({
        json: { error: "MFA_REQUIRED" },
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-headers": "*",
        },
      }),
    );
    await fill("Email address", owner.email);
    await fill("Password", randomUUID());
    await click("Sign in");
    await see("Two-step verification");
    await button("Set up authenticator").waitFor();
    await shot("mfa");
    assert.equal(await button("Settings").count(), 0);
  } catch (e) {
    console.error((await page.locator("body").innerText()).slice(-750));
    await shot("error");
    throw e;
  }
});
