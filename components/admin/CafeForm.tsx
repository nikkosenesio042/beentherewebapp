"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { deleteCafe, saveCafe, setPublished } from "@/app/admin/(protected)/cafes/actions";
import { Button } from "@/components/ui/Button";
import { validateCafeInput, type CafeField } from "@/lib/cafeInput";
import { TAG_GROUPS } from "@/lib/filters";
import { PhotoManager, type Photo } from "./PhotoManager";
import { PlacePicker } from "./PlacePicker";
import { RichTextEditor } from "./RichTextEditor";

export type CafeFormInitial = {
  id?: string; slug: string; name: string; address: string; city: string; lat: string; lng: string;
  openingHours: string; instagramHandle: string; tiktokReelUrl: string; instagramReelUrl: string;
  priceMin?: string; priceMax?: string; tags?: string[];
  descriptionHtml: string; photos: Photo[]; coverIndex: number; published: boolean;
};

export const EMPTY_CAFE: CafeFormInitial = {
  slug: "", name: "", address: "", city: "", lat: "", lng: "", openingHours: "", instagramHandle: "",
  tiktokReelUrl: "", instagramReelUrl: "", priceMin: "", priceMax: "", tags: [], descriptionHtml: "", photos: [], coverIndex: 0, published: false,
};

const input =
  "h-12 w-full rounded-full bg-neutral-50 px-4 text-body text-neutral-800 placeholder:text-neutral-500 outline-none focus-visible:ring-2 focus-visible:ring-orange-500";

function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-h3 text-neutral-800">{label}</span>
      {children}
      {hint ? <span className="text-body-small text-neutral-600">{hint}</span> : null}
      {error ? <span role="alert" className="text-body-small text-[#B3261E]">{error}</span> : null}
    </label>
  );
}

export function CafeForm({ initial }: { initial: CafeFormInitial }) {
  const router = useRouter();
  const [f, setF] = useState(initial);
  const [errors, setErrors] = useState<Partial<Record<CafeField, string>>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof CafeFormInitial>(k: K, v: CafeFormInitial[K]) => setF((p) => ({ ...p, [k]: v }));
  const text = (k: keyof CafeFormInitial) => ({ value: f[k] as string, onChange: (e: { target: { value: string } }) => set(k, e.target.value as never) });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    const data = {
      id: f.id, slug: f.slug, name: f.name, address: f.address, city: f.city,
      lat: f.lat.trim() === "" ? NaN : Number(f.lat), lng: f.lng.trim() === "" ? NaN : Number(f.lng),
      openingHours: f.openingHours, instagramHandle: f.instagramHandle, tiktokReelUrl: f.tiktokReelUrl, instagramReelUrl: f.instagramReelUrl,
      priceMin: f.priceMin ?? "", priceMax: f.priceMax ?? "", tags: f.tags ?? [],
      descriptionHtml: f.descriptionHtml, images: f.photos, coverIndex: f.coverIndex,
    };
    const checked = validateCafeInput(data, { publish: f.published });
    if (!checked.ok) {
      setErrors(checked.errors);
      setMessage("Please fix the highlighted fields.");
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      const saved = await saveCafe(data);
      if (f.published !== initial.published || (!initial.id && f.published)) await setPublished(saved.id, f.published);
      router.push("/admin/cafes");
      router.refresh();
    } catch {
      setMessage("Could not save. Check your connection and that you are still signed in, then try again.");
      setSaving(false);
    }
  }

  async function remove() {
    if (!f.id || !window.confirm(`Delete "${f.name}" and its photos? This cannot be undone.`)) return;
    setSaving(true);
    try {
      await deleteCafe(f.id);
      router.push("/admin/cafes");
      router.refresh();
    } catch {
      setMessage("Could not delete. Please try again.");
      setSaving(false);
    }
  }

  const lat = Number(f.lat);
  const lng = Number(f.lng);

  return (
    <form onSubmit={submit} className="flex flex-col gap-6" noValidate>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Name" error={errors.name}><input className={input} {...text("name")} /></Field>
        <Field label="City" error={errors.city}><input className={input} {...text("city")} /></Field>
        <div className="md:col-span-2"><Field label="Address" error={errors.address}><input className={input} {...text("address")} /></Field></div>
        <Field label="Opening hours"><input className={input} placeholder="e.g. Daily 8am–9pm" {...text("openingHours")} /></Field>
        <Field label="Cafe's Instagram handle" hint="Without the @."><input className={input} {...text("instagramHandle")} /></Field>
        <Field label="TikTok reel link (optional)" hint="Your reel of this cafe on tiktok.com. Leave it blank and the “Watch it on” TikTok chip is hidden." error={errors.tiktokReelUrl}>
          <input className={input} type="url" inputMode="url" placeholder="https://www.tiktok.com/@been.there.nz/video/…" {...text("tiktokReelUrl")} />
        </Field>
        <Field label="Instagram reel link (optional)" hint="Your reel on instagram.com. Leave it blank and the Instagram chip is hidden." error={errors.instagramReelUrl}>
          <input className={input} type="url" inputMode="url" placeholder="https://www.instagram.com/reel/…" {...text("instagramReelUrl")} />
        </Field>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-h2 text-neutral-800">Location</h2>
        <PlacePicker lat={lat} lng={lng} onChange={(la, ln, address) => { setF((p) => ({ ...p, lat: la.toFixed(6), lng: ln.toFixed(6), address: p.address.trim() ? p.address : address ?? p.address })); }} />
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Latitude" error={errors.lat}><input className={input} inputMode="decimal" {...text("lat")} /></Field>
          <Field label="Longitude" error={errors.lng}><input className={input} inputMode="decimal" {...text("lng")} /></Field>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-h2 text-neutral-800">Price and good to know</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Lowest typical spend per person (₱)" hint="Drink plus food, per person, in whole pesos (for example 300). Leave both boxes blank if you are not sure: the cafe is then never hidden by the price filter." error={errors.priceMin}>
            <input className={input} inputMode="numeric" placeholder="300" {...text("priceMin")} />
          </Field>
          <Field label="Highest typical spend per person (₱)" hint="For example 500. If every visit costs about the same, fill in only one box." error={errors.priceMax}>
            <input className={input} inputMode="numeric" placeholder="500" {...text("priceMax")} />
          </Field>
        </div>
        {TAG_GROUPS.map((g) => (
          <fieldset key={g.id} className="flex flex-col gap-2">
            <legend className="text-h3 text-neutral-800">{g.label}</legend>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              {g.tags.map((t) => (
                <label key={t.id} className="flex min-h-11 items-center gap-2 text-body text-neutral-800">
                  <input
                    type="checkbox"
                    className="size-5 accent-[#036147]"
                    checked={(f.tags ?? []).includes(t.id)}
                    onChange={(e) => set("tags", e.target.checked ? [...(f.tags ?? []), t.id] : (f.tags ?? []).filter((x) => x !== t.id))}
                  />
                  {t.label}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-h2 text-neutral-800">Description</h2>
        <RichTextEditor value={f.descriptionHtml} onChange={(html) => set("descriptionHtml", html)} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-h2 text-neutral-800">Photos</h2>
        <PhotoManager photos={f.photos} coverIndex={f.coverIndex} onChange={(photos, coverIndex) => setF((p) => ({ ...p, photos, coverIndex }))} />
        {errors.images ? <p role="alert" className="text-body-small text-[#B3261E]">{errors.images}</p> : null}
        {errors.coverIndex ? <p role="alert" className="text-body-small text-[#B3261E]">{errors.coverIndex}</p> : null}
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <Field label="Web address" hint="Part after /cafe/. Leave blank to build it from the name." error={errors.slug}>
          <input className={input} placeholder="foam-coffee" {...text("slug")} />
        </Field>
        <label className="flex items-center gap-3 text-body text-neutral-800 md:self-end md:pb-3">
          <input type="checkbox" checked={f.published} onChange={(e) => set("published", e.target.checked)} className="size-5" />
          Published (visible on the site; needs at least one photo). Untick to keep it as a draft.
        </label>
      </section>

      {message ? <p role="alert" className="text-body text-[#B3261E]">{message}</p> : null}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="primary" disabled={saving}>{saving ? "Saving…" : "Save cafe"}</Button>
        <Button type="button" variant="secondary" disabled={saving} onClick={() => router.push("/admin/cafes")}>Cancel</Button>
        {f.id ? <Button type="button" variant="secondary" disabled={saving} onClick={remove}>Delete</Button> : null}
      </div>
    </form>
  );
}
