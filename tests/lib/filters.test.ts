import { describe, expect, it } from "vitest";
import { makeCafe } from "../helpers";
import { filterCafes } from "@/lib/cafes";
import { ALL_TAGS, LAST_STOP, NO_FILTERS, PRICE_MAX, PRICE_MIN, PRICE_STOPS, TAG_GROUPS, activeCount, cleanTags, formatPeso, matchesFilters, nearestStop, priceActive, tagLabel, toggleTag } from "@/lib/filters";

describe("tags", () => {
  it("has the groups, with unique ids", () => {
    expect(TAG_GROUPS.map((g) => g.label)).toEqual(["Work", "Open", "Comfort", "Good for", "Food", "Payment"]);
    expect(TAG_GROUPS.find((g) => g.id === "comfort")?.tags.map((t) => t.label)).toContain("Event place");
    expect(TAG_GROUPS.find((g) => g.id === "food")?.tags.map((t) => t.label)).toContain("Tea + Juice");
    expect(TAG_GROUPS.find((g) => g.id === "payment")?.tags.map((t) => t.label)).toEqual(["Cash", "GCash", "Maya", "Credit/debit card"]);
    expect(ALL_TAGS).toHaveLength(25);
    expect(new Set(ALL_TAGS.map((t) => t.id)).size).toBe(ALL_TAGS.length);
  });
  it("cleanTags keeps known tags once each, in list order, and drops unknown ones", () => {
    expect(cleanTags(["photos", "wifi", "wifi", "nonsense", "quiet"])).toEqual(["wifi", "quiet", "photos"]);
    expect(cleanTags(null)).toEqual([]);
  });
  it("tagLabel gives the visitor-facing name", () => {
    expect(tagLabel("open-24h")).toBe("Open 24 hours");
  });
});

describe("price stops", () => {
  it("run from 150 to 4,000: 50 apart to 1,000, then 250 apart", () => {
    expect(PRICE_MIN).toBe(150);
    expect(PRICE_MAX).toBe(4000);
    expect(PRICE_STOPS.slice(0, 3)).toEqual([150, 200, 250]);
    expect(PRICE_STOPS[PRICE_STOPS.indexOf(1000) + 1]).toBe(1250);
    expect(PRICE_STOPS).toHaveLength(30);
    expect(LAST_STOP).toBe(29);
  });
  it("snaps typed amounts to the nearest stop", () => {
    expect(PRICE_STOPS[nearestStop(0)]).toBe(150);
    expect(PRICE_STOPS[nearestStop(333)]).toBe(350);
    expect(PRICE_STOPS[nearestStop(1100)]).toBe(1000);
    expect(PRICE_STOPS[nearestStop(99999)]).toBe(4000);
  });
  it("formats pesos like the design, with a plus for the open end", () => {
    expect(formatPeso(300)).toBe("₱ 300.00");
    expect(formatPeso(4000, true)).toBe("₱ 4,000.00+");
  });
});

describe("matching", () => {
  const cafe = makeCafe({ tags: ["wifi", "sockets", "pet-friendly"], priceMin: 300, priceMax: 500 });
  const range = (lo: number, hi: number | "any") => ({ ...NO_FILTERS, priceFrom: nearestStop(lo), priceTo: hi === "any" ? LAST_STOP : nearestStop(hi) });
  it("no filters: everything matches", () => {
    expect(matchesFilters(cafe, NO_FILTERS)).toBe(true);
    expect(activeCount(NO_FILTERS)).toBe(0);
  });
  it("needs EVERY chosen tag", () => {
    expect(matchesFilters(cafe, { ...NO_FILTERS, tags: ["wifi", "sockets"] })).toBe(true);
    expect(matchesFilters(cafe, { ...NO_FILTERS, tags: ["wifi", "quiet"] })).toBe(false);
  });
  it("matches when the cafe's price range overlaps the chosen range, ends included", () => {
    expect(matchesFilters(cafe, range(150, 1000))).toBe(true); // contains it
    expect(matchesFilters(cafe, range(350, 450))).toBe(true); // inside it
    expect(matchesFilters(cafe, range(400, 800))).toBe(true); // overlaps the top
    expect(matchesFilters(cafe, range(150, 350))).toBe(true); // overlaps the bottom
    expect(matchesFilters(cafe, range(500, 900))).toBe(true); // touches at 500
    expect(matchesFilters(cafe, range(150, 300))).toBe(true); // touches at 300
  });
  it("hides a cafe whose whole range is outside the chosen range", () => {
    expect(matchesFilters(cafe, range(600, "any"))).toBe(false);
    expect(matchesFilters(cafe, range(150, 250))).toBe(false);
  });
  it("a cafe with one price (min = max) matches only when that price is in range", () => {
    const one = makeCafe({ priceMin: 400, priceMax: 400 });
    expect(matchesFilters(one, range(300, 500))).toBe(true);
    expect(matchesFilters(one, range(450, "any"))).toBe(false);
  });
  it("a cafe with only one of the two prices is treated as that single price", () => {
    expect(matchesFilters(makeCafe({ priceMin: 400, priceMax: null }), range(450, "any"))).toBe(false);
    expect(matchesFilters(makeCafe({ priceMin: null, priceMax: 400 }), range(300, 500))).toBe(true);
  });
  it("the top stop has no upper limit", () => {
    const rich = makeCafe({ priceMin: 8000, priceMax: 9000 });
    expect(matchesFilters(rich, range(1000, "any"))).toBe(true);
  });
  it("a cafe with no price is never hidden by the price", () => {
    expect(matchesFilters(makeCafe(), range(500, 600))).toBe(true);
  });
  it("counts tags plus one for a price range", () => {
    const f = { tags: ["wifi", "quiet"] as const, priceFrom: 2, priceTo: LAST_STOP };
    expect(priceActive({ ...f, tags: [...f.tags] })).toBe(true);
    expect(activeCount({ ...f, tags: [...f.tags] })).toBe(3);
  });
  it("toggleTag adds and removes", () => {
    const a = toggleTag(NO_FILTERS, "wifi");
    expect(a.tags).toEqual(["wifi"]);
    expect(toggleTag(a, "wifi").tags).toEqual([]);
  });
  it("filterCafes applies tags and price together with search and city", () => {
    const a = makeCafe({ name: "Alpha", city: "Makati", tags: ["wifi"], priceMin: 250, priceMax: 350 });
    const b = makeCafe({ name: "Beta", city: "Makati", tags: ["wifi"], priceMin: 800, priceMax: 1000 });
    const c = makeCafe({ name: "Gamma", city: "Manila", tags: ["wifi"], priceMin: 250, priceMax: 350 });
    const out = filterCafes([a, b, c], { query: "", city: "Makati", filters: { tags: ["wifi"], priceFrom: 0, priceTo: nearestStop(500) } });
    expect(out.map((x) => x.name)).toEqual(["Alpha"]);
    expect(filterCafes([a, b], { query: "", city: null }).length).toBe(2); // filters are optional
  });
});
