import { createClient } from "npm:@supabase/supabase-js@2.121.0";
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const respond = (status: number, message: string) =>
  Response.json({ message }, { headers, status });
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST") return respond(405, "POST required");
  const url = Deno.env.get("SUPABASE_URL")!;
  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer "))
    return respond(401, "Sign in again");
  const caller = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false },
  });
  const {
    data: { user },
    error,
  } = await caller.auth.getUser(authorization.slice(7));
  if (error || !user) return respond(401, "Sign in again");
  const body = await req.json().catch(() => null);
  const email = String(body?.email ?? "")
    .trim()
    .toLowerCase();
  if (!body?.school || email.length > 254 || email === user.email)
    return respond(400, "Check invitation details");
  const { data, error: denied } = await caller.rpc("office_request", {
    s: body.school,
    op: "invite",
    p: { email },
  });
  if (denied || !data?.id) return respond(403, "Invitation denied");
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  // Only a server-configured redirect may receive an invitation token.
  const { error: delivery } = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo: Deno.env.get("SCHOOL_APP_URL"),
  });
  if (delivery) {
    if (["email_exists", "user_already_exists"].includes(delivery.code ?? ""))
      return respond(200, "Existing account invited. Sign in to accept.");
    await caller.rpc("office_request", {
      s: body.school,
      op: "cancelInvite",
      p: { id: data.id },
    });
    return respond(502, "Email delivery failed. Check Auth mail settings.");
  }
  return respond(200, "Invitation sent");
});
