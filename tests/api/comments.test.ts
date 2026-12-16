// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const CAFE = "11111111-1111-4111-8111-111111111111";
const state = vi.hoisted(() => ({
  recentCount: 0,
  cafeExists: true,
  insertError: null as null | { message: string },
  inserted: [] as Record<string, unknown>[],
  turnstile: true,
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: (table: string) => {
      if (table === "cafes") {
        return { select: () => ({ eq: () => ({ eq: () => ({ maybeSingle: async () => ({ data: state.cafeExists ? { id: CAFE } : null, error: null }) }) }) }) };
      }
      return {
        select: () => ({ eq: () => ({ gte: () => ({ limit: async () => ({ count: state.recentCount, error: null }) }) }) }),
        insert: async (row: Record<string, unknown>) => {
          if (!state.insertError) state.inserted.push(row);
          return { error: state.insertError };
        },
      };
    },
  }),
}));
vi.mock("@/lib/security", async (orig) => ({ ...(await orig<typeof import("@/lib/security")>()), verifyTurnstile: async () => state.turnstile }));

import { POST } from "@/app/api/comments/route";

const post = (body: unknown, headers: Record<string, string> = { "x-forwarded-for": "203.0.113.7, 10.0.0.1" }) =>
  POST(new Request("http://localhost/api/comments", { method: "POST", headers: { "content-type": "application/json", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) }));
const valid = { cafeId: CAFE, nickname: "Zoë", body: "Great place!", turnstileToken: "tok" };

beforeEach(() => {
  Object.assign(state, { recentCount: 0, cafeExists: true, insertError: null, inserted: [], turnstile: true });
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://proj.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "pk");
  vi.stubEnv("IP_HASH_SALT", "salt");
});
afterEach(() => vi.unstubAllEnvs());

describe("POST /api/comments", () => {
  it("stores a valid comment as pending with a hashed IP, never the raw address", async () => {
    const res = await post(valid);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ status: "pending" });
    expect(state.inserted).toHaveLength(1);
    const row = state.inserted[0];
    expect(row).toMatchObject({ cafe_id: CAFE, nickname: "Zoë", body: "Great place!", status: "pending" });
    expect(String(row.ip_hash)).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(row)).not.toContain("203.0.113.7");
  });
  it("uses the first address in x-forwarded-for, so the same visitor always hashes the same", async () => {
    await post(valid);
    await post(valid, { "x-forwarded-for": "203.0.113.7, 99.99.99.99" });
    expect(state.inserted[0].ip_hash).toBe(state.inserted[1].ip_hash);
  });
  it("rejects an invalid nickname or body with 400 and stores nothing", async () => {
    for (const bad of [{ ...valid, nickname: "a" }, { ...valid, body: "   " }, { ...valid, body: "" }, { ...valid, body: "x".repeat(501) }]) {
      const res = await post(bad);
      expect(res.status).toBe(400);
      expect(await res.json()).toHaveProperty("errors");
    }
    expect(state.inserted).toEqual([]);
  });
  it("stores a skipped or blank nickname as Anonymous", async () => {
    for (const nickname of ["", "   "]) {
      expect((await post({ ...valid, nickname })).status).toBe(201);
    }
    expect(state.inserted.map((r) => r.nickname)).toEqual(["Anonymous", "Anonymous"]);
  });
  it("rejects a missing or malformed cafe id, malformed JSON and wrong field types", async () => {
    expect((await post({ ...valid, cafeId: "" })).status).toBe(400);
    expect((await post({ ...valid, cafeId: "not-a-uuid" })).status).toBe(400);
    expect((await post("{not json")).status).toBe(400);
    expect((await post({ ...valid, nickname: { a: 1 } })).status).toBe(400);
    expect(state.inserted).toEqual([]);
  });
  it("answers 403 and stores nothing when the bot check fails", async () => {
    state.turnstile = false;
    expect((await post(valid)).status).toBe(403);
    expect(state.inserted).toEqual([]);
  });
  it("answers 429 on the fourth comment from the same visitor in ten minutes", async () => {
    state.recentCount = 2;
    expect((await post(valid)).status).toBe(201);
    state.recentCount = 3;
    expect((await post(valid)).status).toBe(429);
    expect(state.inserted).toHaveLength(1);
  });
  it("keeps comment text exactly as written: tags are stored as text, never stripped or run", async () => {
    await post({ ...valid, body: "<script>alert(1)</script> hi" });
    expect(state.inserted[0].body).toBe("<script>alert(1)</script> hi");
  });
  it("does not accept comments for unknown or unpublished cafes", async () => {
    state.cafeExists = false;
    expect((await post(valid)).status).toBe(404);
    expect(state.inserted).toEqual([]);
  });
  it("hides database errors behind a generic 500", async () => {
    state.insertError = { message: "duplicate key value violates constraint secret_name" };
    const res = await post(valid);
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toMatch(/duplicate|constraint|secret_name/);
  });
  it("ignores any status the caller asks for", async () => {
    await post({ ...valid, status: "approved" });
    expect(state.inserted[0].status).toBe("pending");
  });
});

describe("POST /api/comments in sample mode (no Supabase configured)", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
  });
  it("still validates, acknowledges, and stores nothing", async () => {
    expect((await post({ ...valid, cafeId: "sample-cafe-id" })).status).toBe(201);
    expect((await post({ ...valid, cafeId: "sample-cafe-id", body: " " })).status).toBe(400);
    expect(state.inserted).toEqual([]);
  });
  it("on the production site it must not pretend to accept a comment (503, nothing stored)", async () => {
    vi.stubEnv("VERCEL_ENV", "production");
    const res = await post({ ...valid, cafeId: "sample-cafe-id" });
    expect(res.status).toBe(503);
    expect(state.inserted).toEqual([]);
  });
});
