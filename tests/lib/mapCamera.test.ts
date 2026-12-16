import { describe, expect, it } from "vitest";
import { cameraAt, cameraForBounds, type Camera } from "@/lib/mapCamera";

const size = { width: 1000, height: 1000 };
const none = { top: 0, right: 0, bottom: 0, left: 0 };
const worldX = (lng: number) => (lng + 180) / 360;

describe("cameraForBounds", () => {
  it("centres between the points and zooms so they just fit", () => {
    const cam = cameraForBounds([{ lat: 14.5, lng: 120 }, { lat: 14.5, lng: 122 }], size, none);
    expect(cam.center.lng).toBeCloseTo(121, 5);
    expect(cam.center.lat).toBeCloseTo(14.5, 5);
    const span = worldX(122) - worldX(120);
    expect(cam.zoom).toBeCloseTo(Math.log2(1000 / (256 * span)), 5);
  });
  it("uses the single-cafe zoom for one point and for identical points", () => {
    expect(cameraForBounds([{ lat: 14.6, lng: 121 }], size, none).zoom).toBe(15);
    expect(cameraForBounds([{ lat: 14.6, lng: 121 }, { lat: 14.6, lng: 121 }], size, none, { singleZoom: 14 }).zoom).toBe(14);
  });
  it("keeps the zoom between the minimum and maximum", () => {
    const close = cameraForBounds([{ lat: 14.6, lng: 121 }, { lat: 14.6001, lng: 121.0001 }], size, none);
    expect(close.zoom).toBe(17);
    const wide = cameraForBounds([{ lat: 5, lng: 117 }, { lat: 20, lng: 126 }], { width: 300, height: 300 }, none);
    expect(wide.zoom).toBe(5);
  });
  it("leaves room for the sidebar: the map centre moves away from the covered side", () => {
    const pts = [{ lat: 14.5, lng: 120 }, { lat: 14.5, lng: 122 }];
    const plain = cameraForBounds(pts, size, none);
    const withSidebar = cameraForBounds(pts, size, { top: 0, right: 0, bottom: 0, left: 400 });
    expect(withSidebar.center.lng).toBeLessThan(plain.center.lng);
    expect(withSidebar.zoom).toBeLessThan(plain.zoom);
  });
  it("leaves room for the phone sheet: the map centre moves down (south) of the pins", () => {
    const pts = [{ lat: 14.4, lng: 121 }, { lat: 14.6, lng: 121 }];
    const plain = cameraForBounds(pts, size, none);
    const withSheet = cameraForBounds(pts, size, { top: 0, right: 0, bottom: 400, left: 0 });
    expect(withSheet.center.lat).toBeLessThan(plain.center.lat);
  });
});

describe("cameraAt (the fly-over between two views)", () => {
  const near: Camera = { center: { lat: 14.55, lng: 121.0 }, zoom: 13 };
  const far: Camera = { center: { lat: 14.6, lng: 121.18 }, zoom: 13 };
  it("starts exactly at the first view and ends exactly at the second", () => {
    expect(cameraAt(near, far, 0, size)).toEqual(near);
    const end = cameraAt(near, far, 1, size);
    expect(end.center.lat).toBeCloseTo(far.center.lat, 9);
    expect(end.center.lng).toBeCloseTo(far.center.lng, 9);
    expect(end.zoom).toBeCloseTo(far.zoom, 9);
  });
  it("moves steadily toward the target", () => {
    let last = -Infinity;
    for (let t = 0; t <= 1.0001; t += 0.1) {
      const c = cameraAt(near, far, Math.min(t, 1), size);
      expect(c.center.lng).toBeGreaterThanOrEqual(last - 1e-12);
      last = c.center.lng;
    }
  });
  it("pulls back (zooms out) mid-flight when the destination is far off screen, then zooms in again", () => {
    const mid = cameraAt(near, far, 0.5, size);
    expect(mid.zoom).toBeLessThan(13);
    expect(cameraAt(near, far, 0.95, size).zoom).toBeGreaterThan(mid.zoom);
  });
  it("does not zoom out for a short hop on screen", () => {
    const a: Camera = { center: { lat: 14.55, lng: 121.0 }, zoom: 13 };
    const b: Camera = { center: { lat: 14.5501, lng: 121.0001 }, zoom: 13 };
    expect(cameraAt(a, b, 0.5, size).zoom).toBeCloseTo(13, 3);
  });
});
