import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/admin";
import { signOut } from "../(auth)/login/actions";
import { Button } from "@/components/ui/Button";

async function Gate({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6">
      <header className="mb-6 flex items-center justify-between gap-4">
        <nav aria-label="Admin" className="flex items-center gap-4 text-button text-green-500">
          <Link href="/admin/cafes">Cafes</Link>
          <Link href="/admin/comments">Comments</Link>
        </nav>
        <p className="hidden text-body-small text-neutral-600 sm:block">Signed in as {admin.email}</p>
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
