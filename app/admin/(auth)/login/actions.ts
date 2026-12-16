"use server";

import { redirect } from "next/navigation";
import { isAllowedAdmin } from "@/lib/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerClient } from "@/lib/supabase/server";

export type LoginState = { error?: string } | undefined;

const WRONG = "Incorrect email or password.";

export async function signIn(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: WRONG };
  if (!isSupabaseConfigured()) return { error: "Sign-in is not set up yet." };

  const supabase = await createServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  // Same message for a bad password and for a valid account that is not an admin: nothing to enumerate.
  if (error || !data.user || !isAllowedAdmin(data.user.email)) {
    if (data?.user) await supabase.auth.signOut();
    return { error: WRONG };
  }
  redirect("/admin/cafes");
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createServerClient();
    await supabase.auth.signOut();
  }
  redirect("/admin/login");
}
