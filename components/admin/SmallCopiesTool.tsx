"use client";

import { useRef, useState } from "react";
import { PHOTO_CACHE_SECONDS, THUMB_MAX_EDGE, THUMB_QUALITY } from "@/lib/images";
import { resizeToWebp } from "@/lib/images-browser";
import { publicImageUrl } from "@/lib/mappers";
import { makeMissingSmallCopies, type SmallCopyResult } from "@/lib/smallCopies";
import { createBrowserClient } from "@/lib/supabase/browser";

/** One click makes the small copy (for list cards and map pins) of every cafe cover that lacks one. Safe to press again. */
export function SmallCopiesTool({ covers }: { covers: string[] }) {
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [result, setResult] = useState<SmallCopyResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const stop = useRef(false);

  async function run() {
    setRunning(true); setResult(null); setError(null); stop.current = false;
    try {
      const supabase = createBrowserClient();
      const base = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
      const urlOf = (p: string) => publicImageUrl(base, p);
      const r = await makeMissingSmallCopies(
        covers,
        {
          exists: async (thumb) => (await fetch(urlOf(thumb), { method: "HEAD", cache: "no-store" })).ok,
          download: async (path) => {
            const res = await fetch(urlOf(path));
            if (!res.ok) throw new Error("download failed");
            return res.blob();
          },
          shrink: async (full) => (await resizeToWebp(new File([full], "photo.webp", { type: full.type || "image/webp" }), THUMB_MAX_EDGE, THUMB_QUALITY)).blob,
          upload: async (thumb, blob) => {
            const { error: e } = await supabase.storage.from("cafe-images").upload(thumb, blob, { contentType: "image/webp", upsert: false, cacheControl: PHOTO_CACHE_SECONDS });
            if (e && !/already exists/i.test(e.message)) throw new Error(e.message);
          },
        },
        (done, total) => setProgress({ done, total }),
        () => stop.current,
      );
      setResult(r);
    } catch {
      setError("Something went wrong. Check you are signed in and try again.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <section aria-label="Small photo copies" className="flex flex-col gap-2 rounded-2xl bg-neutral-50 p-4">
      <h2 className="text-h2 text-neutral-800">Small photo copies</h2>
      <p className="text-body-small text-neutral-600">
        The home page list and the map pins use a small copy of each cafe&apos;s cover, which saves a lot of data. New uploads get one automatically.
        This makes the missing ones for photos uploaded before. It leaves your photos as they are, and is safe to press again.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button" disabled={running || covers.length === 0} onClick={() => void run()}
          className="inline-flex h-12 items-center rounded-full border border-neutral-500 bg-white px-6 text-button text-neutral-800 disabled:opacity-50"
        >
          {running ? "Working…" : "Create small copies"}
        </button>
        {running && (
          <button type="button" onClick={() => { stop.current = true; }} className="h-12 px-4 text-button text-neutral-800 underline">Stop</button>
        )}
        {running && progress && <p role="status" className="text-body-small text-neutral-800">{progress.done} of {progress.total} checked</p>}
      </div>
      {result && (
        <p role="status" className="text-body-small text-neutral-800">
          Done. {result.created} created, {result.skipped} already had one{result.failed.length ? `, ${result.failed.length} could not be made (press again to retry)` : ""}.
        </p>
      )}
      {error && <p role="alert" className="text-body-small text-[#B3261E]">{error}</p>}
    </section>
  );
}
