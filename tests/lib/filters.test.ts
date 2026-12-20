import { describe, expect, it } from "vitest";
import { makeCafe } from "../helpers";
import { filterCafes } from "@/lib/cafes";
import { ALL_TAGS, LAST_STOP, NO_FILTERS, PRICE_MAX, PRICE_MIN, PRICE_STOPS, TAG_GROUPS, activeCount, cleanTags, formatPeso, matchesFilters, nearestStop, priceActive, tagLabel, toggleTag } from "@/lib/filters";

describe("tags", () => {
  it("has the four groups of the design, with unique ids", () => {
    expect(TAG_GROUPS.map((g) => g.label)).toEqual(["Work", "Open", "Comfort", "Good for"]);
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
  const cafe = makeCafe({ tags: ["wifi", "sockets", "pet-friendly"], pricePerPerson: 400 });
  it("no filters: everything matches", () => {
    expect(matchesFilters(cafe, NO_FILTERS)).toBe(true);
    expect(activeCount(NO_FILTERS)).toBe(0);
  });
  it("needs EVERY chosen tag", () => {
    expect(matchesFilters(cafe, { ...NO_FILTERS, tags: ["wifi", "sockets"] })).toBe(true);
    expect(matchesFilters(cafe, { ...NO_FILTERS, tags: ["wifi", "quiet"] })).toBe(false);
  });
  it("checks the price against the chosen range, ends included", () => {
    const from = (n: number) => nearestStop(n);
    expect(matchesFilters(cafe, { ...NO_FILTERS, priceFrom: from(300), priceTo: from(500) })).toBe(true);
    expect(matchesFilters(cafe, { ...NO_FILTERS, priceFrom: from(400), priceTo: from(400) })).toBe(true);
    expect(matchesFilters(cafe, { ...NO_FILTERS, priceFrom: from(450), priceTo: LAST_STOP })).toBe(false);
    expect(matchesFilters(cafe, { ...NO_FILTERS, priceFrom: 0, priceTo: from(350) })).toBe(false);
  });
  it("the top stop has no upper limit", () => {
    const rich = makeCafe({ pricePerPerson: 9000 });
    expect(matchesFilters(rich, { ...NO_FILTERS, priceFrom: nearestStop(1000), priceTo: LAST_STOP })).toBe(true);
  });
  it("a cafe with no price is never hidden by the price", () => {
    const none = makeCafe({ pricePerPerson: null });
    expect(matchesFilters(none, { ...NO_FILTERS, priceFrom: nearestStop(500), priceTo: nearestStop(600) })).toBe(true);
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
    const a = makeCafe({ name: "Alpha", city: "Makati", tags: ["wifi"], pricePerPerson: 300 });
    const b = makeCafe({ name: "Beta", city: "Makati", tags: ["wifi"], pricePerPerson: 900 });
    const c = makeCafe({ name: "Gamma", city: "Manila", tags: ["wifi"], pricePerPerson: 300 });
    const out = filterCafes([a, b, c], { query: "", city: "Makati", filters: { tags: ["wifi"], priceFrom: 0, priceTo: nearestStop(500) } });
    expect(out.map((x) => x.name)).toEqual(["Alpha"]);
    expect(filterCafes([a, b], { query: "", city: null }).length).toBe(2); // filters are optional
  });
});
