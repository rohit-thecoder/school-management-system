import { createClient } from "npm:@supabase/supabase-js@2.121.0";
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};
Deno.serve(async (req) => {
  const deny = () =>
    Response.json(
      { error: "Private file unavailable" },
      { status: 403, headers },
    );
  if (req.method === "OPTIONS") return new Response(null, { headers });
  const authorization = req.headers.get("Authorization");
  if (req.method !== "POST" || !authorization?.startsWith("Bearer "))
    return deny();
  const url = Deno.env.get("SUPABASE_URL")!;
  const caller = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false },
  });
  const {
    data: { user },
    error,
  } = await caller.auth.getUser(authorization.slice(7));
  if (error || !user) return deny();
  const body = await req.json().catch(() => null);
  if (!body?.school || !body.id) return deny();
  const cancel = body.cancel === true;
  const result = await caller.rpc("office_request", {
    s: body.school,
    op: cancel ? "cancelUpload" : "documentLink",
    p: { id: body.id },
  });
  if (result.error || !result.data?.path || !result.data?.bucket) return deny();
  // The path and bucket must come exclusively from the scope-checked query.
  const { bucket, path } = result.data;
  const storage = createClient(
    url,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  ).storage.from(bucket);
  if (cancel) {
    const { error } = await storage.remove([path]);
    if (error) return deny();
    return Response.json({ removed: true }, { headers });
  }
  const { data, error: missing } = await storage.createSignedUrl(path, 60);
  if (missing) return deny();
  return Response.json({ url: data.signedUrl }, { headers });
});
