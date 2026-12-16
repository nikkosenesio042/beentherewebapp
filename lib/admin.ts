import "server-only";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerClient } from "@/lib/supabase/server";

/** True when `email` is on the comma-separated allow-list. Case-insensitive; an empty or missing list allows nobody. */
export function isAllowedAdmin(email: string | null | undefined, allowList: string | undefined = process.env.ADMIN_EMAILS): boolean {
  if (!email || !allowList) return false;
  const wanted = email.trim().toLowerCase();
  if (!wanted) return false;
  return allowList
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .includes(wanted);
}

/**
 * Server-side gate for every admin page, Server Action and route handler.
 * Verifies the session with Supabase (getUser, not the cookie alone) and the allow-list; otherwise redirects to the login page.
 */
export async function requireAdmin(): Promise<{ id: string; email: string }> {
  if (!isSupabaseConfigured()) redirect("/admin/login");
  const supabase = await createServerClient();
  const { data, error } = await supabase.auth.getUser();
  const user = data?.user;
  if (error || !user || !user.email_confirmed_at || !isAllowedAdmin(user.email)) redirect("/admin/login");
  return { id: user.id, email: user.email! };
}
