// Assemble a disposable test build outside dist. The normal Expo app never
// imports the role picker, local database or synthetic identities.
import { cp, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

const cwd = resolve(".practice/project");
const out = resolve(".practice/site/practice");
await mkdir(cwd, { recursive: true });
for (const file of ["package.json", "app/_layout.tsx", "src"]) {
  await cp(file, resolve(cwd, file), {
    recursive: true,
    filter: (path) => !path.endsWith("api.ts"),
  });
}
const { expo } = JSON.parse(await readFile("app.json", "utf8"));
expo.experiments = { baseUrl: "/practice" };
expo.name = "School Office · Practice";
await writeFile(resolve(cwd, "app.json"), JSON.stringify({ expo }));
await cp("tests/practice/Home.jsx", resolve(cwd, "app/index.jsx"));
await cp("tests/practice/client.mjs", resolve(cwd, "src/api.js"));
await cp("tests/support/prepare.mjs", resolve(cwd, "src/prepare.js"));
await cp("tests/practice/metro.cjs", resolve(cwd, "metro.config.js"));
execFileSync(
  process.execPath,
  [
    resolve("node_modules/expo/bin/cli"),
    "export",
    "--platform",
    "web",
    "--max-workers",
    "2",
    "--output-dir",
    out,
  ],
  {
    cwd,
    stdio: "inherit",
    env: { ...process.env, EXPO_NO_DOTENV: "1", EXPO_NO_CLIENT_ENV_VARS: "1" },
  },
);
const lib = "node_modules/@electric-sql/pglite";
await mkdir(resolve(out, "pg"), { recursive: true });
for (const file of await readdir(lib + "/dist")) {
  if (/\.(js|wasm|data)$/.test(file))
    await cp(lib + "/dist/" + file, resolve(out, "pg", file));
}
await cp(lib + "/LICENSE", resolve(out, "pg/LICENSE"));
const migrations = (await readdir("supabase/migrations"))
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .map((f) => "supabase/migrations/" + f);
const schema = await Promise.all(
  ["tests/support/standins.sql", ...migrations].map((path) =>
    readFile(path, "utf8"),
  ),
);
await writeFile(resolve(out, "schema.json"), JSON.stringify(schema));
const html = resolve(out, "index.html");
await writeFile(
  html,
  (await readFile(html, "utf8")).replace(
    "<head>",
    `<head>
<link rel="icon" href="data:,">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="connect-src 'self' blob: data:">
<script>window.loadPracticeDB = () => import('/practice/pg/index.js')</script>`,
  ),
);
