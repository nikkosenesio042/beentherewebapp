export function targetSize(w: number, h: number, maxEdge = 1600): { width: number; height: number } {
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
