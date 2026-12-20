import { describe, expect, it } from "vitest";
import { validateCafeInput, type CafeInput } from "@/lib/cafeInput";

const img = (n: number) => ({ path: `c/${n}.webp`, width: 900, height: 1600 });
const base = (over: Partial<CafeInput> = {}): CafeInput => ({
  name: "Foam Coffee", address: "1 Main St", city: "Antipolo", lat: 14.6, lng: 121.1,
  openingHours: "8-5", instagramHandle: "foam", tiktokReelUrl: "", instagramReelUrl: "",
  descriptionHtml: "<p>Nice</p>", images: [1, 2, 3, 4, 5].map(img), coverIndex: 0, ...over,
});
const errs = (over: Partial<CafeInput>) => {
  const r = validateCafeInput(base(over));
  return r.ok ? {} : r.errors;
};

describe("validateCafeInput", () => {
  it("accepts a good cafe and trims text", () => {
    const r = validateCafeInput(base({ name: "  Foam Coffee  ", city: " Antipolo " }));
    expect(r.ok && r.value.name).toBe("Foam Coffee");
    expect(r.ok && r.value.city).toBe("Antipolo");
  });
  it("rejects blank name, address and city", () => {
    expect(errs({ name: "   " }).name).toBeTruthy();
    expect(errs({ address: "" }).address).toBeTruthy();
    expect(errs({ city: " " }).city).toBeTruthy();
  });
  it("rejects out-of-range or non-finite coordinates", () => {
    expect(errs({ lat: 91 }).lat).toBeTruthy();
    expect(errs({ lng: -181 }).lng).toBeTruthy();
    expect(errs({ lat: NaN }).lat).toBeTruthy();
  });
  it("allows a draft with no photos, or fewer than five, but never more than ten", () => {
    expect(validateCafeInput(base({ images: [], coverIndex: 0 })).ok).toBe(true);
    expect(validateCafeInput(base({ images: [1, 2].map(img) })).ok).toBe(true);
    expect(errs({ images: Array.from({ length: 11 }, (_, i) => img(i)) }).images).toBeTruthy();
    expect(errs({ images: Array.from({ length: 10 }, (_, i) => img(i)) }).images).toBeUndefined();
  });
  it("needs at least one photo only to publish", () => {
    const r = validateCafeInput(base({ images: [], coverIndex: 0 }), { publish: true });
    expect(r.ok).toBe(false);
    expect(!r.ok && r.errors.images).toMatch(/at least one photo/i);
    expect(validateCafeInput(base({ images: [img(1)], coverIndex: 0 }), { publish: true }).ok).toBe(true);
  });
  it("needs a valid cover index when there are photos", () => {
    expect(errs({ coverIndex: 5 }).coverIndex).toBeTruthy();
    expect(errs({ coverIndex: -1 }).coverIndex).toBeTruthy();
    expect(errs({ images: [], coverIndex: 3 }).coverIndex).toBeUndefined();
  });
  it("accepts blank reel links as none, and only real TikTok / Instagram https links", () => {
    const ok = validateCafeInput(base({ tiktokReelUrl: " https://www.tiktok.com/@a/video/1 ", instagramReelUrl: "" }));
    expect(ok.ok && ok.value.tiktokReelUrl).toBe("https://www.tiktok.com/@a/video/1");
    expect(ok.ok && ok.value.instagramReelUrl).toBeNull();
    expect(errs({ tiktokReelUrl: "https://evil.com/tiktok.com" }).tiktokReelUrl).toBeTruthy();
    expect(errs({ instagramReelUrl: "javascript:alert(1)" }).instagramReelUrl).toBeTruthy();
    expect(errs({ instagramReelUrl: "http://instagram.com/reel/x" }).instagramReelUrl).toBeTruthy();
  });
  it("strips @ and spaces from the instagram handle", () => {
    const r = validateCafeInput(base({ instagramHandle: " @foam.cafe " }));
    expect(r.ok && r.value.instagramHandle).toBe("foam.cafe");
  });
});

describe("price per person and tags", () => {
  const ok = (over: Partial<CafeInput>) => {
    const r = validateCafeInput(base(over));
    return r.ok ? r.value : null;
  };
  it("a blank price means not set", () => {
    expect(ok({ pricePerPerson: "" })?.pricePerPerson).toBeNull();
    expect(ok({})?.pricePerPerson).toBeNull();
  });
  it("accepts whole pesos, with spaces, commas or a peso sign", () => {
    expect(ok({ pricePerPerson: "350" })?.pricePerPerson).toBe(350);
    expect(ok({ pricePerPerson: " ₱1,250 " })?.pricePerPerson).toBe(1250);
  });
  it("rejects a price that is not a whole number from 1 to 100,000", () => {
    for (const bad of ["abc", "-5", "0", "12.5", "100001", "1e3"]) expect(errs({ pricePerPerson: bad }).pricePerPerson, bad).toBeTruthy();
  });
  it("keeps only known tags, once each", () => {
    expect(ok({ tags: ["quiet", "wifi", "wifi", "made-up"] })?.tags).toEqual(["wifi", "quiet"]);
    expect(ok({})?.tags).toEqual([]);
  });
});

