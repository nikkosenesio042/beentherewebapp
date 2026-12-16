// Pure map-camera maths (Web Mercator), so the fly-over between two views can be tested without a browser.
export type LatLng = { lat: number; lng: number };
export type Camera = { center: LatLng; zoom: number };
export type Size = { width: number; height: number };
export type Padding = { top: number; right: number; bottom: number; left: number };

const TILE = 256;
const MIN_ZOOM = 5;
const MAX_ZOOM = 17;
const MAX_DIP = 5;

const worldX = (lng: number) => (lng + 180) / 360;
const worldY = (lat: number) => {
  const s = Math.sin((lat * Math.PI) / 180);
  return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI);
};
const lngOf = (x: number) => x * 360 - 180;
const latOf = (y: number) => (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The camera that fits all points inside the visible area (the map minus the covered padding). */
export function cameraForBounds(
  points: LatLng[],
  size: Size,
  pad: Padding,
  opts: { singleZoom?: number; minZoom?: number; maxZoom?: number } = {},
): Camera {
  const { singleZoom = 15, minZoom = MIN_ZOOM, maxZoom = MAX_ZOOM } = opts;
  const xs = points.map((p) => worldX(p.lng));
  const ys = points.map((p) => worldY(p.lat));
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const dx = maxX - minX;
  const dy = maxY - minY;
  const availW = Math.max(1, size.width - pad.left - pad.right);
  const availH = Math.max(1, size.height - pad.top - pad.bottom);
  const zoom =
    dx === 0 && dy === 0
      ? singleZoom
      : clamp(Math.min(dx > 0 ? Math.log2(availW / (TILE * dx)) : Infinity, dy > 0 ? Math.log2(availH / (TILE * dy)) : Infinity), minZoom, maxZoom);
  const world = TILE * 2 ** zoom;
  // The visible area's centre sits (left-right)/2 right of and (top-bottom)/2 below the map centre.
  const cx = (minX + maxX) / 2 - (pad.left - pad.right) / 2 / world;
  const cy = (minY + maxY) / 2 - (pad.top - pad.bottom) / 2 / world;
  return { center: { lat: latOf(cy), lng: lngOf(cx) }, zoom };
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** The camera `t` (0..1) of the way through a fly-over: glides, pulling back mid-flight when the target is off screen. */
export function cameraAt(from: Camera, to: Camera, t: number, size: Size): Camera {
  if (t <= 0) return from;
  if (t >= 1) return to;
  const e = ease(t);
  const [x0, y0, x1, y1] = [worldX(from.center.lng), worldY(from.center.lat), worldX(to.center.lng), worldY(to.center.lat)];
  const gap = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  const fit = gap === 0 ? Infinity : Math.min(Math.log2(size.width / (TILE * Math.abs(x1 - x0) || Infinity)), Math.log2(size.height / (TILE * Math.abs(y1 - y0) || Infinity))) - 0.3;
  const avg = (from.zoom + to.zoom) / 2;
  const dip = clamp(avg - fit, 0, MAX_DIP);
  return {
    center: { lat: latOf(y0 + (y1 - y0) * e), lng: lngOf(x0 + (x1 - x0) * e) },
    zoom: from.zoom + (to.zoom - from.zoom) * e - dip * Math.sin(Math.PI * e),
  };
}
