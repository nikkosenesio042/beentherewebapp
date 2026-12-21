import { describe, expect, it } from "vitest";
import { rowToCafe, rowToComment, type CafeRow } from "@/lib/mappers";

const BASE = "https://proj.supabase.co";
const row = (over: Partial<CafeRow> = {}): CafeRow => ({
  id: "c1", slug: "sanfo-coffee", name: "Sanfo Coffee", address: "32 Mayon St", city: "Mandaluyong",
  lat: 14.6, lng: 121.0, opening_hours: "Mon-Sun: 8AM-9PM", instagram_handle: "@sanfokafe",
  description_html: "<p>Hi</p>", status: "published", published_at: "2026-05-01T00:00:00Z",
  cafe_images: [
    { id: "i2", path: "sanfo/b.webp", position: 1, width: 900, height: 1600, is_cover: false },
    { id: "i1", path: "sanfo/a.webp", position: 0, width: 900, height: 1600, is_cover: true },
  ],
  ...over,
});

describe("rowToCafe", () => {
  it("maps database fields to the Cafe shape", () => {
    const c = rowToCafe(row(), BASE);
    expect(c).toMatchObject({
      id: "c1", slug: "sanfo-coffee", openingHours: "Mon-Sun: 8AM-9PM", instagramHandle: "@sanfokafe",
      descriptionHtml: "<p>Hi</p>", status: "published", publishedAt: "2026-05-01T00:00:00Z",
    });
  });
  it("orders photos by position and builds public photo URLs", () => {
    const c = rowToCafe(row(), BASE);
    expect(c.images.map((i) => i.id)).toEqual(["i1", "i2"]);
    expect(c.images[0].url).toBe(`${BASE}/storage/v1/object/public/cafe-images/sanfo/a.webp`);
  });
  it("points the cover's small copy at the .thumb file next to the cover", () => {
    expect(rowToCafe(row(), BASE).coverThumbUrl).toBe(`${BASE}/storage/v1/object/public/cafe-images/sanfo/a.thumb.webp`);
  });
  it("uses the photo flagged as cover, else the first photo", () => {
    expect(rowToCafe(row(), BASE).coverImageUrl).toContain("sanfo/a.webp");
    const noCover = row({ cafe_images: [
      { id: "i2", path: "sanfo/b.webp", position: 1, width: 900, height: 1600, is_cover: false },
      { id: "i1", path: "sanfo/a.webp", position: 0, width: 900, height: 1600, is_cover: false },
    ] });
    expect(rowToCafe(noCover, BASE).coverImageUrl).toContain("sanfo/a.webp");
    const flagged = row({ cafe_images: [
      { id: "i1", path: "sanfo/a.webp", position: 0, width: 900, height: 1600, is_cover: false },
      { id: "i2", path: "sanfo/b.webp", position: 1, width: 900, height: 1600, is_cover: true },
    ] });
    expect(rowToCafe(flagged, BASE).coverImageUrl).toContain("sanfo/b.webp");
  });
  it("encodes unusual file names but keeps folder slashes", () => {
    const c = rowToCafe(row({ cafe_images: [{ id: "i", path: "my cafe/ph oto#1.webp", position: 0, width: 1, height: 1, is_cover: true }] }), BASE);
    expect(c.images[0].url).toBe(`${BASE}/storage/v1/object/public/cafe-images/my%20cafe/ph%20oto%231.webp`);
  });
  it("survives a cafe with no photos and photos with unknown size", () => {
    const none = rowToCafe(row({ cafe_images: [] }), BASE);
    expect(none.images).toEqual([]);
    expect(none.coverImageUrl).toBe("/brand/avatar.png");
    expect(none.coverThumbUrl).toBe("/brand/avatar.png");
    const unsized = rowToCafe(row({ cafe_images: [{ id: "i", path: "a.webp", position: 0, width: null, height: null, is_cover: true }] }), BASE);
    expect(unsized.images[0]).toMatchObject({ width: 900, height: 1600 });
  });
  it("carries the reel links, and null when a cafe has none", () => {
    const withLinks = rowToCafe(row({ tiktok_reel_url: "https://www.tiktok.com/@x/video/1", instagram_reel_url: "https://www.instagram.com/reel/abc/" }), BASE);
    expect(withLinks.tiktokReelUrl).toBe("https://www.tiktok.com/@x/video/1");
    expect(withLinks.instagramReelUrl).toBe("https://www.instagram.com/reel/abc/");
    const none = rowToCafe(row(), BASE);
    expect(none.tiktokReelUrl).toBeNull();
    expect(none.instagramReelUrl).toBeNull();
    expect(rowToCafe(row({ tiktok_reel_url: "", instagram_reel_url: "" }), BASE).tiktokReelUrl).toBeNull();
  });
  it("tolerates a missing photo list", () => {
    expect(rowToCafe(row({ cafe_images: null }), BASE).images).toEqual([]);
  });
});

describe("rowToComment", () => {
  it("exposes only public fields", () => {
    const c = rowToComment({ id: "m1", cafe_id: "c1", nickname: "Zoë", body: "Hi <b>there</b>", status: "approved", ip_hash: "secret", created_at: "2026-01-01T00:00:00Z" });
    expect(c).toEqual({ id: "m1", cafeId: "c1", nickname: "Zoë", body: "Hi <b>there</b>", createdAt: "2026-01-01T00:00:00Z" });
    expect(Object.keys(c)).not.toContain("ipHash");
  });
  it("maps sort_order, and null when the order was never arranged", () => {
    expect(rowToCafe(row({ sort_order: 3 }), BASE).sortOrder).toBe(3);
    expect(rowToCafe(row({}), BASE).sortOrder).toBeNull();
  });
});
