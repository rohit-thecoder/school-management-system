import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, readdir, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import EmbeddedPostgres from "embedded-postgres";

// No external connection is accepted. Every test owns a fresh temporary instance.
export async function schoolFixture(t, port = 55132) {
  const db = new EmbeddedPostgres({
    databaseDir: await mkdtemp(tmpdir() + "/office-"),
    port,
    user: "postgres",
    password: randomUUID(),
    persistent: false,
    autoRehydrateSymlinks: true,
    onLog: () => {},
    onError: () => {},
  });
  await db.initialise();
  await db.start();
  const clients = [];
  t.after(async () => {
    await Promise.all(clients.map((c) => c.end()));
    await db.stop();
  });
  async function client(database = "postgres") {
    const c = db.getPgClient(database);
    await c.connect();
    clients.push(c);
    return c;
  }
  const admin = await client();
  await db.createDatabase("school");
  const root = await client("school");
  await root.query(`create role anon;create role authenticated;create schema auth; create schema storage;
 create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,banned_until timestamptz,invited_at timestamptz);
 create table auth.sessions(id uuid,user_id uuid,not_after timestamptz);
 create function auth.jwt() returns jsonb language sql as $$select current_setting('request.jwt.claims',true)::jsonb$$;
 create function auth.uid() returns uuid language sql as $$select (auth.jwt()->>'sub')::uuid$$;
 grant usage on schema auth,storage to authenticated;
 create table storage.buckets(id text,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(bucket_id text,name text);alter table storage.objects enable row level security;
 grant select,insert on storage.objects to authenticated;`);
  for (const file of (await readdir("supabase/migrations")).sort()) {
    const content = await readFile("supabase/migrations/" + file, "utf8");
    try {
      await root.query(content);
    } catch (err) {
      console.error(
        content.slice(Number(err.position) - 90, Number(err.position) + 100),
      );
      throw err;
    }
  }
  async function identity(name) {
    const id = randomUUID(),
      email = name + "@example.invalid",
      sid = randomUUID();
    await root.query("insert into auth.users values($1,$2,now(),null,now())", [
      id,
      email,
    ]);
    await root.query("insert into auth.sessions values($1,$2,null)", [sid, id]);
    const c = await client("school");
    await c.query("set role authenticated");
    await c.query("select set_config('request.jwt.claims',$1,false)", [
      JSON.stringify({ sub: id, session_id: sid }),
    ]);
    const call = async (op, p = {}, school = s) =>
      (
        await c.query("select public.office_request($1,$2,$3) as r", [
          school,
          op,
          p,
        ])
      ).rows[0].r;
    const ok = async (...args) => {
      let r = await call(...args);
      assert.ok(!r.error, args[0] + " " + r.error);
      return r;
    };
    return { id, email, c, call, ok, sid, snap: () => ok("snapshot") };
  }
  const [owner, vp, one, two, head, team, other] = await Array.fromAsync(
    ["owner", "vp", "one", "two", "head", "team", "other"],
    identity,
  );
  const bootstrap = async (o) =>
    (
      await root.query(
        "select office.bootstrap($1,$2,'Willow Academy') as id",
        [o.id, o.email],
      )
    ).rows[0].id;
  const s = await bootstrap(owner),
    foreign = await bootstrap(other);
  return {
    clients,
    admin,
    root,
    client,
    identity,
    owner,
    vp,
    one,
    two,
    head,
    team,
    other,
    s,
    foreign,
  };
}
