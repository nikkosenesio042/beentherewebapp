import { notFound } from "next/navigation";
import { CafeForm, type CafeFormInitial } from "@/components/admin/CafeForm";
import { requireAdmin } from "@/lib/admin";
import { cleanTags } from "@/lib/filters";
import type { CafeRow } from "@/lib/mappers";
import { createServerClient } from "@/lib/supabase/server";

export default async function EditCafe({ params }: PageProps<"/admin/cafes/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createServerClient();
  const { data } = await supabase.from("cafes").select("*, cafe_images(*)").eq("id", id).single();
  const row = data as CafeRow | null;
  if (!row) notFound();
  const images = [...(row.cafe_images ?? [])].sort((a, b) => a.position - b.position);
  const initial: CafeFormInitial = {
    id: row.id, slug: row.slug, name: row.name, address: row.address, city: row.city,
    lat: String(row.lat), lng: String(row.lng), openingHours: row.opening_hours, instagramHandle: row.instagram_handle,
    tiktokReelUrl: row.tiktok_reel_url ?? "", instagramReelUrl: row.instagram_reel_url ?? "", descriptionHtml: row.description_html,
    priceMin: row.price_min ? String(row.price_min) : "", priceMax: row.price_max ? String(row.price_max) : "", tags: cleanTags(row.tags),
    photos: images.map((i) => ({ path: i.path, width: i.width ?? 900, height: i.height ?? 1600 })),
    coverIndex: Math.max(0, images.findIndex((i) => i.is_cover)), published: row.status === "published",
  };
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-h1 text-green-500">Edit {row.name}</h1>
      <CafeForm initial={initial} />
    </div>
  );
}
