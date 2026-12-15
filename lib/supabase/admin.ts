import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Service-role client: bypasses row-level security. SERVER ONLY — never import this from a component
 * or expose the key. Use it only after the caller has been checked (bot check + rate limit for visitors,
 * `requireAdmin()` for the owners).
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url) throw new Error("Supabase is not configured: set NEXT_PUBLIC_SUPABASE_URL.");
  if (!key) throw new Error("Supabase is not configured: set SUPABASE_SERVICE_ROLE_KEY.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
