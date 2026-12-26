import { createClient } from "npm:@supabase/supabase-js@2.121.0";
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};
const respond = (status: number, message: string) =>
  Response.json({ message }, { status, headers });
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST") return respond(405, "POST required");
  const body = await req.json().catch(() => null);
  const email = String(body?.email ?? "")
    .trim()
    .toLowerCase();
  const school = String(body?.school ?? "").trim();
  const code = String(body?.code ?? "").trim();
  if (
    !/^[0-9a-f-]{36}$/.test(code) ||
    !school ||
    school.length > 180 ||
    email.length > 254 ||
    !/^\S+@\S+\.\S+$/.test(email)
  )
    return respond(
      400,
      "Check your school name, Principal email and setup code.",
    );
  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  // This is a pre-login endpoint. The single-use code authorizes only one specific invitation.
  const { data, error } = await admin.rpc("reserve_first_school", {
    setup_code: code,
    school_label: school,
    principal_address: email,
  });
  if (error || !["invite", "sign_in"].includes(data))
    return respond(
      403,
      "Code invalid, used or expired, or the school already exists.",
    );
  if (data === "sign_in")
    return respond(
      200,
      "The verified Principal can sign in now to activate the school.",
    );
  const { error: delivery } = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo: Deno.env.get("SCHOOL_APP_URL"),
  });
  if (delivery)
    return respond(
      502,
      "Delivery was not confirmed. Check Auth users and email settings. The administrator can resend the invitation from Supabase for this same address within seven days.",
    );
  return respond(
    200,
    "Invitation sent. The Principal must open the link, set a password and sign in to activate the school.",
  );
});
