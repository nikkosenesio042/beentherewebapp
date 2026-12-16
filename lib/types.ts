export type CommentStatus = "pending" | "approved" | "rejected";

export interface CafeImage {
  id: string;
  url: string;
  position: number;
  width: number;
  height: number;
  isCover: boolean;
}

export interface Cafe {
  id: string;
  slug: string;
  name: string;
  address: string;
  city: string;
  lat: number;
  lng: number;
  openingHours: string;
  instagramHandle: string;
  /** Optional links to the cafe's reel on each platform (shown as chips on the photos). */
  tiktokReelUrl: string | null;
  instagramReelUrl: string | null;
  /** Position the owners gave this cafe in the list (0 = first). null = never arranged: shown first, newest first. */
  sortOrder: number | null;
  descriptionHtml: string;
  images: CafeImage[];
  coverImageUrl: string;
  status: "draft" | "published";
  publishedAt: string | null;
}

export interface Comment {
  id: string;
  cafeId: string;
  nickname: string;
  body: string;
  createdAt: string;
}
