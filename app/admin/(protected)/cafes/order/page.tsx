import Link from "next/link";
import { CafeOrderList } from "@/components/admin/CafeOrderList";
import { requireAdmin } from "@/lib/admin";
import { sortForDisplay } from "@/lib/cafes";
import { rowToCafe, type CafeRow } from "@/lib/mappers";
import { createServerClient } from "@/lib/supabase/server";

export default async function ArrangeCafes() {
  await requireAdmin();
  const supabase = await createServerClient();
  const { data, error } = await supabase.from("cafes").select("*, cafe_images(*)").eq("status", "published");
  if (error) throw new Error("Could not load cafes.");
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const cafes = sortForDisplay(((data ?? []) as CafeRow[]).map((r) => rowToCafe(r, base)));
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link href="/admin/cafes" className="text-body text-green-500 underline">← Back to cafes</Link>
        <h1 className="text-h1 text-green-500">Arrange order</h1>
        <p className="text-body text-neutral-800">
          The top cafe is shown first on the site. Drag a cafe, or use the arrows, then press Save. A newly published cafe appears at the top until you arrange it.
        </p>
      </div>
      {cafes.length === 0 ? (
        <p className="text-body text-neutral-800">No published cafes yet.</p>
      ) : (
        <CafeOrderList items={cafes.map((c) => ({ id: c.id, name: c.name, city: c.city, coverUrl: c.coverImageUrl }))} />
      )}
    </div>
  );
}
