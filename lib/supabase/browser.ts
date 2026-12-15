import { createBrowserClient as create } from "@supabase/ssr";

/** Supabase client for the visitor's browser: public URL + anon key only (can read published data, nothing else). */
export function createBrowserClient() {
  // Literal process.env.NEXT_PUBLIC_* accesses are required: Next inlines them at build time.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url) throw new Error("Supabase is not configured: set NEXT_PUBLIC_SUPABASE_URL.");
  if (!key) throw new Error("Supabase is not configured: set NEXT_PUBLIC_SUPABASE_ANON_KEY.");
  return create(url, key);
}
