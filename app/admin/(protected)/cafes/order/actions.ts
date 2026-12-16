"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { createServerClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Saves the order of the published cafes: `ids[0]` is shown first on the site. */
export async function saveCafeOrder(ids: string[]): Promise<void> {
  await requireAdmin();
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 1000) throw new Error("Nothing to save.");
  if (!ids.every((id) => typeof id === "string" && UUID.test(id)) || new Set(ids).size !== ids.length) throw new Error("Invalid order.");
  const supabase = await createServerClient();
  for (const [position, id] of ids.entries()) {
    const { error } = await supabase.from("cafes").update({ sort_order: position }).eq("id", id);
    if (error) throw new Error("Could not save the order.");
  }
  revalidateTag("cafes", "max");
  revalidatePath("/");
}
