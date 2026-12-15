import type { Cafe } from "./types";

/** Positions (percent of a box) for the placeholder map: fitted to the cafes with a 10% margin. */
export function projectPins(cafes: Cafe[]): Record<string, { x: number; y: number }> {
  if (cafes.length === 0) return {};
  const lats = cafes.map((c) => c.lat);
  const lngs = cafes.map((c) => c.lng);
  const [minLat, maxLat] = [Math.min(...lats), Math.max(...lats)];
  const [minLng, maxLng] = [Math.min(...lngs), Math.max(...lngs)];
  const scale = (v: number, min: number, max: number) => (max === min ? 50 : 10 + ((v - min) / (max - min)) * 80);
  const out: Record<string, { x: number; y: number }> = {};
  for (const c of cafes) {
    out[c.id] = { x: scale(c.lng, minLng, maxLng), y: 90 - (scale(c.lat, minLat, maxLat) - 10) };
  }
  return out;
}
