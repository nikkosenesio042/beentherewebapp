import type { Cafe } from "./types";

const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function slugify(name: string): string {
  return fold(name)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function uniqueSlug(base: string, taken: string[]): string {
  if (!taken.includes(base)) return base;
  let n = 2;
  while (taken.includes(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

const time = (c: Cafe) => (c.publishedAt ? Date.parse(c.publishedAt) : -Infinity);

export function sortNewestFirst(cafes: Cafe[]): Cafe[] {
  return [...cafes].sort((a, b) => time(b) - time(a));
}

export function citiesOf(cafes: Cafe[]): string[] {
  const seen = new Set<string>();
  for (const c of sortNewestFirst(cafes)) seen.add(c.city);
  return [...seen];
}

export function filterCafes(cafes: Cafe[], q: { query: string; city: string | null }): Cafe[] {
  const query = fold(q.query.trim());
  return cafes.filter((c) => {
    if (q.city !== null && c.city !== q.city) return false;
    if (!query) return true;
    return [c.name, c.address, c.city].some((field) => fold(field).includes(query));
  });
}

export function pinBorders(cafes: Cafe[]): Record<string, "orange" | "green"> {
  const ascending = [...cafes].sort((a, b) => time(a) - time(b));
  const out: Record<string, "orange" | "green"> = {};
  ascending.forEach((c, i) => {
    out[c.id] = i % 2 === 0 ? "orange" : "green";
  });
  return out;
}
