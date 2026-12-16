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

const REEL_HOSTS = { tiktok: ["tiktok.com"], instagram: ["instagram.com", "instagr.am"] } as const;

/**
 * A reel link that is safe to show, or null. Only https links on the platform's own domain
 * (or a subdomain such as vm.tiktok.com) pass: no scripts, no plain http, no look-alike addresses.
 */
export function reelLink(url: string | null | undefined, platform: keyof typeof REEL_HOSTS): string | null {
  const raw = url?.trim();
  if (!raw) return null;
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || u.username || u.password) return null;
  const host = u.hostname.toLowerCase();
  return REEL_HOSTS[platform].some((d) => host === d || host.endsWith(`.${d}`)) ? u.href : null;
}

/** The cafe slug when the visitor is on `/cafe/<slug>`, otherwise null (used to point the map at the open cafe). */
export function selectedSlugFromPath(pathname: string | null | undefined): string | null {
  const match = /^\/cafe\/([^/]+)\/?$/.exec(pathname ?? "");
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}
