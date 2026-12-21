"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { slugify, uniqueSlug } from "@/lib/cafes";
import { MIN_PHOTOS_TO_PUBLISH, validateCafeInput, type CafeInput } from "@/lib/cafeInput";
import { sanitizeDescription } from "@/lib/sanitize";
import { thumbPath } from "@/lib/images";
import { createServerClient } from "@/lib/supabase/server";

function refresh(slugs: string[]) {
  revalidateTag("cafes", "max");
  for (const s of slugs) revalidateTag(`cafe-${s}`, "max");
  revalidatePath("/");
  for (const s of slugs) revalidatePath(`/cafe/${s}`);
}

// Writes use the signed-in admin's own session, so the database's row-level rules are a second lock behind requireAdmin().
export async function saveCafe(input: CafeInput): Promise<{ id: string; slug: string }> {
  await requireAdmin();
  const checked = validateCafeInput(input);
  if (!checked.ok) throw new Error("Please fix the highlighted fields.");
  const v = checked.value;
  const supabase = await createServerClient();

  const { data: all } = await supabase.from("cafes").select("id, slug, status");
  const rows = (all ?? []) as { id: string; slug: string; status?: string }[];
  const existing = v.id ? rows.find((r) => r.id === v.id) : undefined;
  if (v.id && !existing) throw new Error("That cafe no longer exists.");
  if (existing?.status === "published" && v.images.length < MIN_PHOTOS_TO_PUBLISH) {
    throw new Error("A published cafe needs at least one photo. Unpublish it first to remove them all.");
  }
  const others = rows.filter((r) => r.id !== v.id).map((r) => r.slug);
  const wanted = v.slug?.trim() ? slugify(v.slug) : existing ? existing.slug : slugify(v.name);
  const slug = existing && wanted === existing.slug ? wanted : uniqueSlug(wanted || "cafe", others);

  const fields = {
    slug, name: v.name, address: v.address, city: v.city, lat: v.lat, lng: v.lng,
    opening_hours: v.openingHours, instagram_handle: v.instagramHandle,
    tiktok_reel_url: v.tiktokReelUrl, instagram_reel_url: v.instagramReelUrl,
    price_min: v.priceMin, price_max: v.priceMax, tags: v.tags,
    description_html: sanitizeDescription(v.descriptionHtml),
  };

  let id = existing?.id;
  if (id) {
    const { error } = await supabase.from("cafes").update(fields).eq("id", id);
    if (error) throw new Error("Could not save the cafe. Please try again.");
  } else {
    const { data, error } = await supabase.from("cafes").insert(fields).select("id").single();
    if (error || !data) throw new Error("Could not save the cafe. Please try again.");
    id = (data as { id: string }).id;
  }

  // Replace the photo rows (cover is unique per cafe, so clear first).
  const { data: old } = await supabase.from("cafe_images").select("path").eq("cafe_id", id);
  await supabase.from("cafe_images").delete().eq("cafe_id", id);
  const { error: imgError } = v.images.length
    ? await supabase.from("cafe_images").insert(
        v.images.map((img, i) => ({ cafe_id: id, path: img.path, width: img.width, height: img.height, position: i, is_cover: i === v.coverIndex })),
      )
    : { error: null };
  if (imgError) throw new Error("The cafe was saved but its photos could not be. Please save again.");

  // Tidy storage: drop files that are no longer used (best effort).
  const keep = new Set(v.images.map((i) => i.path));
  const unused = ((old ?? []) as { path: string }[]).map((o) => o.path).filter((p) => !keep.has(p));
  if (unused.length) await supabase.storage.from("cafe-images").remove(unused.flatMap((p) => [p, thumbPath(p)]));

  refresh(existing && existing.slug !== slug ? [existing.slug, slug] : [slug]);
  return { id: id!, slug };
}

export async function setPublished(id: string, published: boolean): Promise<void> {
  await requireAdmin();
  const supabase = await createServerClient();
  if (published) {
    const { data: photos } = await supabase.from("cafe_images").select("path").eq("cafe_id", id);
    if (!photos || photos.length < MIN_PHOTOS_TO_PUBLISH) throw new Error("Add at least one photo before publishing.");
  }
  // published_at is stamped by the database the first time a cafe goes live and is never touched here.
  const { error } = await supabase.from("cafes").update({ status: published ? "published" : "draft" }).eq("id", id);
  if (error) throw new Error("Could not change the status. Please try again.");
  const { data } = await supabase.from("cafes").select("slug").eq("id", id);
  refresh(((data ?? []) as { slug: string }[]).map((r) => r.slug));
}

export async function deleteCafe(id: string): Promise<void> {
  await requireAdmin();
  const supabase = await createServerClient();
  const { data: cafe } = await supabase.from("cafes").select("slug").eq("id", id);
  const { data: imgs } = await supabase.from("cafe_images").select("path").eq("cafe_id", id);
  const { error } = await supabase.from("cafes").delete().eq("id", id);
  if (error) throw new Error("Could not delete the cafe. Please try again.");
  const paths = ((imgs ?? []) as { path: string }[]).map((i) => i.path);
  if (paths.length) await supabase.storage.from("cafe-images").remove(paths.flatMap((p) => [p, thumbPath(p)]));
  refresh(((cafe ?? []) as { slug: string }[]).map((r) => r.slug));
}

const MAX_BULK = 5;

function checkIds(ids: string[]) {
  if (!Array.isArray(ids) || ids.length === 0) throw new Error("Choose at least one cafe.");
  if (ids.length > MAX_BULK) throw new Error(`Choose up to ${MAX_BULK} cafes at a time.`);
  if (!ids.every((id) => typeof id === "string" && id.length > 0) || new Set(ids).size !== ids.length) throw new Error("Invalid selection.");
}

/** Publishes several draft cafes at once (at most 5, so the site's first load stays light). All or nothing: every cafe needs a photo. */
export async function publishCafes(ids: string[]): Promise<void> {
  await requireAdmin();
  checkIds(ids);
  const supabase = await createServerClient();

  // Check everything first so a bad pick leaves the others untouched.
  const slugs: string[] = [];
  for (const id of ids) {
    const { data: cafe } = await supabase.from("cafes").select("slug").eq("id", id);
    const slug = (cafe as { slug: string }[] | null)?.[0]?.slug;
    if (!slug) throw new Error("One of the cafes no longer exists.");
    const { data: photos } = await supabase.from("cafe_images").select("path").eq("cafe_id", id);
    if (!photos || photos.length < MIN_PHOTOS_TO_PUBLISH) throw new Error("Every cafe needs at least one photo before it can be published.");
    slugs.push(slug);
  }
  for (const id of ids) {
    const { error } = await supabase.from("cafes").update({ status: "published" }).eq("id", id);
    if (error) throw new Error("Could not publish. Please try again.");
  }
  refresh(slugs);
}

/** Takes several cafes off the site at once (back to draft; nothing is deleted). All or nothing. */
export async function unpublishCafes(ids: string[]): Promise<void> {
  await requireAdmin();
  checkIds(ids);
  const supabase = await createServerClient();
  const slugs: string[] = [];
  for (const id of ids) {
    const { data: cafe } = await supabase.from("cafes").select("slug").eq("id", id);
    const slug = (cafe as { slug: string }[] | null)?.[0]?.slug;
    if (!slug) throw new Error("One of the cafes no longer exists.");
    slugs.push(slug);
  }
  for (const id of ids) {
    const { error } = await supabase.from("cafes").update({ status: "draft" }).eq("id", id);
    if (error) throw new Error("Could not unpublish. Please try again.");
  }
  refresh(slugs);
}
