import type { Cafe } from "@/lib/types";

let n = 0;
export function makeCafe(over: Partial<Cafe> = {}): Cafe {
  n += 1;
  return {
    id: `id-${n}`,
    slug: `cafe-${n}`,
    name: `Cafe ${n}`,
    address: `${n} Sample St`,
    city: "Makati",
    lat: 14.55,
    lng: 121.02,
    openingHours: "Mon-Sun: 10AM-10PM",
    instagramHandle: `@cafe${n}`,
    tiktokReelUrl: null,
    instagramReelUrl: null,
    sortOrder: null,
    priceMin: null,
    priceMax: null,
    tags: [],
    descriptionHtml: "<p>Sample</p>",
    images: [],
    coverImageUrl: "/sample/x.svg",
    coverThumbUrl: "/sample/x-thumb.svg",
    status: "published",
    publishedAt: "2026-01-01T00:00:00Z",
    ...over,
  };
}
