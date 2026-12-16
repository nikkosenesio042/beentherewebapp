// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const cache = vi.hoisted(() => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock("next/cache", () => cache);

type Result = { data: unknown; error: { message: string } | null };
const db = vi.hoisted(() => ({ results: {} as Record<string, Result>, calls: [] as Array<[string, string, unknown[]]> }));
// A tiny chainable stand-in for the Supabase query builder: every call is recorded, awaiting it returns the table's result.
vi.mock("@/lib/supabase/public", () => ({
  createPublicClient: () => ({
    from: (table: string) => {
      const q: Record<string, unknown> = {};
      for (const m of ["select", "eq", "order", "in"]) q[m] = (...a: unknown[]) => (db.calls.push([table, m, a]), q);
      q.maybeSingle = () => (db.calls.push([table, "maybeSingle", []]), Promise.resolve(db.results[table]));
      q.then = (res: (r: Result) => unknown, rej: (e: unknown) => unknown) => Promise.resolve(db.results[table]).then(res, rej);
      return q;
    },
  }),
}));

import { getApprovedComments, getCafeBySlug, getPublishedCafes } from "@/lib/data";

const cafeRow = (slug: string, publishedAt: string) => ({
  id: `id-${slug}`, slug, name: slug, address: "a", city: "Makati", lat: 1, lng: 2, opening_hours: "", instagram_handle: "",
  description_html: "", status: "published", published_at: publishedAt,
  cafe_images: [{ id: `img-${slug}`, path: `${slug}/1.webp`, position: 0, width: 900, height: 1600, is_cover: true }],
});

beforeEach(() => {
  vi.clearAllMocks();
  db.calls.length = 0;
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://proj.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "pk");
});

describe("with Supabase configured", () => {
  it("lists published cafes newest first with photos and covers resolved", async () => {
    db.results.cafes = { data: [cafeRow("older", "2026-01-01T00:00:00Z"), cafeRow("newer", "2026-03-01T00:00:00Z")], error: null };
    const cafes = await getPublishedCafes();
    expect(cafes.map((c) => c.slug)).toEqual(["newer", "older"]);
    expect(cafes[0].coverImageUrl).toBe("https://proj.supabase.co/storage/v1/object/public/cafe-images/newer/1.webp");
    expect(db.calls).toContainEqual(["cafes", "eq", ["status", "published"]]);
    expect(cache.cacheTag).toHaveBeenCalledWith("cafes");
    expect(cache.cacheLife).toHaveBeenCalled();
  });
  it("returns null for a slug that is not published or does not exist", async () => {
    db.results.cafes = { data: null, error: null };
    expect(await getCafeBySlug("draft-slug")).toBeNull();
    expect(db.calls).toContainEqual(["cafes", "eq", ["status", "published"]]);
    expect(db.calls).toContainEqual(["cafes", "eq", ["slug", "draft-slug"]]);
  });
  it("returns a published cafe by slug", async () => {
    db.results.cafes = { data: cafeRow("sanfo", "2026-01-01T00:00:00Z"), error: null };
    expect((await getCafeBySlug("sanfo"))?.name).toBe("sanfo");
  });
  it("returns approved comments only, oldest first, without private fields", async () => {
    db.results.comments = { data: [{ id: "m1", cafe_id: "c1", nickname: "Zoë", body: "Hi", status: "approved", ip_hash: "x", created_at: "2026-01-01T00:00:00Z" }], error: null };
    const comments = await getApprovedComments("c1");
    expect(comments).toEqual([{ id: "m1", cafeId: "c1", nickname: "Zoë", body: "Hi", createdAt: "2026-01-01T00:00:00Z" }]);
    expect(db.calls).toContainEqual(["comments", "eq", ["status", "approved"]]);
    expect(db.calls).toContainEqual(["comments", "eq", ["cafe_id", "c1"]]);
    expect(db.calls).toContainEqual(["comments", "order", ["created_at", { ascending: true }]]);
    expect(cache.cacheTag).toHaveBeenCalledWith("comments", "comments-c1");
  });
  it("fails loudly on a database error so a cached copy is kept instead of showing an empty site", async () => {
    db.results.cafes = { data: null, error: { message: "boom" } };
    await expect(getPublishedCafes()).rejects.toThrow(/boom/);
  });
});

describe("without Supabase configured (sample mode)", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
  });
  it("serves the built-in sample cafes and never hits the database", async () => {
    const cafes = await getPublishedCafes();
    expect(cafes.length).toBeGreaterThanOrEqual(4);
    expect(await getCafeBySlug("draft-cafe-hidden")).toBeNull();
    expect(db.calls).toEqual([]);
  });
});

describe("production never runs on sample data", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
  });
  it("still serves the built-in sample cafes on a preview or locally", async () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    expect((await getPublishedCafes()).length).toBeGreaterThan(0);
    vi.stubEnv("VERCEL_ENV", "");
    expect((await getPublishedCafes()).length).toBeGreaterThan(0);
  });
  it("refuses to, loudly, when the production site has no Supabase settings", async () => {
    vi.stubEnv("VERCEL_ENV", "production");
    await expect(getPublishedCafes()).rejects.toThrow(/sample/i);
    await expect(getCafeBySlug("sanfo-coffee")).rejects.toThrow(/sample/i);
    await expect(getApprovedComments("any")).rejects.toThrow(/sample/i);
  });
});
