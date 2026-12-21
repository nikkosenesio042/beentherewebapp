// SAMPLE DATA for the front-end-first phase. Names, addresses and hours are taken from the
// supplied mockups; coordinates are approximate; photos are generated placeholders
// (scripts/make-sample-photos.mjs). Replaced by the Supabase data layer in Phase B.
import { cleanTags } from "./filters";
import type { Cafe, CafeImage, Comment, CommentStatus } from "./types";

export interface SampleSeed {
  slug: string;
  name: string;
  address: string;
  city: string;
  lat: number;
  lng: number;
  openingHours: string;
  instagramHandle: string;
  description: string;
  /** Sample reel links; a cafe without them shows no chips. */
  tiktokReelUrl?: string;
  instagramReelUrl?: string;
  /** Sample filter data so the filters can be tried in sample mode (previews). */
  priceMin?: number;
  priceMax?: number;
  tags?: string[];
  publishedAt: string | null;
  status: "draft" | "published";
}

export const sampleSeeds: SampleSeed[] = [
  {
    slug: "sanfo-coffee", name: "Sanfo Coffee", address: "32 Mayon St, Mandaluyong", city: "Mandaluyong",
    lat: 14.5836, lng: 121.0409, openingHours: "Mon-Thurs: 1PM-10PM | Fri-Sun: 1PM-11:30PM", instagramHandle: "@sanfokafe",
    description: "<p>A new hangout spot to check out in Mandaluyong! A chill spot to enjoy coffee and hang out.</p><p>Still in their soft opening, definitely worth checking out.</p>",
    tiktokReelUrl: "https://www.tiktok.com/@been.there.nz", instagramReelUrl: "https://www.instagram.com/been.there.nz/",
    priceMin: 300, priceMax: 400, tags: ["wifi", "sockets", "work-friendly", "air-conditioned", "non-smoking", "photos", "pastries", "tea-juice", "cash", "gcash"],
    publishedAt: "2026-12-10T10:00:00Z", status: "published",
  },
  {
    slug: "coze-coffee", name: "Coze Coffee", address: "4266 Emilio St, Poblacion, Makati City", city: "Makati",
    lat: 14.5654, lng: 121.0314, openingHours: "Mon-Sun: 10AM-10PM", instagramHandle: "@cozecoffee_",
    description: "<p>A cozy corner in Poblacion with a small but well-loved menu.</p><p>Go for the signature latte, stay for the playlist.</p>",
    tiktokReelUrl: "https://www.tiktok.com/@been.there.nz",
    priceMin: 400, priceMax: 550, tags: ["wifi", "quiet", "open-late", "air-conditioned", "pet-friendly", "dates", "photos", "specialty-coffee", "brunch", "gcash", "card"],
    publishedAt: "2026-12-03T10:00:00Z", status: "published",
  },
  {
    slug: "foam-coffee", name: "Foam Coffee", address: "Malate, Manila", city: "Manila",
    lat: 14.5666, lng: 120.9915, openingHours: "Mon-Thurs: 1PM-11:30PM | Fri-Sun: 1PM-11:30PM", instagramHandle: "@foamcoffee",
    description: "<p>Late-night coffee in Malate. Great for catching up after dinner.</p>",
    priceMin: 200, priceMax: 350, tags: ["wifi", "sockets", "open-late", "non-smoking", "groups"],
    publishedAt: "2026-11-25T10:00:00Z", status: "published",
  },
  {
    slug: "roadrunner-coffee", name: "Roadrunner Coffee", address: "6th Road, Guadalupe Viejo, Makati City", city: "Makati",
    lat: 14.562, lng: 121.046, openingHours: "Mon-Sun: 8AM-9PM", instagramHandle: "@roadrunnercoffee.ph",
    description: "<p>Easy to miss, easy to love. Strong brews and good pastries.</p>",
    priceMin: 500, priceMax: 750, tags: ["sockets", "work-friendly", "quiet", "air-conditioned", "parking", "groups", "event-place", "full-meals", "cash", "card"],
    publishedAt: "2026-11-15T10:00:00Z", status: "published",
  },
  {
    slug: "supernormal-world", name: "Supernormal World", address: "115 Wilson St, San Juan", city: "San Juan",
    lat: 14.6019, lng: 121.0355, openingHours: "Mon-Sun: 10AM-10PM", instagramHandle: "@supernormalworld",
    description: "<p>Quirky space, serious coffee.</p>",
    priceMin: 700, priceMax: 1100, tags: ["open-24h", "open-late", "smoking-area", "pet-friendly", "groups", "dates", "photos", "full-meals", "vegetarian", "cash", "gcash", "maya"],
    publishedAt: "2026-11-05T10:00:00Z", status: "published",
  },
  {
    slug: "hillside-brew", name: "Hillside Brew", address: "Sumulong Highway, Antipolo", city: "Antipolo",
    lat: 14.5863, lng: 121.1758, openingHours: "Mon-Sun: 9AM-8PM", instagramHandle: "@hillsidebrew",
    description: "<p>A view of the city and a good iced americano. Worth the drive up.</p>",
    priceMin: 1000, priceMax: 1500, tags: ["wifi", "parking", "pet-friendly", "groups", "photos"],
    publishedAt: "2026-10-20T10:00:00Z", status: "published",
  },
  {
    slug: "draft-cafe-hidden", name: "Draft Cafe (hidden)", address: "Nowhere St, Quezon City", city: "Quezon City",
    lat: 14.676, lng: 121.0437, openingHours: "Mon-Sun: 10AM-10PM", instagramHandle: "@draftcafe",
    description: "<p>Not published yet. Must never appear on the public site.</p>",
    publishedAt: null, status: "draft",
  },
];

export const SAMPLE_PHOTOS_PER_CAFE = 5;

function imagesFor(slug: string): CafeImage[] {
  return Array.from({ length: SAMPLE_PHOTOS_PER_CAFE }, (_, i) => ({
    id: `${slug}-img-${i + 1}`,
    url: `/sample/${slug}-${i + 1}.svg`,
    position: i,
    width: 900,
    height: 1600,
    isCover: i === 0,
  }));
}

export const fixtureCafes: Cafe[] = sampleSeeds.map((s) => {
  const images = imagesFor(s.slug);
  return {
    id: `cafe-${s.slug}`,
    slug: s.slug,
    name: s.name,
    address: s.address,
    city: s.city,
    lat: s.lat,
    lng: s.lng,
    openingHours: s.openingHours,
    instagramHandle: s.instagramHandle,
    tiktokReelUrl: s.tiktokReelUrl ?? null,
    instagramReelUrl: s.instagramReelUrl ?? null,
    sortOrder: null,
    priceMin: s.priceMin ?? null,
    priceMax: s.priceMax ?? null,
    tags: cleanTags(s.tags),
    descriptionHtml: s.description,
    images,
    coverImageUrl: images[0].url,
    coverThumbUrl: images[0].url,
    status: s.status,
    publishedAt: s.publishedAt,
  };
});

export interface FixtureComment extends Comment {
  status: CommentStatus;
}

export const fixtureComments: FixtureComment[] = [
  { id: "c1", cafeId: "cafe-sanfo-coffee", nickname: "Anonymous1", body: "Loved the cold brew here! Thanks for the rec.", createdAt: "2026-12-11T08:00:00Z", status: "approved" },
  { id: "c2", cafeId: "cafe-sanfo-coffee", nickname: "Anonymous2", body: "Going this weekend, see you there!", createdAt: "2026-12-12T09:30:00Z", status: "approved" },
  { id: "c3", cafeId: "cafe-sanfo-coffee", nickname: "Spammer", body: "Buy followers now", createdAt: "2026-12-12T10:00:00Z", status: "pending" },
  { id: "c4", cafeId: "cafe-coze-coffee", nickname: "Kape Lover", body: "Their latte is so good.", createdAt: "2026-12-05T08:00:00Z", status: "approved" },
];
