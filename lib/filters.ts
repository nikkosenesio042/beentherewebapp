import type { Cafe } from "./types";

/**
 * The things cafe hunters filter by. `id`s are stored in the database (cafes.tags), so never rename one:
 * change only its label. Groups are the headings in the filter panel and the chips on the web map.
 */
export const TAG_GROUPS = [
  { id: "work", label: "Work", icon: "device-laptop", tags: [
    { id: "wifi", label: "Free Wi-Fi", icon: "wifi" },
    { id: "sockets", label: "With sockets", icon: "plug" },
    { id: "work-friendly", label: "Work-friendly", icon: "device-laptop" },
    { id: "quiet", label: "Quiet", icon: "volume-off" },
  ] },
  { id: "open", label: "Open", icon: "clock", tags: [
    { id: "open-24h", label: "Open 24 hours", icon: "clock-24" },
    { id: "open-late", label: "Open late", icon: "moon" },
  ] },
  { id: "comfort", label: "Comfort", icon: "armchair", tags: [
    { id: "air-conditioned", label: "Air-conditioned", icon: "snowflake" },
    { id: "smoking-area", label: "Smoking area", icon: "smoking" },
    { id: "non-smoking", label: "Non-smoking", icon: "smoking-no" },
    { id: "pet-friendly", label: "Pet-friendly", icon: "paw" },
    { id: "parking", label: "Parking", icon: "parking" },
    { id: "event-place", label: "Event place", icon: "confetti" },
  ] },
  { id: "good-for", label: "Good for", icon: "users", tags: [
    { id: "groups", label: "Groups", icon: "users" },
    { id: "dates", label: "Dates", icon: "heart" },
    { id: "photos", label: "Photos", icon: "camera" },
  ] },
  { id: "food", label: "Food", icon: "tools-kitchen-2", tags: [
    { id: "full-meals", label: "Full meals", icon: "tools-kitchen-2" },
    { id: "pastries", label: "Pastries & desserts", icon: "cake" },
    { id: "brunch", label: "Brunch", icon: "egg-fried" },
    { id: "vegetarian", label: "Vegetarian/vegan options", icon: "leaf" },
    { id: "specialty-coffee", label: "Specialty coffee", icon: "coffee" },
    { id: "tea-juice", label: "Tea + Juice", icon: "glass-full" },
  ] },
  { id: "payment", label: "Payment", icon: "wallet", tags: [
    { id: "cash", label: "Cash", icon: "cash" },
    { id: "gcash", label: "GCash", icon: "device-mobile" },
    { id: "maya", label: "Maya", icon: "qrcode" },
    { id: "card", label: "Credit/debit card", icon: "credit-card" },
  ] },
] as const;

export type TagId = (typeof TAG_GROUPS)[number]["tags"][number]["id"];
export interface TagDef { id: TagId; label: string; icon: string }
export const ALL_TAGS: readonly TagDef[] = TAG_GROUPS.flatMap((g) => g.tags as readonly TagDef[]);
const KNOWN = new Set<string>(ALL_TAGS.map((t) => t.id));

/** Keeps only tags we know, once each, in the order of the list above (what the admin form saves and the site reads). */
export function cleanTags(tags: readonly string[] | null | undefined): TagId[] {
  const have = new Set(tags ?? []);
  return ALL_TAGS.filter((t) => have.has(t.id) && KNOWN.has(t.id)).map((t) => t.id);
}

export const tagLabel = (id: string) => ALL_TAGS.find((t) => t.id === id)?.label ?? id;

/**
 * Price per person (pesos) as the slider sees it: 30 stops, ₱50 apart up to ₱1,000 (where most cafes are, so they get
 * most of the bar), then ₱250 apart. The last stop means "₱4,000 and up" (no upper limit).
 */
export const PRICE_STOPS: readonly number[] = [
  ...Array.from({ length: 18 }, (_, i) => 150 + i * 50), // 150 … 1000
  ...Array.from({ length: 12 }, (_, i) => 1250 + i * 250), // 1250 … 4000
];
export const PRICE_MIN = PRICE_STOPS[0];
export const PRICE_MAX = PRICE_STOPS[PRICE_STOPS.length - 1];
export const LAST_STOP = PRICE_STOPS.length - 1;

/** The stop nearest to an amount a visitor typed, or any amount. */
export function nearestStop(amount: number): number {
  let best = 0;
  PRICE_STOPS.forEach((p, i) => {
    if (Math.abs(p - amount) < Math.abs(PRICE_STOPS[best] - amount)) best = i;
  });
  return best;
}

export function formatPeso(amount: number, plus = false): string {
  return `₱ ${amount.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}${plus ? "+" : ""}`;
}

export interface Filters {
  tags: TagId[];
  /** Stops (indexes into PRICE_STOPS). The full range 0…LAST_STOP means "no price filter". */
  priceFrom: number;
  priceTo: number;
}

export const NO_FILTERS: Filters = { tags: [], priceFrom: 0, priceTo: LAST_STOP };

export const priceActive = (f: Filters) => f.priceFrom > 0 || f.priceTo < LAST_STOP;
export const activeCount = (f: Filters) => f.tags.length + (priceActive(f) ? 1 : 0);

export function toggleTag(f: Filters, id: TagId): Filters {
  return { ...f, tags: f.tags.includes(id) ? f.tags.filter((t) => t !== id) : [...f.tags, id] };
}

/** A cafe matches when it has EVERY chosen tag and its price range (if the owners set one) overlaps the chosen range. A cafe with no price is never hidden by the price. */
export function matchesFilters(cafe: Cafe, f: Filters): boolean {
  if (f.tags.some((t) => !cafe.tags.includes(t))) return false;
  const range = cafePriceRange(cafe);
  if (priceActive(f) && range) {
    if (range.max < PRICE_STOPS[f.priceFrom]) return false;
    if (f.priceTo < LAST_STOP && range.min > PRICE_STOPS[f.priceTo]) return false;
  }
  return true;
}

/** The cafe's price per person as {min, max} (one price alone counts as both), or null when none is set. */
export function cafePriceRange(cafe: Pick<Cafe, "priceMin" | "priceMax">): { min: number; max: number } | null {
  const min = cafe.priceMin ?? cafe.priceMax;
  const max = cafe.priceMax ?? cafe.priceMin;
  return min === null || max === null ? null : { min, max };
}

/** "₱300 – ₱500", or "₱350" when it is one price. */
export function formatPriceRange(range: { min: number; max: number }): string {
  const p = (n: number) => `₱${n.toLocaleString("en-PH")}`;
  return range.min === range.max ? p(range.min) : `${p(range.min)} – ${p(range.max)}`;
}
