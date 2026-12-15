import { describe, expect, it } from "vitest";
import { projectPins } from "@/lib/geo";
import { makeCafe } from "../helpers";

describe("projectPins (placeholder map positions, percent of the map box)", () => {
  it("returns nothing for no cafes", () => {
    expect(projectPins([])).toEqual({});
  });
  it("centres a single cafe", () => {
    const c = makeCafe();
    expect(projectPins([c])[c.id]).toEqual({ x: 50, y: 50 });
  });
  it("puts north above south and east right of west, inside a 10-90 padded box", () => {
    const nw = makeCafe({ lat: 14.7, lng: 120.9 });
    const se = makeCafe({ lat: 14.5, lng: 121.2 });
    const p = projectPins([nw, se]);
    expect(p[nw.id].y).toBeLessThan(p[se.id].y);
    expect(p[nw.id].x).toBeLessThan(p[se.id].x);
    for (const pos of Object.values(p)) {
      expect(pos.x).toBeGreaterThanOrEqual(10);
      expect(pos.x).toBeLessThanOrEqual(90);
      expect(pos.y).toBeGreaterThanOrEqual(10);
      expect(pos.y).toBeLessThanOrEqual(90);
    }
  });
  it("handles cafes sharing one coordinate without dividing by zero", () => {
    const a = makeCafe({ lat: 14.5, lng: 121 });
    const b = makeCafe({ lat: 14.5, lng: 121 });
    const p = projectPins([a, b]);
    expect(Number.isFinite(p[a.id].x) && Number.isFinite(p[b.id].y)).toBe(true);
  });
});
