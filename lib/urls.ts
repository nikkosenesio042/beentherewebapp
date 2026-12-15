export function directionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

export function instagramUrl(handle: string): string {
  const clean = handle.trim().replace(/^@/, "");
  return `https://www.instagram.com/${encodeURIComponent(clean)}/`;
}

/** Nik & Zel's handle on Instagram and TikTok. */
export const SOCIAL_HANDLE = "been.there.nz";

export function tiktokUrl(handle: string): string {
  const clean = handle.trim().replace(/^@/, "");
  return `https://www.tiktok.com/@${encodeURIComponent(clean)}`;
}
