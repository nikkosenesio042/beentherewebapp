"use client";

import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useState } from "react";
import { MAX_PHOTOS } from "@/lib/cafeInput";
import { PHOTO_CACHE_SECONDS, reorder, THUMB_MAX_EDGE, THUMB_QUALITY, thumbPath } from "@/lib/images";
import { resizeToWebp } from "@/lib/images-browser";
import { publicImageUrl } from "@/lib/mappers";
import { createBrowserClient } from "@/lib/supabase/browser";

export type Photo = { path: string; width: number; height: number };
type Props = { photos: Photo[]; coverIndex: number; onChange: (photos: Photo[], coverIndex: number) => void };

const baseUrl = () => process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

function Tile({ photo, index, isCover, onCover, onRemove }: { photo: Photo; index: number; isCover: boolean; onCover: () => void; onRemove: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: photo.path });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex flex-col gap-2 rounded-2xl bg-neutral-50 p-2 ${isDragging ? "z-10 opacity-70" : ""}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={publicImageUrl(baseUrl(), photo.path)} alt={`Photo ${index + 1}`} className="aspect-[9/16] w-full rounded-xl object-cover" />
      <button type="button" className="h-8 cursor-grab rounded-full bg-white text-body-small text-neutral-800 active:cursor-grabbing" aria-label={`Move photo ${index + 1}`} {...attributes} {...listeners}>
        Drag to move
      </button>
      <label className="flex items-center gap-2 text-body-small text-neutral-800">
        <input type="radio" name="cover" checked={isCover} onChange={onCover} /> Cover
      </label>
      <button type="button" className="h-8 rounded-full border border-neutral-300 text-body-small text-neutral-800" onClick={onRemove}>Remove</button>
    </li>
  );
}

export function PhotoManager({ photos, coverIndex, onChange }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const room = MAX_PHOTOS - photos.length;
    if (room <= 0) return setError(`You can add up to ${MAX_PHOTOS} photos.`);
    setBusy(true);
    try {
      const supabase = createBrowserClient();
      const added: Photo[] = [];
      for (const file of Array.from(files).slice(0, room)) {
        const { blob, width, height } = await resizeToWebp(file);
        const path = `${crypto.randomUUID()}.webp`;
        const { error: upErr } = await supabase.storage.from("cafe-images").upload(path, blob, { contentType: blob.type || "image/webp", upsert: false, cacheControl: PHOTO_CACHE_SECONDS });
        if (upErr) throw new Error("Upload failed. Check you are signed in and try again.");
        // The small copy for list cards and map pins. If it fails the photo still works (pages fall back to the full photo).
        try {
          const small = await resizeToWebp(file, THUMB_MAX_EDGE, THUMB_QUALITY);
          await supabase.storage.from("cafe-images").upload(thumbPath(path), small.blob, { contentType: small.blob.type || "image/webp", upsert: false, cacheControl: PHOTO_CACHE_SECONDS });
        } catch { /* best effort */ }
        added.push({ path, width, height });
      }
      onChange([...photos, ...added], coverIndex);
      if (files.length > room) setError(`Only the first ${room} were added (limit ${MAX_PHOTOS}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add the photos.");
    } finally {
      setBusy(false);
    }
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const from = photos.findIndex((p) => p.path === active.id);
    const to = photos.findIndex((p) => p.path === over.id);
    const coverPath = photos[coverIndex]?.path;
    const next = reorder(photos, from, to);
    onChange(next, Math.max(0, next.findIndex((p) => p.path === coverPath)));
  }

  function remove(i: number) {
    const next = photos.filter((_, n) => n !== i);
    onChange(next, i === coverIndex ? 0 : i < coverIndex ? coverIndex - 1 : coverIndex);
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-body-small text-neutral-600">
        {photos.length} of up to {MAX_PHOTOS} photos. Photos are optional for a draft; add at least one to publish. Portrait (9:16) photos look best. They are resized and converted automatically.
      </p>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={photos.map((p) => p.path)} strategy={rectSortingStrategy}>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {photos.map((p, i) => (
              <Tile key={p.path} photo={p} index={i} isCover={i === coverIndex} onCover={() => onChange(photos, i)} onRemove={() => remove(i)} />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
      <label className="inline-flex h-12 w-fit cursor-pointer items-center rounded-full bg-white px-6 text-button text-neutral-800 border border-neutral-500">
        {busy ? "Uploading…" : "Add photos"}
        <input type="file" accept="image/*" multiple disabled={busy} className="sr-only" onChange={(e) => { void addFiles(e.target.files); e.target.value = ""; }} />
      </label>
      {error ? <p role="alert" className="text-body-small text-[#B3261E]">{error}</p> : null}
    </div>
  );
}
