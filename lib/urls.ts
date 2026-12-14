export function directionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

export function instagramUrl(handle: string): string {
  const clean = handle.trim().replace(/^@/, "");
  return `https://www.instagram.com/${encodeURIComponent(clean)}/`;
}
