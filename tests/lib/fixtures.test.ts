import { describe, expect, it } from "vitest";
import { fixtureCafes, fixtureComments } from "@/lib/fixtures";
import { getApprovedComments, getCafeBySlug, getPublishedCafes } from "@/lib/data";

describe("fixtures (SAMPLE DATA)", () => {
  it("has at least 4 published cafes across at least 3 cities, plus one draft", () => {
    const published = fixtureCafes.filter((c) => c.status === "published");
    expect(published.length).toBeGreaterThanOrEqual(4);
    expect(new Set(published.map((c) => c.city)).size).toBeGreaterThanOrEqual(3);
    expect(fixtureCafes.some((c) => c.status === "draft")).toBe(true);
  });
  it("gives every cafe 5-10 images with exactly one cover that matches coverImageUrl", () => {
    for (const c of fixtureCafes) {
      expect(c.images.length).toBeGreaterThanOrEqual(5);
      expect(c.images.length).toBeLessThanOrEqual(10);
      const covers = c.images.filter((i) => i.isCover);
      expect(covers).toHaveLength(1);
      expect(c.coverImageUrl).toBe(covers[0].url);
    }
  });
  it("has unique slugs and ids", () => {
    expect(new Set(fixtureCafes.map((c) => c.slug)).size).toBe(fixtureCafes.length);
    expect(new Set(fixtureCafes.map((c) => c.id)).size).toBe(fixtureCafes.length);
  });
});

describe("data layer (fixture-backed)", () => {
  it("getPublishedCafes excludes drafts and is newest first", async () => {
    const cafes = await getPublishedCafes();
    expect(cafes.every((c) => c.status === "published")).toBe(true);
    const times = cafes.map((c) => Date.parse(c.publishedAt!));
    expect(times).toEqual([...times].sort((a, b) => b - a));
  });
  it("getCafeBySlug returns null for unknown and draft slugs", async () => {
    expect(await getCafeBySlug("does-not-exist")).toBeNull();
    const draft = fixtureCafes.find((c) => c.status === "draft")!;
    expect(await getCafeBySlug(draft.slug)).toBeNull();
  });
  it("getCafeBySlug returns a published cafe", async () => {
    const first = (await getPublishedCafes())[0];
    expect((await getCafeBySlug(first.slug))?.id).toBe(first.id);
  });
  it("getApprovedComments returns only approved comments for that cafe", async () => {
    const withComments = fixtureComments.find((c) => c.status === "approved")!;
    const got = await getApprovedComments(withComments.cafeId);
    expect(got.length).toBeGreaterThan(0);
    expect(got.every((c) => c.cafeId === withComments.cafeId)).toBe(true);
    expect(fixtureComments.some((c) => c.status !== "approved")).toBe(true);
    expect(got.map((c) => c.id)).not.toContain(fixtureComments.find((c) => c.status !== "approved")!.id);
  });
});
