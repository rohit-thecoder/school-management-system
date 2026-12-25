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
  const server = createServer(async (req, res) => {
    try {
      const file = resolve(
        output,
        "." +
          new URL(req.url, "http://localhost").pathname.replace(
            /^\/$/,
            "/index.html",
          ),
      );
      if (!file.startsWith(output + sep)) throw Error("path");
      const bytes = await readFile(file);
      res.writeHead(200, {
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
async function prepareSchool(fx) {
  const { owner, one, two } = fx;
  const today = (await owner.snap()).today,
    year = today.slice(0, 4);
  const ids = async (op, p) => (await owner.ok(op, p)).id;
  const session_id = await ids("session", {
    name: "Academic year " + year,
    starts: year + "-01-01",
    ends: year + "-12-31",
  });
  const class_id = await ids("class", { name: "Grade 10" });
  const team = await ids("department", {
    branch: "Operations",
    name: "Campus services",
  });
  const payroll = await ids("department", {
    branch: "Payroll",
    name: "Staff costs",
  });
  const employee_id = await ids("employee", {
    department_id: payroll,
    name: "Jules Shah",
    job: "Teacher",
  });
  const expense = await ids("operation", {
    token: randomUUID(),
    department_id: team,
    amount: 852500,
    day: today,
    name: "Electricity",
    vendor: "Campus Power",
  });
  await owner.ok("disburse", { id: expense, day: today });
  const salary = await ids("payroll", {
    token: randomUUID(),
    department_id: payroll,
    employee_id,
    amount: 2650000,
    period: today.slice(0, 7),
    day: today,
  });
  await owner.ok("disburse", { id: salary, day: today });
  const exam = await ids("exam", {
    name: "Term examination",
    session_id,
    eligible: true,
    day: today,
  });
  const subject_id = await ids("subject", {
    name: "English",
    exam_id: exam,
    possible: 100,
  });
  await owner.ok("settings", {
    timezone: "Asia/Kolkata",
    cross_grade: true,
    include_ties: true,
  });
  let first;
  for (const [section, teacher] of [
    ["A", one],
    ["B", two],
  ]) {
    await owner.ok("invite", { email: teacher.email });
    await teacher.ok("me");
    const section_id = await ids("section", {
      name: section,
      session_id,
      class_id,
    });
    first ??= section_id;
    await owner.ok("assign", {
      member: teacher.id,
      section_id,
      entry: true,
      starts: year + "-01-01",
      ends: year + "-12-31",
    });
    await owner.ok("structure", {
      section_id,
      amount: 1000000,
      name: "Tuition",
      due: today,
    });
    const names =
      section === "A"
        ? [
            "Mira Kapoor",
            "Aditya Rao",
            "Amal Singh",
            "Asha Thomas",
            "Priya Patel",
            "Disha Shah",
            "Mary Bell",
            "Pia West",
            "Nina Green",
            "Ari Das",
            "Theo John",
            "Will Chang",
            "Ivy Lake",
          ]
        : ["Sahil Kumar", "Noor Kaur"];
    const rows = names.map((name, i) => ({
      admission: section + (100 + i),
      name,
      roll: String(i + 1),
      phone: "0000000000",
      guardian: "Synthetic Guardian",
      guardian_phone: "0000000000",
    }));
    await teacher.ok("register", { section_id, rows, token: randomUUID() });
    await teacher.ok("marks", {
      section_id,
      subject_id,
      rows: rows
        .slice(0, 5)
        .map((r, i) => ({ admission: r.admission, earned: 97 - i * 3 })),
    });
  }
  const all = await owner.snap();
  for (const [i, acc] of all.accounts.slice(0, 9).entries()) {
    await owner.ok("payment", {
      student_id: acc.student_id,
      amount: i % 3 ? 1000000 : 600000,
      receipt: "SO-" + (100 + i),
      day: today,
      method: i % 2 ? "Cash" : "Bank transfer",
    });
  }
  return first;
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
    await see("Welcome back");
    await screenshot("login");
    await button("Sign in").click();
    await see("Enter your school email address.");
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
    await button("Back to roster").click();
    await button("Results").click();
    await see("Top ten · 7");
    await button("Student fees").click();
    await see("Fee accounts · 15");
    await button("Operations").click();
    await see("Campus Power");
    await button("Payroll").click();
    await see("Jules Shah");
    await button("Staff").click();
    await see("School staff · 3");
    await button("Activity").click();
    await see("Actor");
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
