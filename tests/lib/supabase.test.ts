// @vitest-environment node
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const ssr = vi.hoisted(() => ({ createBrowserClient: vi.fn(() => "browser-client"), createServerClient: vi.fn(() => "server-client") }));
const js = vi.hoisted(() => ({ createClient: vi.fn(() => "admin-client") }));
const store = vi.hoisted(() => ({ getAll: vi.fn(() => [{ name: "sb", value: "1" }]), set: vi.fn() }));
vi.mock("@supabase/ssr", () => ssr);
vi.mock("@supabase/supabase-js", () => js);
vi.mock("next/headers", () => ({ cookies: async () => store }));
vi.mock("server-only", () => ({}));

import { createBrowserClient } from "@/lib/supabase/browser";
import { createServerClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const ENV = {
  NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
  SUPABASE_SERVICE_ROLE_KEY: "service-key",
};
beforeEach(() => {
  vi.clearAllMocks();
  for (const [k, v] of Object.entries(ENV)) vi.stubEnv(k, v);
});
afterEach(() => vi.unstubAllEnvs());

describe("createBrowserClient", () => {
  it("uses the public URL and anon key", () => {
    expect(createBrowserClient()).toBe("browser-client");
    expect(ssr.createBrowserClient).toHaveBeenCalledWith(ENV.NEXT_PUBLIC_SUPABASE_URL, ENV.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  });
  it("explains what is missing without printing any values", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    expect(() => createBrowserClient()).toThrow(/NEXT_PUBLIC_SUPABASE_ANON_KEY/);
    expect(() => createBrowserClient()).not.toThrow(/anon-key|example\.supabase/);
  });
});

describe("createServerClient", () => {
  it("uses the anon key and reads and writes the request cookies", async () => {
    await createServerClient();
    const [url, key, opts] = ssr.createServerClient.mock.calls[0] as unknown as [string, string, { cookies: { getAll: () => unknown; setAll: (c: unknown[]) => void } }];
    expect([url, key]).toEqual([ENV.NEXT_PUBLIC_SUPABASE_URL, ENV.NEXT_PUBLIC_SUPABASE_ANON_KEY]);
    expect(opts.cookies.getAll()).toEqual([{ name: "sb", value: "1" }]);
    opts.cookies.setAll([{ name: "sb", value: "2", options: { path: "/" } }]);
    expect(store.set).toHaveBeenCalledWith("sb", "2", { path: "/" });
  });
  it("does not crash when cookies cannot be written (Server Components)", async () => {
    store.set.mockImplementation(() => { throw new Error("read-only"); });
    await createServerClient();
    const opts = (ssr.createServerClient.mock.calls[0] as unknown as [string, string, { cookies: { setAll: (c: unknown[]) => void } }])[2];
    expect(() => opts.cookies.setAll([{ name: "a", value: "b", options: {} }])).not.toThrow();
  });
});

describe("createAdminClient", () => {
  it("uses the service-role key and keeps no session", () => {
    expect(createAdminClient()).toBe("admin-client");
    expect(js.createClient).toHaveBeenCalledWith(ENV.NEXT_PUBLIC_SUPABASE_URL, ENV.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  });
  it("names the missing variable without printing any values", () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    expect(() => createAdminClient()).toThrow(/SUPABASE_SERVICE_ROLE_KEY/);
    expect(() => createAdminClient()).not.toThrow(/service-key/);
  });
});

describe("the service-role key never reaches the browser", () => {
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((f) => {
      const p = join(dir, f);
      return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(p) ? [p] : [];
    });
  it("no client component or UI file imports the admin client or reads the service key", () => {
    const offenders = [...walk("components"), ...walk("app")].filter((f) => {
      const src = readFileSync(f, "utf8");
      const isClient = /^\s*["']use client["']/.test(src) || f.startsWith("components");
      return isClient && (/supabase\/admin/.test(src) || /SUPABASE_SERVICE_ROLE_KEY/.test(src));
    });
    expect(offenders).toEqual([]);
  });
  it("the admin client file is marked server-only", () => {
    expect(readFileSync("lib/supabase/admin.ts", "utf8")).toMatch(/import\s+["']server-only["']/);
  });
});
