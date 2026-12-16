import { describe, expect, it } from "vitest";
import { assertSafeSeedTarget, buildDemoCafes, demoPhotoSvg } from "@/lib/seedDemo";

describe("buildDemoCafes", () => {
  const cafes = buildDemoCafes();
  it("makes three clearly fake cafes", () => {
    expect(cafes).toHaveLength(3);
    for (const c of cafes) {
      expect(c.name.startsWith("[DEMO]")).toBe(true);
      expect(c.slug.startsWith("demo-")).toBe(true);
      expect(c.photoCount).toBeGreaterThanOrEqual(1);
      expect(c.photoCount).toBeLessThanOrEqual(10);
    }
    expect(new Set(cafes.map((c) => c.slug)).size).toBe(3);
  });
  it("has coordinates inside the Philippines", () => {
    for (const c of cafes) {
      expect(c.lat).toBeGreaterThan(4);
      expect(c.lat).toBeLessThan(22);
      expect(c.lng).toBeGreaterThan(116);
      expect(c.lng).toBeLessThan(127);
    }
  });
  it("renders a portrait placeholder photo marked DEMO", () => {
    const svg = demoPhotoSvg("[DEMO] Cafe", 0);
    expect(svg).toContain('width="900"');
    expect(svg).toContain('height="1600"');
    expect(svg).toContain("DEMO");
  });
});

describe("assertSafeSeedTarget", () => {
  it.each(["http://localhost:54321", "http://127.0.0.1:54321"])("allows %s", (u) => {
    expect(() => assertSafeSeedTarget(u, {})).not.toThrow();
  });
  it("refuses the real Supabase project", () => {
    expect(() => assertSafeSeedTarget("https://lfhjssiknqkaryoyecou.supabase.co", {})).toThrow(/refus/i);
  });
  it("refuses look-alike hosts and missing/invalid urls", () => {
    expect(() => assertSafeSeedTarget("http://localhost.evil.com", {})).toThrow();
    expect(() => assertSafeSeedTarget("", {})).toThrow();
    expect(() => assertSafeSeedTarget("not a url", {})).toThrow();
  });
  it("never allows a non-local target on Vercel production, even with the override", () => {
    expect(() => assertSafeSeedTarget("https://x.supabase.co", { ALLOW_REMOTE_SEED: "yes", VERCEL_ENV: "production" })).toThrow();
  });
  it("allows a remote throwaway project only with an explicit override", () => {
    expect(() => assertSafeSeedTarget("https://x.supabase.co", { ALLOW_REMOTE_SEED: "yes" })).not.toThrow();
  });
});
