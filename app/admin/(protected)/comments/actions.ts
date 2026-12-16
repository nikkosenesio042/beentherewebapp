"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { createServerClient } from "@/lib/supabase/server";

async function refresh(supabase: Awaited<ReturnType<typeof createServerClient>>, id: string) {
  const { data } = await supabase.from("comments").select("cafe_id").eq("id", id);
  const cafeId = (data as { cafe_id: string }[] | null)?.[0]?.cafe_id;
  if (!cafeId) return;
  revalidateTag("comments", "max");
  revalidateTag(`comments-${cafeId}`, "max");
  const { data: cafe } = await supabase.from("cafes").select("slug").eq("id", cafeId);
  const slug = (cafe as { slug: string }[] | null)?.[0]?.slug;
  if (slug) revalidatePath(`/cafe/${slug}`);
}

// Runs as the signed-in admin, so the database's own admin-only rules back up requireAdmin().
export async function setCommentStatus(id: string, status: "approved" | "rejected"): Promise<void> {
  await requireAdmin();
  if (status !== "approved" && status !== "rejected") throw new Error("Invalid status.");
  const supabase = await createServerClient();
  const { error } = await supabase.from("comments").update({ status }).eq("id", id);
  if (error) throw new Error("Could not update the comment.");
  await refresh(supabase, id);
}

export async function deleteComment(id: string): Promise<void> {
  await requireAdmin();
  const supabase = await createServerClient();
  // Look up the cafe first: after the delete the row is gone.
  const { data } = await supabase.from("comments").select("cafe_id").eq("id", id);
  const { error } = await supabase.from("comments").delete().eq("id", id);
  if (error) throw new Error("Could not delete the comment.");
  const cafeId = (data as { cafe_id: string }[] | null)?.[0]?.cafe_id;
  if (cafeId) {
    revalidateTag("comments", "max");
    revalidateTag(`comments-${cafeId}`, "max");
    const { data: cafe } = await supabase.from("cafes").select("slug").eq("id", cafeId);
    const slug = (cafe as { slug: string }[] | null)?.[0]?.slug;
    if (slug) revalidatePath(`/cafe/${slug}`);
  }
}
