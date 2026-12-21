"use client";

import { useRef, useState } from "react";
import { HEAVY_PHOTO_BYTES, HEAVY_THUMB_BYTES, PHOTO_CACHE_SECONDS, THUMB_MAX_EDGE, THUMB_QUALITY } from "@/lib/images";
import { resizeToWebp } from "@/lib/images-browser";
import { publicImageUrl } from "@/lib/mappers";
import { makeHeavyPhotosLighter, makeMissingSmallCopies, type SmallCopyResult } from "@/lib/smallCopies";
import { createBrowserClient } from "@/lib/supabase/browser";

/** One click makes the small copy (for list cards and map pins) of every cafe cover that lacks one. Safe to press again. */
export function SmallCopiesTool({ covers, photos }: { covers: string[]; photos: string[] }) {
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<{ step: string; done: number; total: number } | null>(null);
  const [lighter, setLighter] = useState<SmallCopyResult | null>(null);
  const [result, setResult] = useState<SmallCopyResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const stop = useRef(false);

  async function run() {
    setRunning(true); setResult(null); setLighter(null); setError(null); stop.current = false;
    try {
      const supabase = createBrowserClient();
      const base = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
      const urlOf = (p: string) => publicImageUrl(base, p);
      const download = async (path: string) => {
        const res = await fetch(urlOf(path));
        if (!res.ok) throw new Error("download failed");
        return res.blob();
      };
      const sizeOf = async (path: string) => {
        const head = await fetch(urlOf(path), { method: "HEAD", cache: "no-store" });
        const len = Number(head.headers.get("content-length"));
        return head.ok && len > 0 ? len : (await download(path)).size;
      };
      const asFile = (b: Blob) => new File([b], "photo.webp", { type: b.type || "image/webp" });
      // 1. Photos saved far too heavy (Safari made 3 MB PNGs): re-save them light, under the same name.
      const l = await makeHeavyPhotosLighter(
        photos,
        {
          isHeavy: async (p) => (await sizeOf(p)) > HEAVY_PHOTO_BYTES,
          download,
          shrink: async (full) => (await resizeToWebp(asFile(full))).blob,
          replace: async (path, blob) => {
            const { error: e } = await supabase.storage.from("cafe-images").upload(path, blob, { contentType: blob.type || "image/webp", upsert: true, cacheControl: PHOTO_CACHE_SECONDS });
            if (e) throw new Error(e.message);
          },
        },
        (done, total) => setProgress({ step: "Making photos lighter", done, total }),
        () => stop.current,
      );
      setLighter(l);
      // 2. The small copies of the covers (missing, or made too heavy).
      const r = await makeMissingSmallCopies(
        covers,
        {
          exists: async (thumb) => (await fetch(urlOf(thumb), { method: "HEAD", cache: "no-store" })).ok,
          isHeavy: async (thumb) => (await sizeOf(thumb)) > HEAVY_THUMB_BYTES,
          download,
          shrink: async (full) => (await resizeToWebp(asFile(full), THUMB_MAX_EDGE, THUMB_QUALITY)).blob,
          upload: async (thumb, blob, replace) => {
            const { error: e } = await supabase.storage.from("cafe-images").upload(thumb, blob, { contentType: blob.type || "image/webp", upsert: !!replace, cacheControl: PHOTO_CACHE_SECONDS });
            if (e && !/already exists/i.test(e.message)) throw new Error(e.message);
          },
        },
        (done, total) => setProgress({ step: "Making small copies", done, total }),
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
        This makes the missing ones for photos uploaded before, and also re-saves photos that were saved far too large (some browsers save 3 MB photos), looking the same but much lighter. It keeps every photo&apos;s name and order, and is safe to press again. Keep this page open until it says Done.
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
        {running && progress && <p role="status" className="text-body-small text-neutral-800">{progress.step}: {progress.done} of {progress.total} checked</p>}
      </div>
      {result && (
        <p role="status" className="text-body-small text-neutral-800">
          Done. {lighter ? `Photos made lighter: ${lighter.created}. ` : ""}Small copies created: {result.created}, already fine: {result.skipped}{result.failed.length + (lighter?.failed.length ?? 0) ? `, ${result.failed.length + (lighter?.failed.length ?? 0)} could not be done (press again to retry)` : ""}.
        </p>
      )}
      {error && <p role="alert" className="text-body-small text-[#B3261E]">{error}</p>}
    </section>
  );
}
