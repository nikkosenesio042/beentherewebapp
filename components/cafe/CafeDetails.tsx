"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CommentField } from "@/components/ui/CommentField";
import { PageIndicator } from "@/components/ui/PageIndicator";
import { RoundFrame } from "@/components/ui/RoundFrame";
import { SheetHandle } from "@/components/ui/SheetHandle";
import { directionsUrl } from "@/lib/urls";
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

// The row icons are emoji, as drawn in the supplied mockups.
function InfoRow({ icon, children }: { icon: string; children: string }) {
  return (
    <p className="flex items-start gap-1.5 text-body-small text-neutral-800">
      <span aria-hidden="true" className="w-4 shrink-0 text-center text-[12px] leading-[1.6]">{icon}</span>
      <span>{children}</span>
    </p>
  );
}

export function CafeDetails({ cafe, comments, glimpse }: Props) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const [draft, setDraft] = useState("");
  const [nicknameOpen, setNicknameOpen] = useState(false);
  const [nicknameKey, setNicknameKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  function goBack() {
    if (window.history.length > 1) router.back();
    else router.push("/");
  }

  async function submit(nickname: string) {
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
        body: JSON.stringify({ cafeId: cafe.id, nickname: v.value.nickname, body: v.value.body }),
      });
      if (res.status === 201) {
        setNicknameOpen(false);
        setNicknameKey((k) => k + 1);
        setDraft("");
        setConfirmOpen(true);
      } else if (res.status === 429) {
        setError("You're posting a bit fast. Please wait a few minutes and try again.");
      } else if (res.status === 400) {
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
    <div className="fixed inset-0 z-40 bg-black md:flex md:flex-col md:items-center md:bg-black/55 md:px-6 md:pb-6 md:pt-4">
      <div className="contents md:flex md:min-h-0 md:w-full md:max-w-[920px] md:flex-1 md:flex-col md:gap-3">
        <div className="absolute inset-x-3 top-3 z-20 flex items-center gap-2 md:static md:inset-auto">
          <RoundFrame kind="back" onClick={goBack} />
          <PageIndicator title={cafe.name} />
          <RoundFrame kind="directions" href={directionsUrl(cafe.lat, cafe.lng)} />
        </div>

        <main
          aria-label={cafe.name}
          className="max-md:absolute max-md:inset-0 md:grid md:min-h-0 md:flex-1 md:grid-cols-[45%_1fr] md:grid-rows-[minmax(0,1fr)] md:overflow-hidden md:rounded-3xl md:bg-white"
        >
          <div className="relative max-md:absolute max-md:inset-0 md:h-full">
            <PhotoCarousel images={cafe.images} cafeName={cafe.name} />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/70" />
            <div className="pointer-events-none absolute inset-x-6 bottom-[250px] flex flex-col items-center gap-2 text-center text-white md:bottom-8">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/avatar.png" alt="been there" width={48} height={48} className="size-12 rounded-full" />
              <h1 className="text-h1">{cafe.name}</h1>
              <p className="text-body-small">{cafe.address}</p>
            </div>
          </div>

          <section
            aria-label="Cafe details"
            className={`flex flex-col bg-white max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-30 max-md:rounded-t-3xl md:min-h-0 ${expanded ? "max-md:top-[72px]" : ""}`}
          >
            <SheetHandle expanded={expanded} onToggle={setExpanded} expandLabel="Expand details" collapseLabel="Collapse details" />
            <div className="min-h-0 flex-1 overflow-y-auto px-4 max-md:pt-1 md:pt-4">
              <div className="mb-2 flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/avatar.png" alt="" width={24} height={24} className="size-6 rounded-full" />
                <p className="text-h3 text-brand-green">been there by nik &amp; zel</p>
              </div>
              {!expanded && <p className="truncate pb-3 text-body-small text-neutral-800 md:hidden">{glimpse}</p>}
              <div data-expandable className={expanded ? "" : "max-md:hidden"}>
                <div
                  className="text-body-small text-neutral-800 [&_a]:text-orange-600 [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5"
                  dangerouslySetInnerHTML={{ __html: cafe.descriptionHtml }}
                />
                <div className="mb-3 flex flex-col gap-1">
                  <InfoRow icon="📍">{cafe.address}</InfoRow>
                  <InfoRow icon="⏰">{cafe.openingHours}</InfoRow>
                  <InfoRow icon="🌐">{cafe.instagramHandle}</InfoRow>
                </div>
                <hr className="border-neutral-200" />
                <CommentList comments={comments} />
              </div>
            </div>
            <div className="shrink-0 border-t border-neutral-100 px-4 pt-3 max-md:pb-[max(8px,env(safe-area-inset-bottom))] md:pb-2">
              <CommentField value={draft} onChange={setDraft} onSend={() => { setError(null); setNicknameOpen(true); }} />
              <p className="py-2 text-center text-body-small text-neutral-800">
                By commenting, I agree to been there&apos;s{" "}
                <Link href="/privacy" className="font-semibold text-orange-500">Privacy Policy</Link>.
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
