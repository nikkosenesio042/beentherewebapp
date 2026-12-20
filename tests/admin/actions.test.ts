import { beforeEach, describe, expect, it, vi } from "vitest";

const requireAdmin = vi.fn();
vi.mock("@/lib/admin", () => ({ requireAdmin: () => requireAdmin() }));
vi.mock("next/navigation", () => ({ redirect: (t: string) => { throw new Error(`REDIRECT:${t}`); } }));

type Row = Record<string, unknown>;
const db = { cafes: [] as Row[], cafe_images: [] as Row[], writes: 0, removed: [] as string[] };
function table(name: "cafes" | "cafe_images") {
  let filter: [string, unknown] | null = null;
  let op: "select" | "insert" | "update" | "delete" = "select";
  let payload: Row | Row[] | null = null;
  const run = () => {
    const rows = db[name];
    const match = (r: Row) => !filter || r[filter[0]] === filter[1];
    if (op === "insert") {
      db.writes++;
      const made = ([payload].flat() as Row[]).map((p) => ({ id: `id${rows.length + 1}`, ...p }));
      rows.push(...made);
      return { data: made, error: null };
    }
    if (op === "update") { db.writes++; rows.filter(match).forEach((r) => Object.assign(r, payload)); return { data: null, error: null }; }
    if (op === "delete") { db.writes++; db[name] = rows.filter((r) => !match(r)); return { data: null, error: null }; }
    return { data: rows.filter(match), error: null };
  };
  const q: Record<string, unknown> = {
    select: () => q, insert: (p: Row | Row[]) => { op = "insert"; payload = p; return q; },
    update: (p: Row) => { op = "update"; payload = p; return q; }, delete: () => { op = "delete"; return q; },
    eq: (c: string, v: unknown) => { filter = [c, v]; return q; },
    single: () => { const r = run(); return Promise.resolve({ data: (r.data as Row[])?.[0] ?? null, error: null }); },
    then: (res: (v: unknown) => unknown) => Promise.resolve(run()).then(res),
  };
  return q;
}
vi.mock("@/lib/supabase/server", () => ({
  createServerClient: async () => ({
    from: (n: "cafes" | "cafe_images") => table(n),
    storage: { from: () => ({ remove: async (p: string[]) => { db.removed.push(...p); return { error: null }; } }) },
  }),
}));

import { deleteCafe, publishCafes, saveCafe, setPublished, unpublishCafes } from "@/app/admin/(protected)/cafes/actions";
import type { CafeInput } from "@/lib/cafeInput";

const imgs = [1, 2, 3, 4, 5].map((n) => ({ path: `c/${n}.webp`, width: 900, height: 1600 }));
const input = (over: Partial<CafeInput> = {}): CafeInput => ({
  name: "Foam Coffee", address: "1 Main St", city: "Antipolo", lat: 14.6, lng: 121.1, openingHours: "",
  instagramHandle: "", tiktokReelUrl: "", instagramReelUrl: "", descriptionHtml: "<p>x</p>", images: imgs, coverIndex: 0, ...over,
});

beforeEach(() => {
  db.cafes = []; db.cafe_images = []; db.writes = 0; db.removed = [];
  requireAdmin.mockReset(); requireAdmin.mockResolvedValue({ id: "a", email: "a@x.com" });
});

describe("admin cafe actions", () => {
  it("do nothing when the caller is not an admin", async () => {
    requireAdmin.mockRejectedValue(new Error("REDIRECT:/admin/login"));
    await expect(saveCafe(input())).rejects.toThrow("REDIRECT");
    await expect(deleteCafe("x")).rejects.toThrow("REDIRECT");
    await expect(setPublished("x", true)).rejects.toThrow("REDIRECT");
    expect(db.writes).toBe(0);
  });
  it("stores sanitized description html", async () => {
    await saveCafe(input({ descriptionHtml: "<p>hi</p><script>alert(1)</script>" }));
    expect(db.cafes[0].description_html).toBe("<p>hi</p>");
  });
  it("gives two cafes with the same name unique slugs", async () => {
    const a = await saveCafe(input());
    const b = await saveCafe(input());
    expect(a.slug).toBe("foam-coffee");
    expect(b.slug).toBe("foam-coffee-2");
  });
  it("keeps the existing slug when editing", async () => {
    const a = await saveCafe(input());
    const again = await saveCafe(input({ id: a.id, name: "Foam Coffee Roasters" }));
    expect(again.slug).toBe("foam-coffee");
  });
  it("rejects invalid input without writing", async () => {
    await expect(saveCafe(input({ images: Array.from({ length: 11 }, (_, i) => ({ path: `x/${i}.webp`, width: 9, height: 16 })) }))).rejects.toThrow();
    await expect(saveCafe(input({ name: " " }))).rejects.toThrow();
    await expect(saveCafe(input({ lat: 200 }))).rejects.toThrow();
    expect(db.writes).toBe(0);
  });
  it("saves images in order with exactly one cover and the reel links", async () => {
    await saveCafe(input({ coverIndex: 2, tiktokReelUrl: "https://www.tiktok.com/@a/video/1" }));
    expect(db.cafes[0].tiktok_reel_url).toBe("https://www.tiktok.com/@a/video/1");
    expect(db.cafes[0].instagram_reel_url).toBeNull();
    expect(db.cafe_images.map((i) => i.position)).toEqual([0, 1, 2, 3, 4]);
    expect(db.cafe_images.filter((i) => i.is_cover).map((i) => i.path)).toEqual(["c/3.webp"]);
  });
  it("saves the price range and the tags (as clean ids), or nothing when blank", async () => {
    await saveCafe(input({ priceMin: "300", priceMax: "500", tags: ["wifi", "bogus", "sockets"] }));
    expect(db.cafes[0].price_min).toBe(300);
    expect(db.cafes[0].price_max).toBe(500);
    expect(db.cafes[0].tags).toEqual(["wifi", "sockets"]);
    await saveCafe(input({ id: String(db.cafes[0].id), priceMin: "", priceMax: "" }));
    expect(db.cafes[0].price_min).toBeNull();
    expect(db.cafes[0].price_max).toBeNull();
  });
  it("never sends published_at (the database stamps it once, on first publish)", async () => {
    await saveCafe(input());
    expect(db.cafes[0]).not.toHaveProperty("published_at");
    await setPublished(String(db.cafes[0].id), true);
    expect(db.cafes[0]).toMatchObject({ status: "published" });
    expect(db.cafes[0]).not.toHaveProperty("published_at");
    await setPublished(String(db.cafes[0].id), false);
    expect(db.cafes[0]).toMatchObject({ status: "draft" });
  });
  it("saves a draft with no photos (and adds no photo rows)", async () => {
    const r = await saveCafe(input({ images: [], coverIndex: 0 }));
    expect(r.slug).toBe("foam-coffee");
    expect(db.cafes).toHaveLength(1);
    expect(db.cafe_images).toHaveLength(0);
  });
  it("saves a draft with fewer than five photos", async () => {
    await saveCafe(input({ images: imgs.slice(0, 2), coverIndex: 1 }));
    expect(db.cafe_images).toHaveLength(2);
    expect(db.cafe_images.filter((i) => i.is_cover).map((i) => i.path)).toEqual(["c/2.webp"]);
  });
  it("will not publish a cafe that has no photos, and leaves it a draft", async () => {
    const { id } = await saveCafe(input({ images: [], coverIndex: 0 }));
    await expect(setPublished(id, true)).rejects.toThrow(/photo/i);
    expect(db.cafes[0].status).not.toBe("published");
  });
  it("publishes once it has at least one photo", async () => {
    const { id } = await saveCafe(input({ images: imgs.slice(0, 1), coverIndex: 0 }));
    await setPublished(id, true);
    expect(db.cafes[0].status).toBe("published");
  });
  it("will not strip every photo from a cafe that is already published", async () => {
    const { id } = await saveCafe(input({ images: imgs.slice(0, 1), coverIndex: 0 }));
    await setPublished(id, true);
    await expect(saveCafe(input({ id, images: [], coverIndex: 0 }))).rejects.toThrow();
    expect(db.cafe_images).toHaveLength(1);
  });
});

describe("publishCafes (several at once)", () => {
  const UUID = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
  async function seed(withPhotos: boolean[]) {
    const ids: string[] = [];
    for (const [i, has] of withPhotos.entries()) {
      const r = await saveCafe(input({ name: `Cafe ${i}`, images: has ? imgs.slice(0, 1) : [], coverIndex: 0 }));
      ids.push(r.id);
    }
    return ids;
  }
  it("does nothing when the caller is not an admin", async () => {
    const ids = await seed([true]);
    db.writes = 0;
    requireAdmin.mockRejectedValue(new Error("REDIRECT"));
    await expect(publishCafes(ids)).rejects.toThrow();
    expect(db.writes).toBe(0);
  });
  it("publishes up to five cafes that all have photos", async () => {
    const ids = await seed([true, true, true, true, true]);
    await publishCafes(ids);
    expect(db.cafes.every((c) => c.status === "published")).toBe(true);
  });
  it("refuses more than five, none, duplicates and anything that is not an id, writing nothing", async () => {
    const ids = await seed([true, true, true, true, true, true]);
    db.writes = 0;
    await expect(publishCafes(ids)).rejects.toThrow(/5/);
    await expect(publishCafes([])).rejects.toThrow();
    await expect(publishCafes([ids[0], ids[0]])).rejects.toThrow();
    await expect(publishCafes(["nope"])).rejects.toThrow();
    expect(db.writes).toBe(0);
  });
  it("refuses the whole batch when any cafe has no photo (all or nothing)", async () => {
    const ids = await seed([true, false, true]);
    db.writes = 0;
    await expect(publishCafes(ids)).rejects.toThrow(/photo/i);
    expect(db.writes).toBe(0);
    expect(db.cafes.some((c) => c.status === "published")).toBe(false);
  });
  it("refuses an id that is not a cafe", async () => {
    await seed([true]);
    await expect(publishCafes([UUID(9)])).rejects.toThrow();
  });
});

describe("unpublishCafes (several at once)", () => {
  async function live(n: number) {
    const ids: string[] = [];
    for (let i = 0; i < n; i++) ids.push((await saveCafe(input({ name: `Live ${i}`, images: imgs.slice(0, 1), coverIndex: 0 }))).id);
    await publishCafes(ids.slice(0, 5));
    return ids;
  }
  it("does nothing when the caller is not an admin", async () => {
    const ids = await live(2);
    db.writes = 0;
    requireAdmin.mockRejectedValue(new Error("REDIRECT"));
    await expect(unpublishCafes(ids)).rejects.toThrow();
    expect(db.writes).toBe(0);
    expect(db.cafes.every((c) => c.status === "published")).toBe(true);
  });
  it("moves the chosen cafes back to draft and keeps their photos", async () => {
    const ids = await live(3);
    await unpublishCafes([ids[0], ids[2]]);
    expect(db.cafes.map((c) => c.status)).toEqual(["draft", "published", "draft"]);
    expect(db.cafe_images).toHaveLength(3);
  });
  it("refuses more than five, none, duplicates and unknown cafes, changing nothing", async () => {
    const ids = await live(5);
    db.writes = 0;
    await expect(unpublishCafes([...ids, "extra"])).rejects.toThrow(/5/);
    await expect(unpublishCafes([])).rejects.toThrow();
    await expect(unpublishCafes([ids[0], ids[0]])).rejects.toThrow();
    await expect(unpublishCafes([ids[0], "nope"])).rejects.toThrow();
    expect(db.writes).toBe(0);
    expect(db.cafes.every((c) => c.status === "published")).toBe(true);
  });
});
