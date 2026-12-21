import { thumbPath } from "./images";
import { cleanTags } from "./filters";
import type { Cafe, CafeImage, Comment } from "./types";

export const FALLBACK_COVER = "/brand/avatar.png";
const DEFAULT_W = 900;
const DEFAULT_H = 1600;

export interface ImageRow { id: string; path: string; position: number; width: number | null; height: number | null; is_cover: boolean }
export interface CafeRow {
  id: string; slug: string; name: string; address: string; city: string; lat: number; lng: number;
  opening_hours: string; instagram_handle: string; description_html: string;
  tiktok_reel_url?: string | null; instagram_reel_url?: string | null; sort_order?: number | null;
  price_per_person?: number | null; price_min?: number | null; price_max?: number | null; tags?: string[] | null;
  status: "draft" | "published"; published_at: string | null; cafe_images: ImageRow[] | null;
}
export interface CommentRow { id: string; cafe_id: string; nickname: string; body: string; status: string; ip_hash?: string | null; created_at: string }

export function publicImageUrl(base: string, path: string): string {
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/cafe-images/${encoded}`;
}

export function rowToCafe(row: CafeRow, supabaseUrl: string): Cafe {
  const rows = [...(row.cafe_images ?? [])].sort((a, b) => a.position - b.position);
  const images: CafeImage[] = rows
    .map((i) => ({
      id: i.id, url: publicImageUrl(supabaseUrl, i.path), position: i.position,
      width: i.width || DEFAULT_W, height: i.height || DEFAULT_H, isCover: i.is_cover,
    }));
  const cover = images.find((i) => i.isCover) ?? images[0];
  const coverRow = rows.find((i) => i.is_cover) ?? rows[0];
  return {
    id: row.id, slug: row.slug, name: row.name, address: row.address, city: row.city, lat: row.lat, lng: row.lng,
    openingHours: row.opening_hours, instagramHandle: row.instagram_handle, descriptionHtml: row.description_html,
    tiktokReelUrl: row.tiktok_reel_url || null, instagramReelUrl: row.instagram_reel_url || null, sortOrder: row.sort_order ?? null,
    priceMin: row.price_min ?? row.price_per_person ?? null, priceMax: row.price_max ?? row.price_per_person ?? null, tags: cleanTags(row.tags),
    images, coverImageUrl: cover?.url ?? FALLBACK_COVER,
    coverThumbUrl: coverRow ? publicImageUrl(supabaseUrl, thumbPath(coverRow.path)) : FALLBACK_COVER, status: row.status, publishedAt: row.published_at,
  };
}

export function rowToComment(row: CommentRow): Comment {
  return { id: row.id, cafeId: row.cafe_id, nickname: row.nickname, body: row.body, createdAt: row.created_at };
}
