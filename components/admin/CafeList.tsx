"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { publishCafes, unpublishCafes } from "@/app/admin/(protected)/cafes/actions";
import { Button } from "@/components/ui/Button";

export type CafeListItem = { id: string; name: string; city: string; coverUrl: string; published: boolean; photoCount: number };

const MAX_SELECT = 5; // keep in step with MAX_BULK on the server

type Done = { verb: "Published" | "Unpublished"; count: number };

export function CafeList({ items }: { items: CafeListItem[] }) {
  const router = useRouter();
  const [picked, setPicked] = useState<string[]>([]);
  const [state, setState] = useState<"idle" | "busy" | "failed" | Done>("idle");
  const full = picked.length >= MAX_SELECT;
  const pickedItems = items.filter((i) => picked.includes(i.id));
  const toPublish = pickedItems.filter((i) => !i.published).map((i) => i.id);
  const toUnpublish = pickedItems.filter((i) => i.published).map((i) => i.id);

  const toggle = (id: string) => {
    setState("idle");
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < MAX_SELECT ? [...p, id] : p));
  };

  async function run(verb: Done["verb"], ids: string[], action: (ids: string[]) => Promise<void>) {
    setState("busy");
    try {
      await action(ids);
      setState({ verb, count: ids.length });
      setPicked((p) => p.filter((x) => !ids.includes(x)));
      router.refresh();
    } catch {
      setState("failed");
    }
  }

  const busy = state === "busy";
  return (
    <div className="flex flex-col gap-3">
      {items.length > 0 ? (
        <div className="flex flex-col gap-2 rounded-2xl bg-neutral-50 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="primary" disabled={toPublish.length === 0 || busy} onClick={() => run("Published", toPublish, publishCafes)}>
              {busy ? "Working…" : toPublish.length ? `Publish selected (${toPublish.length})` : "Publish selected"}
            </Button>
            <Button type="button" variant="secondary" disabled={toUnpublish.length === 0 || busy} onClick={() => run("Unpublished", toUnpublish, unpublishCafes)}>
              {toUnpublish.length ? `Unpublish selected (${toUnpublish.length})` : "Unpublish selected"}
            </Button>
          </div>
          <p className="text-body-small text-neutral-600">
            Tick up to {MAX_SELECT} cafes. Drafts need a photo to be published. Unpublishing only hides a cafe; nothing is deleted.{full ? " That is the most you can pick at once." : ""}
          </p>
          {typeof state === "object" ? (
            <p role="status" className="text-body-small text-green-500">{state.verb} {state.count} {state.count === 1 ? "cafe" : "cafes"}.</p>
          ) : null}
          {state === "failed" ? <p role="alert" className="text-body-small text-[#B3261E]">That did not work. Check each cafe and try again.</p> : null}
        </div>
      ) : null}

      <ul className="flex flex-col gap-2">
        {items.map((c) => {
          const eligible = c.published || c.photoCount > 0;
          const checked = picked.includes(c.id);
          return (
            <li key={c.id} className="flex items-center gap-3 rounded-2xl bg-neutral-50 p-3">
              <input
                type="checkbox"
                className="size-5 shrink-0 accent-[#FF6000]"
                aria-label={`Select ${c.name}`}
                checked={checked}
                disabled={!eligible || (!checked && full)}
                onChange={() => toggle(c.id)}
              />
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
