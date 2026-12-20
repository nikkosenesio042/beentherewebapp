import { afterEach, describe, expect, it, vi } from "vitest";
import { filtersEnabled } from "@/lib/featureFlags";

afterEach(() => vi.unstubAllEnvs());
const live = () => { vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://x.supabase.co"); vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "k"); };

describe("filtersEnabled", () => {
  it("is off on the real site until NEXT_PUBLIC_FILTERS_ENABLED is exactly 'true'", () => {
    live();
    expect(filtersEnabled()).toBe(false);
    vi.stubEnv("NEXT_PUBLIC_FILTERS_ENABLED", "false");
    expect(filtersEnabled()).toBe(false);
    vi.stubEnv("NEXT_PUBLIC_FILTERS_ENABLED", "yes");
    expect(filtersEnabled()).toBe(false);
    vi.stubEnv("NEXT_PUBLIC_FILTERS_ENABLED", "true");
    expect(filtersEnabled()).toBe(true);
  });
  it("is on in sample mode (staging previews, local) so the feature can be checked", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    expect(filtersEnabled()).toBe(true);
  });
});
