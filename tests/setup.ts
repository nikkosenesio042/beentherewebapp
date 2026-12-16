import "@testing-library/jest-dom/vitest";
import { beforeEach, vi } from "vitest";

// Next-only modules that throw outside the Next runtime.
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn(), revalidateTag: vi.fn(), revalidatePath: vi.fn(), updateTag: vi.fn() }));

// Tests must not depend on whichever service keys happen to be set on the machine running them.
beforeEach(() => {
  for (const name of ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "NEXT_PUBLIC_TURNSTILE_SITE_KEY", "TURNSTILE_SECRET_KEY"]) {
    vi.stubEnv(name, "");
  }
});
