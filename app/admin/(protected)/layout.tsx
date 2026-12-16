import { Suspense } from "react";
import { requireAdmin } from "@/lib/admin";
import { signOut } from "../(auth)/login/actions";
import { Button } from "@/components/ui/Button";

async function Gate({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6">
      <header className="mb-6 flex items-center justify-between gap-4">
        <p className="text-body text-neutral-800">Signed in as {admin.email}</p>
        <form action={signOut}>
          <Button type="submit" variant="secondary">
            Sign out
          </Button>
        </form>
      </header>
      {children}
    </div>
  );
}

export default function ProtectedLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<p className="p-6 text-body text-neutral-800">Loading…</p>}>
      <Gate>{children}</Gate>
    </Suspense>
  );
}
