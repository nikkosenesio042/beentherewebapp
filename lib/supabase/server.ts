import { cookies } from "next/headers";
import { createServerClient as create } from "@supabase/ssr";

/** Cookie-aware Supabase client for server components, actions and route handlers (anon key: acts as the signed-in user, if any). */
export async function createServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url) throw new Error("Supabase is not configured: set NEXT_PUBLIC_SUPABASE_URL.");
  if (!key) throw new Error("Supabase is not configured: set NEXT_PUBLIC_SUPABASE_ANON_KEY.");
  const store = await cookies();
  return create(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Called from a Server Component, where cookies are read-only. The proxy refreshes the session instead.
        }
      },
    },
  });
}
