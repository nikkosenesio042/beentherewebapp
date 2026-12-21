/**
 * Uploaded photos: the long edge is shrunk to this (a 1080x1920 reel frame becomes 810x1440, sharp on a phone
 * screen), at a quality that is hard to tell from the original but a good deal lighter to download.
 */
export const UPLOAD_MAX_EDGE = 1440;
export const UPLOAD_QUALITY = 0.75;
/** Each photo also gets a small copy (long edge 400px) for the list cards and map pins, so a visit does not download 38 full-size photos. */
export const THUMB_MAX_EDGE = 400;
export const THUMB_QUALITY = 0.7;
/** `abc.webp` -> `abc.thumb.webp`. Photos uploaded before small copies existed have none; the page then falls back to the full photo. */
export function thumbPath(path: string): string {
  return path.replace(/\.webp$/, ".thumb.webp");
}
/** Every photo gets a one-of-a-kind file name and never changes, so browsers may keep it for a year. */
export const PHOTO_CACHE_SECONDS = "31536000";

export function targetSize(w: number, h: number, maxEdge = UPLOAD_MAX_EDGE): { width: number; height: number } {
  const longEdge = Math.max(w, h);
  if (longEdge <= maxEdge) return { width: w, height: h };
  const scale = maxEdge / longEdge;
  return { width: Math.round(w * scale), height: Math.round(h * scale) };
}

export function reorder<T>(items: T[], from: number, to: number): T[] {
  const out = [...items];
  const inRange = (i: number) => Number.isInteger(i) && i >= 0 && i < out.length;
  if (!inRange(from) || !inRange(to)) return out;
  const [moved] = out.splice(from, 1);
  out.splice(to, 0, moved);
  return out;
}
