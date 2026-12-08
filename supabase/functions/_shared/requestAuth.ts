import { createClient } from "npm:@supabase/supabase-js@2";

const URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;

function bearer(req: Request): string {
  return (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
}

/** Returns the signed-in user's id, or null when the request carries no valid user token. */
export async function getUserId(req: Request): Promise<string | null> {
  const token = bearer(req);
  if (!token || token === ANON) return null;
  const client = createClient(URL, ANON, { global: { headers: { Authorization: `Bearer ${token}` } } });
  const { data, error } = await client.auth.getClaims(token);
  const sub = data?.claims?.sub;
  if (error || !sub || data?.claims?.role !== "authenticated") return null;
  return sub as string;
}

export function isServiceCall(req: Request): boolean {
  const token = bearer(req);
  return !!token && token === SERVICE;
}

/** Scheduled jobs: cron token header, service-role caller, or a signed-in admin. */
export async function isInternalJob(req: Request): Promise<boolean> {
  if (isServiceCall(req)) return true;
  const admin = createClient(URL, SERVICE);
  const jobToken = req.headers.get("x-job-token");
  if (jobToken) {
    const { data } = await admin.from("internal_job_tokens").select("token").eq("name", "cron").maybeSingle();
    if (data?.token && data.token === jobToken) return true;
  }
  const uid = await getUserId(req);
  if (!uid) return false;
  const { data: role } = await admin.from("user_roles").select("id").eq("user_id", uid).eq("role", "admin").maybeSingle();
  return !!role;
}
