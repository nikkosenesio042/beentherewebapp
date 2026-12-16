import { CafeForm, EMPTY_CAFE } from "@/components/admin/CafeForm";
import { requireAdmin } from "@/lib/admin";

export default async function NewCafe() {
  await requireAdmin();
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-h1 text-green-500">Add a cafe</h1>
      <CafeForm initial={EMPTY_CAFE} />
    </div>
  );
}
