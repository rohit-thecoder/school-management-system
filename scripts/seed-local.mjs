// This deliberately accepts no remote target. Set SCHOOL_TEST_PASSWORD privately.
import pg from "pg";
import { readFile } from "node:fs/promises";

if ((process.env.SCHOOL_TEST_PASSWORD?.length ?? 0) < 12)
  throw Error("Set SCHOOL_TEST_PASSWORD to at least 12 characters.");
const client = new pg.Client({
  host: "127.0.0.1",
  port: 54322,
  database: "postgres",
  user: "postgres",
  password: process.env.PGPASSWORD,
  ssl: false,
});
await client.connect();
try {
  await client.query("begin");
  await client.query("select set_config('school.seed_password',$1,true)", [
    process.env.SCHOOL_TEST_PASSWORD,
  ]);
  await client.query(await readFile("supabase/seed.sql", "utf8"));
  await client.query("commit");
  console.log(
    "Local school initialized. Sign in with the configured test password.",
  );
} finally {
  await client.end();
}
