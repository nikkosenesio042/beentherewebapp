import Link from "next/link";
import { CafeList } from "@/components/admin/CafeList";
import { SmallCopiesTool } from "@/components/admin/SmallCopiesTool";
import { requireAdmin } from "@/lib/admin";
import { rowToCafe, type CafeRow } from "@/lib/mappers";
import { createServerClient } from "@/lib/supabase/server";

export default async function AdminCafes() {
  await requireAdmin();
  const supabase = await createServerClient();
  const { data, error } = await supabase.from("cafes").select("*, cafe_images(*)").order("created_at", { ascending: false });
  if (error) throw new Error("Could not load cafes.");
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const rows = (data ?? []) as CafeRow[];
  const cafes = rows.map((r) => rowToCafe(r, base));
  const photos = rows.flatMap((r) => (r.cafe_images ?? []).map((i) => i.path));
  const covers = rows.flatMap((r) => { const imgs = [...(r.cafe_images ?? [])].sort((a, b) => a.position - b.position); const c = imgs.find((i) => i.is_cover) ?? imgs[0]; return c ? [c.path] : []; });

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
      <SmallCopiesTool covers={covers} photos={photos} />
    </div>
  );
}
