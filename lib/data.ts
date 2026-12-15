// Phase A: fixture-backed. Phase B (Task 3) swaps the bodies for Supabase queries; signatures stay.
import { sortNewestFirst } from "./cafes";
import { fixtureCafes, fixtureComments } from "./fixtures";
import type { Cafe, Comment } from "./types";

export async function getPublishedCafes(): Promise<Cafe[]> {
  return sortNewestFirst(fixtureCafes.filter((c) => c.status === "published"));
}

export async function getCafeBySlug(slug: string): Promise<Cafe | null> {
  return fixtureCafes.find((c) => c.slug === slug && c.status === "published") ?? null;
}

export async function getApprovedComments(cafeId: string): Promise<Comment[]> {
  return fixtureComments
    .filter((c) => c.cafeId === cafeId && c.status === "approved")
    .map((c) => ({ id: c.id, cafeId: c.cafeId, nickname: c.nickname, body: c.body, createdAt: c.createdAt }));
}
