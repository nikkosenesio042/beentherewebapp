import { cacheLife, cacheTag } from "next/cache";
import { sortForDisplay } from "./cafes";
import { fixtureCafes, fixtureComments } from "./fixtures";
import { rowToCafe, rowToComment, type CafeRow, type CommentRow } from "./mappers";
import { isSupabaseConfigured } from "./supabase/config";
import { createPublicClient } from "./supabase/public";
import type { Cafe, Comment } from "./types";

// Without Supabase settings the site shows built-in sample cafes ("sample mode"), so previews keep working.
// Production must never run in sample mode: on the production deployment, missing Supabase settings stop the page
// (and the build) with an error instead of quietly showing fake cafes to real visitors.
function shouldUseSampleData(): boolean {
  if (isSupabaseConfigured()) return false;
  if (process.env.VERCEL_ENV === "production") {
    throw new Error("Supabase is not configured on the production site: refusing to show sample cafes. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in Vercel.");
  }
  return true;
}

export async function getPublishedCafes(): Promise<Cafe[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("cafes");
  if (shouldUseSampleData()) return sortForDisplay(fixtureCafes.filter((c) => c.status === "published"));
  const { data, error } = await createPublicClient()
    .from("cafes")
    .select("*, cafe_images(*)")
    .eq("status", "published")
    .order("published_at", { ascending: false });
  if (error) throw new Error(`Could not load cafes: ${error.message}`);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  return sortForDisplay(((data ?? []) as CafeRow[]).map((r) => rowToCafe(r, url)));
}

export async function getCafeBySlug(slug: string): Promise<Cafe | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("cafes", `cafe-${slug}`);
  if (shouldUseSampleData()) return fixtureCafes.find((c) => c.slug === slug && c.status === "published") ?? null;
  const { data, error } = await createPublicClient()
    .from("cafes")
    .select("*, cafe_images(*)")
    .eq("status", "published")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`Could not load cafe: ${error.message}`);
  return data ? rowToCafe(data as CafeRow, process.env.NEXT_PUBLIC_SUPABASE_URL!) : null;
}

export async function getApprovedComments(cafeId: string): Promise<Comment[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("comments", `comments-${cafeId}`);
  if (shouldUseSampleData()) {
    return fixtureComments
      .filter((c) => c.cafeId === cafeId && c.status === "approved")
      .map((c) => ({ id: c.id, cafeId: c.cafeId, nickname: c.nickname, body: c.body, createdAt: c.createdAt }));
  }
  const { data, error } = await createPublicClient()
    .from("comments")
    .select("id, cafe_id, nickname, body, status, created_at")
    .eq("cafe_id", cafeId)
    .eq("status", "approved")
    .order("created_at", { ascending: true });
  if (error) throw new Error(`Could not load comments: ${error.message}`);
  return ((data ?? []) as CommentRow[]).map(rowToComment);
}
