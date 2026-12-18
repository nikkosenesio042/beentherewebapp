/**
 * Uploaded photos: the long edge is shrunk to this (a 1080x1920 reel frame becomes 810x1440, sharp on a phone
 * screen), at a quality that is hard to tell from the original but a good deal lighter to download.
 */
export const UPLOAD_MAX_EDGE = 1440;
export const UPLOAD_QUALITY = 0.75;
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
