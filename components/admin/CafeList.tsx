"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { publishCafes } from "@/app/admin/(protected)/cafes/actions";
import { Button } from "@/components/ui/Button";

export type CafeListItem = { id: string; name: string; city: string; coverUrl: string; published: boolean; photoCount: number };

const MAX_SELECT = 5; // keep in step with MAX_BULK_PUBLISH on the server

export function CafeList({ items }: { items: CafeListItem[] }) {
  const router = useRouter();
  const [picked, setPicked] = useState<string[]>([]);
  const [state, setState] = useState<"idle" | "busy" | "failed" | { done: number }>("idle");
  const full = picked.length >= MAX_SELECT;
  const drafts = items.filter((i) => !i.published);

  const toggle = (id: string) => {
    setState("idle");
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < MAX_SELECT ? [...p, id] : p));
  };

  async function publish() {
    setState("busy");
    try {
      await publishCafes(picked);
      setState({ done: picked.length });
      setPicked([]);
      router.refresh();
    } catch {
      setState("failed");
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {drafts.length > 0 ? (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-neutral-50 p-3">
          <Button type="button" variant="primary" disabled={picked.length === 0 || state === "busy"} onClick={publish}>
            {state === "busy" ? "Publishing…" : picked.length ? `Publish selected (${picked.length})` : "Publish selected"}
          </Button>
          <p className="text-body-small text-neutral-600">
            Tick drafts that have photos and publish up to {MAX_SELECT} at once.{full ? " You have picked the most you can at once." : ""}
          </p>
          {typeof state === "object" ? (
            <p role="status" className="text-body-small text-green-500">Published {state.done} {state.done === 1 ? "cafe" : "cafes"}.</p>
          ) : null}
          {state === "failed" ? <p role="alert" className="text-body-small text-[#B3261E]">Could not publish. Check each cafe has a photo and try again.</p> : null}
        </div>
      ) : null}

      <ul className="flex flex-col gap-2">
        {items.map((c) => {
          const eligible = !c.published && c.photoCount > 0;
          const checked = picked.includes(c.id);
          return (
            <li key={c.id} className="flex items-center gap-3 rounded-2xl bg-neutral-50 p-3">
              {c.published ? (
                <span className="size-5 shrink-0" aria-hidden="true" />
              ) : (
                <input
                  type="checkbox"
                  className="size-5 shrink-0 accent-[#FF6000]"
                  aria-label={`Select ${c.name}`}
                  checked={checked}
                  disabled={!eligible || (!checked && full)}
                  onChange={() => toggle(c.id)}
                />
              )}
              <Link href={`/admin/cafes/${c.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.coverUrl} alt="" className="h-16 w-9 rounded-lg object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-h2 text-neutral-800">{c.name}</span>
                  <span className="block truncate text-body-small text-neutral-600">
                    {c.city}
                    {!c.published && c.photoCount === 0 ? " · Add a photo to publish" : ""}
                  </span>
                </span>
              </Link>
              <span className={`rounded-full px-3 py-1 text-body-small ${c.published ? "bg-green-500 text-white" : "bg-neutral-100 text-neutral-800"}`}>
                {c.published ? "Published" : "Draft"}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
