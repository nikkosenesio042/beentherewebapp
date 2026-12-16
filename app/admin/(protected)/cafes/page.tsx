import Link from "next/link";
import { CafeList } from "@/components/admin/CafeList";
import { requireAdmin } from "@/lib/admin";
import { rowToCafe, type CafeRow } from "@/lib/mappers";
import { createServerClient } from "@/lib/supabase/server";

export default async function AdminCafes() {
  await requireAdmin();
  const supabase = await createServerClient();
  const { data, error } = await supabase.from("cafes").select("*, cafe_images(*)").order("created_at", { ascending: false });
  if (error) throw new Error("Could not load cafes.");
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const cafes = ((data ?? []) as CafeRow[]).map((r) => rowToCafe(r, base));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-h1 text-green-500">Cafes</h1>
        <div className="flex gap-2">
          <Link href="/admin/cafes/order" className="inline-flex h-12 items-center rounded-full border border-neutral-500 bg-white px-6 text-button text-neutral-800">Arrange order</Link>
          <Link href="/admin/cafes/new" className="inline-flex h-12 items-center rounded-full bg-orange-500 px-6 text-button text-white">Add a cafe</Link>
        </div>
      </div>
      {cafes.length === 0 ? (
        <p className="text-body text-neutral-800">No cafes yet. Add your first one.</p>
      ) : (
        <CafeList
          items={cafes.map((c) => ({ id: c.id, name: c.name, city: c.city, coverUrl: c.coverImageUrl, published: c.status === "published", photoCount: c.images.length }))}
        />
      )}
    </div>
  );
}
