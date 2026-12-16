"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { signIn } from "./actions";

const field =
  "h-12 w-full rounded-full bg-neutral-50 px-4 text-body text-neutral-800 placeholder:text-neutral-500 outline-none focus-visible:ring-2 focus-visible:ring-orange-500";

export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, undefined);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input name="email" type="email" autoComplete="username" required aria-label="Email" placeholder="Email" className={field} />
      <input name="password" type="password" autoComplete="current-password" required aria-label="Password" placeholder="Password" className={field} />
      {state?.error ? (
        <p role="alert" className="text-body-small text-[#B3261E]">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" variant="primary" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
