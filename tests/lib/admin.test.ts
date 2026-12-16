import { beforeEach, describe, expect, it, vi } from "vitest";

const getUser = vi.fn();
vi.mock("@/lib/supabase/server", () => ({ createServerClient: async () => ({ auth: { getUser } }) }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT:${to}`);
  },
}));

import { isAllowedAdmin, requireAdmin } from "@/lib/admin";

describe("isAllowedAdmin", () => {
  it("matches case-insensitively against a comma-separated list", () => {
    expect(isAllowedAdmin("A@X.com", "a@x.com")).toBe(true);
    expect(isAllowedAdmin("b@x.com", " a@x.com , B@X.COM ")).toBe(true);
  });
  it("rejects missing, empty and unlisted emails", () => {
    expect(isAllowedAdmin(null, "a@x.com")).toBe(false);
    expect(isAllowedAdmin(undefined, "a@x.com")).toBe(false);
    expect(isAllowedAdmin("", "a@x.com")).toBe(false);
    expect(isAllowedAdmin("c@x.com", "a@x.com")).toBe(false);
  });
  it("fails closed when the allow-list is missing or blank", () => {
    expect(isAllowedAdmin("a@x.com", undefined)).toBe(false);
    expect(isAllowedAdmin("a@x.com", "")).toBe(false);
    expect(isAllowedAdmin("", " , ")).toBe(false);
  });
  it("does not match on substrings", () => {
    expect(isAllowedAdmin("a@x.com", "aa@x.com")).toBe(false);
  });
});

describe("requireAdmin", () => {
  beforeEach(() => {
    getUser.mockReset();
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://x.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "k");
    vi.stubEnv("ADMIN_EMAILS", "owner@example.com");
  });
  it("returns the admin when signed in and listed", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "u1", email: "Owner@example.com", email_confirmed_at: "2026-01-01" } }, error: null });
    await expect(requireAdmin()).resolves.toEqual({ id: "u1", email: "Owner@example.com" });
  });
  it("redirects to login when there is no session", async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: { message: "no" } });
    await expect(requireAdmin()).rejects.toThrow("REDIRECT:/admin/login");
  });
  it("redirects a signed-in user who is not on the list", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "u2", email: "other@example.com", email_confirmed_at: "x" } }, error: null });
    await expect(requireAdmin()).rejects.toThrow("REDIRECT:/admin/login");
  });
  it("redirects an unconfirmed email even if listed", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "u1", email: "owner@example.com", email_confirmed_at: null } }, error: null });
    await expect(requireAdmin()).rejects.toThrow("REDIRECT:/admin/login");
  });
  it("redirects when Supabase is not configured (sample mode)", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    await expect(requireAdmin()).rejects.toThrow("REDIRECT:/admin/login");
    expect(getUser).not.toHaveBeenCalled();
  });
});
