import { slugify } from "./cafes";
import { cleanTags, type TagId } from "./filters";
import { reelLink } from "./urls";

/** Photos are optional while a cafe is a draft; a published cafe needs at least one. */
export const MIN_PHOTOS_TO_PUBLISH = 1;
export const MAX_PHOTOS = 10;

export interface CafeInput {
  id?: string;
  /** Optional URL slug. Blank: keep the existing slug when editing, or build one from the name. */
  slug?: string;
  name: string;
  address: string;
  city: string;
  lat: number;
  lng: number;
  openingHours: string;
  instagramHandle: string;
  /** Blank means "no link". Otherwise must be a real https TikTok / Instagram address. */
  tiktokReelUrl: string;
  instagramReelUrl: string;
  /** Typical total spend per person in pesos, as typed. Blank = not set. */
  /** Lowest and highest typical spend per person, as typed. One alone is used for both. */
  priceMin?: string;
  priceMax?: string;
  /** Filter tags (ids from lib/filters). Unknown ones are dropped. */
  tags?: string[];
  descriptionHtml: string;
  /** Already uploaded, in the order shown. */
  images: { path: string; width: number; height: number }[];
  coverIndex: number;
}

export type CafeField = "name" | "address" | "city" | "lat" | "lng" | "slug" | "tiktokReelUrl" | "instagramReelUrl" | "images" | "coverIndex" | "priceMin" | "priceMax";
export type ValidCafe = Omit<CafeInput, "tiktokReelUrl" | "instagramReelUrl" | "priceMin" | "priceMax" | "tags"> & {
  tiktokReelUrl: string | null; instagramReelUrl: string | null; priceMin: number | null; priceMax: number | null; tags: TagId[];
};

export function validateCafeInput(input: CafeInput, opts: { publish?: boolean } = {}): { ok: true; value: ValidCafe } | { ok: false; errors: Partial<Record<CafeField, string>> } {
  const errors: Partial<Record<CafeField, string>> = {};
  const name = input.name.trim();
  const address = input.address.trim();
  const city = input.city.trim();
  if (!name) errors.name = "Add the cafe's name.";
  if (!address) errors.address = "Add the address.";
  if (!city) errors.city = "Add the city.";
  if (!Number.isFinite(input.lat) || input.lat < -90 || input.lat > 90) errors.lat = "Latitude must be between -90 and 90.";
  if (!Number.isFinite(input.lng) || input.lng < -180 || input.lng > 180) errors.lng = "Longitude must be between -180 and 180.";
  if (input.slug?.trim() && !slugify(input.slug)) errors.slug = "Use letters and numbers for the web address.";
  if (input.images.length > MAX_PHOTOS) {
    errors.images = `You can add up to ${MAX_PHOTOS} photos (you have ${input.images.length}).`;
  } else if (opts.publish && input.images.length < MIN_PHOTOS_TO_PUBLISH) {
    errors.images = "Add at least one photo before publishing, or save it as a draft.";
  }
  if (input.images.length > 0 && (!Number.isInteger(input.coverIndex) || input.coverIndex < 0 || input.coverIndex >= input.images.length)) {
    errors.coverIndex = "Choose a cover photo.";
  }

  const reel = (raw: string, platform: "tiktok" | "instagram", field: "tiktokReelUrl" | "instagramReelUrl") => {
    const text = raw.trim();
    if (!text) return null;
    const safe = reelLink(text, platform);
    if (!safe) errors[field] = `Use a full https link from ${platform === "tiktok" ? "tiktok.com" : "instagram.com"}.`;
    return safe;
  };
  const tiktokReelUrl = reel(input.tiktokReelUrl, "tiktok", "tiktokReelUrl");
  const instagramReelUrl = reel(input.instagramReelUrl, "instagram", "instagramReelUrl");

  const price = (raw: string | undefined, field: "priceMin" | "priceMax"): number | null => {
    const text = (raw ?? "").replace(/[₱,\s]/g, "");
    if (!text) return null;
    const n = /^\d+$/.test(text) ? Number(text) : NaN;
    if (!Number.isInteger(n) || n < 1 || n > 100000) { errors[field] = "Use a whole number of pesos, like 350."; return null; }
    return n;
  };
  const lowest = price(input.priceMin, "priceMin");
  const highest = price(input.priceMax, "priceMax");
  if (lowest !== null && highest !== null && highest < lowest) errors.priceMax = "The highest price must be at least the lowest price.";
  // One price alone is used for both ends.
  const priceMin = lowest ?? highest;
  const priceMax = highest ?? lowest;

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      ...input, name, address, city, tiktokReelUrl, instagramReelUrl, priceMin, priceMax, tags: cleanTags(input.tags),
      instagramHandle: input.instagramHandle.trim().replace(/^@+/, "").replace(/\s+/g, ""),
      openingHours: input.openingHours.trim(),
    },
  };
}
