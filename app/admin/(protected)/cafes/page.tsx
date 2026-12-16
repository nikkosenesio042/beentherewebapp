import Link from "next/link";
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
        <ul className="flex flex-col gap-2">
          {cafes.map((c) => (
            <li key={c.id}>
              <Link href={`/admin/cafes/${c.id}`} className="flex items-center gap-3 rounded-2xl bg-neutral-50 p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.coverImageUrl} alt="" className="h-16 w-9 rounded-lg object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-h2 text-neutral-800">{c.name}</span>
                  <span className="block truncate text-body-small text-neutral-600">{c.city}</span>
                </span>
                <span className={`rounded-full px-3 py-1 text-body-small ${c.status === "published" ? "bg-green-500 text-white" : "bg-neutral-100 text-neutral-800"}`}>
                  {c.status === "published" ? "Published" : "Draft"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
