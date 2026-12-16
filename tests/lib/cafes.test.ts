import { describe, expect, it } from "vitest";
import { citiesOf, filterCafes, pinBorders, slugify, sortForDisplay, sortNewestFirst, uniqueSlug } from "@/lib/cafes";
import { makeCafe } from "../helpers";

describe("slugify", () => {
  it("lowercases and strips diacritics", () => {
    expect(slugify("Sanfo Café!")).toBe("sanfo-cafe");
    expect(slugify("Peña & Zoë")).toBe("pena-zoe");
  });
  it("collapses separators and trims dashes", () => {
    expect(slugify("  Coze  Coffee -- Makati ")).toBe("coze-coffee-makati");
  });
  it("returns an empty string when nothing alphanumeric remains", () => {
    expect(slugify("!!!")).toBe("");
  });
});

describe("uniqueSlug", () => {
  it("returns the base when free", () => {
    expect(uniqueSlug("foam-coffee", [])).toBe("foam-coffee");
  });
  it("appends the next free number for branches with the same name", () => {
    expect(uniqueSlug("foam-coffee", ["foam-coffee", "foam-coffee-2"])).toBe("foam-coffee-3");
  });
});

describe("sortNewestFirst", () => {
  it("sorts by publishedAt descending without mutating the input", () => {
    const a = makeCafe({ publishedAt: "2026-01-01T00:00:00Z" });
    const b = makeCafe({ publishedAt: "2026-03-01T00:00:00Z" });
    const input = [a, b];
    expect(sortNewestFirst(input).map((c) => c.id)).toEqual([b.id, a.id]);
    expect(input.map((c) => c.id)).toEqual([a.id, b.id]);
  });
  it("puts unpublished (null) last", () => {
    const a = makeCafe({ publishedAt: null });
    const b = makeCafe({ publishedAt: "2026-03-01T00:00:00Z" });
    expect(sortNewestFirst([a, b]).map((c) => c.id)).toEqual([b.id, a.id]);
  });
});

describe("citiesOf", () => {
  it("returns distinct cities ordered by the newest cafe in each city", () => {
    const cafes = [
      makeCafe({ city: "Manila", publishedAt: "2026-02-01T00:00:00Z" }),
      makeCafe({ city: "Makati", publishedAt: "2026-04-01T00:00:00Z" }),
      makeCafe({ city: "Manila", publishedAt: "2026-05-01T00:00:00Z" }),
      makeCafe({ city: "San Juan", publishedAt: "2026-03-01T00:00:00Z" }),
    ];
    expect(citiesOf(cafes)).toEqual(["Manila", "Makati", "San Juan"]);
  });
  it("returns an empty list for no cafes", () => {
    expect(citiesOf([])).toEqual([]);
  });
});

describe("filterCafes", () => {
  const pena = makeCafe({ name: "Peña Coffee", address: "1 Rizal Ave", city: "Manila" });
  const sanfo = makeCafe({ name: "Sanfo Coffee", address: "32 Mayon St, Mandaluyong", city: "Mandaluyong" });
  const list = [pena, sanfo];
  it("returns everything for an empty or whitespace query and no city", () => {
    expect(filterCafes(list, { query: "", city: null })).toEqual(list);
    expect(filterCafes(list, { query: "   ", city: null })).toEqual(list);
  });
  it("matches diacritic- and case-insensitively on name", () => {
    expect(filterCafes(list, { query: "penã", city: null })).toEqual([pena]);
    expect(filterCafes(list, { query: "SANFO", city: null })).toEqual([sanfo]);
  });
  it("matches address and city", () => {
    expect(filterCafes(list, { query: "mayon", city: null })).toEqual([sanfo]);
    expect(filterCafes(list, { query: "manila", city: null })).toEqual([pena]);
  });
  it("combines city and query, and can return no results", () => {
    expect(filterCafes(list, { query: "", city: "Manila" })).toEqual([pena]);
    expect(filterCafes(list, { query: "sanfo", city: "Manila" })).toEqual([]);
  });
});

describe("pinBorders", () => {
  it("alternates orange then green by ascending publish order", () => {
    const a = makeCafe({ publishedAt: "2026-01-01T00:00:00Z" });
    const b = makeCafe({ publishedAt: "2026-02-01T00:00:00Z" });
    const c = makeCafe({ publishedAt: "2026-03-01T00:00:00Z" });
    const borders = pinBorders([c, a, b]);
    expect(borders[a.id]).toBe("orange");
    expect(borders[b.id]).toBe("green");
    expect(borders[c.id]).toBe("orange");
  });
});

describe("sortForDisplay", () => {
  const at = (day: string, sortOrder: number | null, id: string) => makeCafe({ id, publishedAt: `2026-01-${day}T00:00:00Z`, sortOrder });
  it("is newest first when nobody has arranged the order", () => {
    const out = sortForDisplay([at("01", null, "a"), at("09", null, "b"), at("05", null, "c")]);
    expect(out.map((c) => c.id)).toEqual(["b", "c", "a"]);
  });
  it("follows the arranged order, whatever the dates", () => {
    const out = sortForDisplay([at("09", 2, "a"), at("01", 0, "b"), at("05", 1, "c")]);
    expect(out.map((c) => c.id)).toEqual(["b", "c", "a"]);
  });
  it("puts a brand-new cafe (not arranged yet) at the top, above the arranged ones", () => {
    const out = sortForDisplay([at("09", 1, "a"), at("01", 0, "b"), at("12", null, "new")]);
    expect(out.map((c) => c.id)).toEqual(["new", "b", "a"]);
  });
  it("does not change the input", () => {
    const input = [at("01", 1, "a"), at("02", 0, "b")];
    sortForDisplay(input);
    expect(input.map((c) => c.id)).toEqual(["a", "b"]);
  });
});
