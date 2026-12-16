import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { createServerClient } from "@/lib/supabase/server";
import { CommentActions } from "./CommentActions";

const TABS = ["pending", "approved", "rejected"] as const;
type Tab = (typeof TABS)[number];
type Row = { id: string; nickname: string; body: string; status: string; created_at: string; cafes: { name: string } | null };

export default async function AdminComments({ searchParams }: PageProps<"/admin/comments">) {
  await requireAdmin();
  const raw = (await searchParams).status;
  const tab: Tab = TABS.find((t) => t === raw) ?? "pending";
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("comments")
    .select("id, nickname, body, status, created_at, cafes(name)")
    .eq("status", tab)
    .order("created_at", { ascending: false });
  if (error) throw new Error("Could not load comments.");
  const rows = (data ?? []) as unknown as Row[];

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-h1 text-green-500">Comments</h1>
      <nav aria-label="Comment status" className="flex gap-2">
        {TABS.map((t) => (
          <Link key={t} href={`/admin/comments?status=${t}`} aria-current={t === tab ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-button capitalize ${t === tab ? "bg-green-500 text-white" : "bg-neutral-50 text-neutral-800"}`}>
            {t}
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <p className="text-body text-neutral-800">Nothing here.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((c) => (
            <li key={c.id} className="flex flex-col gap-2 rounded-2xl bg-neutral-50 p-4">
              <p className="text-body-small text-neutral-600">
                {c.cafes?.name ?? "Unknown cafe"} · {new Date(c.created_at).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })}
              </p>
              <p className="text-h2 text-neutral-800">{c.nickname}</p>
              {/* Plain text, never HTML. */}
              <p className="whitespace-pre-wrap break-words text-body text-neutral-800">{c.body}</p>
              <CommentActions id={c.id} status={tab} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
