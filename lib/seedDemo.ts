// Pure helpers for scripts/seed.ts. No imports so Node can run them directly.

export interface DemoCafe {
  slug: string;
  name: string;
  address: string;
  city: string;
  lat: number;
  lng: number;
  openingHours: string;
  instagramHandle: string;
  descriptionHtml: string;
  photoCount: number;
}

export function buildDemoCafes(): DemoCafe[] {
  return [
    { slug: "demo-one", name: "[DEMO] Sample Cafe One", address: "1 Demo Street", city: "Quezon City", lat: 14.676, lng: 121.0437, openingHours: "8am–8pm", instagramHandle: "", descriptionHtml: "<p>Demo cafe for local testing only.</p>", photoCount: 5 },
    { slug: "demo-two", name: "[DEMO] Sample Cafe Two", address: "2 Demo Avenue", city: "Cebu City", lat: 10.3157, lng: 123.8854, openingHours: "9am–9pm", instagramHandle: "", descriptionHtml: "<p>Demo cafe for local testing only.</p>", photoCount: 3 },
    { slug: "demo-three", name: "[DEMO] Sample Cafe Three", address: "3 Demo Road", city: "Antipolo", lat: 14.5862, lng: 121.1758, openingHours: "7am–6pm", instagramHandle: "", descriptionHtml: "<p>Demo cafe for local testing only.</p>", photoCount: 1 },
  ];
}

const PALETTES = [["#036147", "#FF6000"], ["#722000", "#FFA794"], ["#1B1B1B", "#00AD7C"]];

export function demoPhotoSvg(name: string, index: number): string {
  const [a, b] = PALETTES[index % PALETTES.length];
  const safe = name.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1600" viewBox="0 0 900 1600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="900" height="1600" fill="url(#g)"/><text x="450" y="800" font-family="sans-serif" font-size="64" font-weight="700" fill="#ffffff" text-anchor="middle">${safe}</text><text x="450" y="880" font-family="sans-serif" font-size="40" fill="#ffffff" text-anchor="middle">DEMO photo ${index + 1}</text></svg>`;
}

/** Seeding writes data, so it only ever runs against a local database unless explicitly overridden. */
export function assertSafeSeedTarget(url: string | undefined, env: Record<string, string | undefined>): void {
  let host: string;
  try {
    host = new URL(url ?? "").hostname;
  } catch {
    throw new Error("Refusing to seed: NEXT_PUBLIC_SUPABASE_URL is missing or not a valid URL.");
  }
  if (host === "localhost" || host === "127.0.0.1") return;
  if (env.VERCEL_ENV === "production") throw new Error("Refusing to seed a non-local database on the production site.");
  if (env.ALLOW_REMOTE_SEED === "yes") return;
  throw new Error(`Refusing to seed ${host}: only localhost is allowed. Set ALLOW_REMOTE_SEED=yes only for a throwaway project, never the live one.`);
}
