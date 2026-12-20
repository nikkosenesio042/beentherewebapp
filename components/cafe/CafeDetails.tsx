"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ReelChips } from "./ReelChips";
import { CommentField } from "@/components/ui/CommentField";
import { PageIndicator } from "@/components/ui/PageIndicator";
import { RoundFrame } from "@/components/ui/RoundFrame";
import { SheetHandle } from "@/components/ui/SheetHandle";
import { useSheetDrag } from "@/components/ui/useSheetDrag";
import { TagIcon } from "@/components/filters/TagIcon";
import { filtersEnabled } from "@/lib/featureFlags";
import { ALL_TAGS, cafePriceRange, formatPriceRange } from "@/lib/filters";
import { directionsUrl } from "@/lib/urls";
import { hardNavigate } from "@/lib/hardNavigate";
import { validateComment } from "@/lib/validation";
import type { Cafe, Comment } from "@/lib/types";
import { CommentList } from "./CommentList";
import { ConfirmModal } from "./ConfirmModal";
import { NicknameModal } from "./NicknameModal";
import { PhotoCarousel } from "./PhotoCarousel";

type Props = {
  /** `descriptionHtml` must already be sanitized on the server (sanitizeDescription). */
  cafe: Cafe;
  comments: Comment[];
  /** Plain-text description for the collapsed drawer (htmlToText on the server). */
  glimpse: string;
};

const GENERIC_ERROR = "Something went wrong. Please check your connection and try again.";

// Row icons are the owners' supplied 3D icons (public/icons).
function InfoRow({ icon, children }: { icon: string; children: string }) {
  return (
    <p className="flex items-start gap-1.5 text-body text-neutral-800">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={icon} alt="" width={16} height={16} className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

export function CafeDetails({ cafe, comments, glimpse }: Props) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const { ref: sheetRef, reveal, motion, toggle: toggleSheet, onTransitionEnd } = useSheetDrag<HTMLElement>({ expanded, onToggle: setExpanded, defaultPeek: 120, peekPadding: 8 });
  const [draft, setDraft] = useState("");
  const [nicknameOpen, setNicknameOpen] = useState(false);
  const [nicknameKey, setNicknameKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Always return to the map. "Back" in browser history can point somewhere else entirely (for example Google Maps
  // after tapping Get directions), which made this button seem to do nothing.
  const fallback = useRef<number | null>(null);
  const cancelFallback = () => {
    if (fallback.current !== null) window.clearTimeout(fallback.current);
    fallback.current = null;
  };
  useEffect(() => cancelFallback, []); // leaving this page (the Back worked) cancels it: it must never fire for a later page

  function goBack() {
    const from = window.location.pathname;
    router.push("/");
    // If the page was frozen (Safari after the Google Maps app) the in-page navigation can silently do nothing.
    // Shortly after, if we are STILL on this very cafe page, load the map as a normal page. If the visitor has moved on
    // (Back worked and they opened a cafe again, or went elsewhere) leave them be: a reload would replay the splash.
    cancelFallback();
    fallback.current = window.setTimeout(() => {
      fallback.current = null;
      if (window.location.pathname === from) hardNavigate("/");
    }, 1500);
  }

  async function submit(nickname: string, turnstileToken: string) {
    const v = validateComment({ nickname, body: draft });
    if (!v.ok) {
      setError(v.errors.nickname ?? v.errors.body ?? GENERIC_ERROR);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ cafeId: cafe.id, nickname: v.value.nickname, body: v.value.body, turnstileToken }),
      });
      if (res.status === 201) {
        setNicknameOpen(false);
        setNicknameKey((k) => k + 1);
        setDraft("");
        setConfirmOpen(true);
      } else if (res.status === 429) {
        setError("You're posting a bit fast. Please wait a few minutes and try again.");
      } else if (res.status === 400 || res.status === 403) {
        const data = await res.json().catch(() => ({}));
        const first = data?.errors ? (Object.values(data.errors)[0] as string) : null;
        setError(first ?? GENERIC_ERROR);
      } else {
        setError(GENERIC_ERROR);
      }
    } catch {
      setError(GENERIC_ERROR);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="await-ready fixed inset-0 z-40 animate-fade-in bg-black motion-reduce:animate-none md:flex md:flex-col md:items-center md:justify-center md:bg-black/55 md:px-6 md:pb-6 md:pt-4">
      {/* Desktop pop-up: at most 820px tall, the photo always a 9:16 portrait, details 460px beside it (so never wider than ~920px).
            It shrinks with the window but keeps the details column at least 320px wide. Everything is centred. */}
      <div className="contents md:flex md:w-[min(calc(var(--photo-w)_+_460px),calc(100vw_-_48px))] md:flex-col md:gap-3 md:[--photo-w:calc(var(--pop-h)_*_9_/_16)] md:[--pop-h:min(calc(100dvh_-_100px),820px,calc((100vw_-_368px)_*_16_/_9))]">
        {/* Name, back and directions ease down in like the home page's top nav; the card / sheet below ease up like its drawer. */}
        <div className="await-ready absolute inset-x-3 top-3 z-20 flex animate-nav-in items-center gap-2 motion-reduce:animate-none md:static md:inset-auto">
          <RoundFrame kind="back" onClick={goBack} />
          <PageIndicator title={cafe.name} />
          <RoundFrame kind="directions" href={directionsUrl(cafe.lat, cafe.lng)} />
        </div>

        <main
          aria-label={cafe.name}
          className="await-ready max-md:absolute max-md:inset-0 md:animate-drawer-in md:motion-reduce:animate-none md:grid md:h-[var(--pop-h)] md:grid-cols-[var(--photo-w)_1fr] md:grid-rows-[minmax(0,1fr)] md:overflow-hidden md:rounded-3xl md:bg-white"
        >
          <div className="relative max-md:absolute max-md:inset-0 md:h-full">
            <PhotoCarousel images={cafe.images} cafeName={cafe.name} />
            <ReelChips placement="desktop" tiktokUrl={cafe.tiktokReelUrl} instagramUrl={cafe.instagramReelUrl} />
          </div>

          <section
            ref={sheetRef}
            data-sheet
            onTransitionEnd={onTransitionEnd}
            aria-label="Cafe details"
            className={`await-ready flex flex-col bg-white max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:top-[72px] max-md:z-30 max-md:translate-y-[var(--sheet-y,calc(100%-120px))] max-md:rounded-t-3xl max-md:animate-sheet-in max-md:motion-reduce:animate-none max-md:will-change-transform md:min-h-0 ${motion}`}
          >
            <ReelChips placement="phone" faded={reveal} tiktokUrl={cafe.tiktokReelUrl} instagramUrl={cafe.instagramReelUrl} />
            <SheetHandle expanded={expanded} onToggle={toggleSheet} expandLabel="Expand details" collapseLabel="Collapse details" />
            <div data-sheet-scroll className="min-h-0 flex-1 overflow-y-auto px-4 max-md:pt-1 md:pt-4">
              <div className="mb-2 flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/avatar.png" alt="" width={32} height={32} className="size-8 rounded-full" />
                <p className="text-h2 text-brand-green">been there by nik &amp; zel</p>
              </div>
              {!reveal && <p data-peek-end className="truncate pb-3 text-body text-neutral-800 md:hidden">{glimpse}</p>}
              <div data-expandable className={reveal ? "" : "max-md:hidden"}>
                <div
                  className="text-body text-neutral-800 [&_a]:text-orange-600 [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5"
                  dangerouslySetInnerHTML={{ __html: cafe.descriptionHtml }}
                />
                <div className="mb-3 flex flex-col gap-1">
                  <InfoRow icon="/icons/location.webp">{cafe.address}</InfoRow>
                  <InfoRow icon="/icons/clock.webp">{cafe.openingHours}</InfoRow>
                  <InfoRow icon="/icons/social.webp">{cafe.instagramHandle}</InfoRow>
                </div>
                {filtersEnabled() && cafePriceRange(cafe) && (
                  <p className="mb-3 text-body text-neutral-800"><span className="font-semibold">{formatPriceRange(cafePriceRange(cafe)!)}</span> per person</p>
                )}
                {filtersEnabled() && cafe.tags.length > 0 && (
                  <ul aria-label="Good to know" className="mb-3 flex flex-wrap gap-2">
                    {ALL_TAGS.filter((t) => cafe.tags.includes(t.id)).map((t) => (
                      <li key={t.id} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-neutral-500 px-3 text-body-small text-neutral-800">
                        <TagIcon name={t.icon} size={16} className="text-orange-500" />
                        {t.label}
                      </li>
                    ))}
                  </ul>
                )}
                <hr className="border-neutral-200" />
                <CommentList comments={comments} />
              </div>
            </div>
            <div data-comment-bar className={`shrink-0 border-t border-neutral-100 px-4 pt-3 max-md:pb-[max(8px,env(safe-area-inset-bottom))] md:pb-2 ${expanded ? "" : "max-md:invisible"}`}>
              <CommentField value={draft} onChange={setDraft} onSend={() => { setError(null); setNicknameOpen(true); }} />
              <p className="py-2 text-center text-body-small text-neutral-800">
                By commenting, I agree to been there&apos;s{" "}
                <Link href="/privacy" className="font-semibold text-orange-700 underline">Privacy Policy</Link>.
              </p>
            </div>
          </section>
        </main>
      </div>

      <NicknameModal
        key={nicknameKey}
        open={nicknameOpen}
        error={error}
        submitting={submitting}
        onCancel={() => { setNicknameOpen(false); setError(null); }}
        onSubmit={submit}
      />
      <ConfirmModal open={confirmOpen} onClose={() => setConfirmOpen(false)} />
    </div>
  );
}
