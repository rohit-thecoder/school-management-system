import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, readdir, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import EmbeddedPostgres from "embedded-postgres";

// No external connection is accepted. Every test owns a fresh temporary instance.
export async function schoolFixture(t, port = 55132, empty = false) {
  const db = new EmbeddedPostgres({
    databaseDir: await mkdtemp(tmpdir() + "/office-"),
    port,
    user: "postgres",
    password: randomUUID(),
    persistent: false,
    postgresFlags: ["-c", "unix_socket_directories="],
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
  await root.query(await readFile("tests/support/standins.sql", "utf8"));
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
  const s = empty ? randomUUID() : await bootstrap(owner),
    foreign = empty ? randomUUID() : await bootstrap(other);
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
