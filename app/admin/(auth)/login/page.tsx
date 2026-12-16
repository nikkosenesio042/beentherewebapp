import { isSupabaseConfigured } from "@/lib/supabase/config";
import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-6 px-4">
      <h1 className="text-h1 text-green-500">Admin sign in</h1>
      {isSupabaseConfigured() ? (
        <LoginForm />
      ) : (
        <p className="text-body text-neutral-800">Sign-in is not set up yet. Add the Supabase settings to enable the admin area.</p>
      )}
    </main>
  );
}
