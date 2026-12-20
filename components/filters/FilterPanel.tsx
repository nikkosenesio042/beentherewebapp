"use client";

import { useEffect, useId, useRef, useState } from "react";
import { activeCount, NO_FILTERS, toggleTag, TAG_GROUPS, type Filters } from "@/lib/filters";
import { PriceRange } from "./PriceRange";
import { TagChip } from "./TagChip";
import { useDragToClose } from "./useDragToClose";

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),[tabindex]:not([tabindex="-1"])';

type Props = {
  open: boolean;
  applied: Filters;
  /** How many cafes a draft would show (with the current search and city). */
  countMatches: (f: Filters) => number;
  onApply: (f: Filters) => void;
  onClose: () => void;
};

/**
 * Phone filter panel: a bottom sheet over the dimmed map. Choices are a draft until "Apply Filters".
 * The footer sits outside the scrolling part, so Clear and Apply are never cropped, however short the screen.
 */
export function FilterPanel({ open, applied, countMatches, onApply, onClose }: Props) {
  if (!open) return null;
  return <Panel applied={applied} countMatches={countMatches} onApply={onApply} onClose={onClose} />;
}

function Panel({ applied, countMatches, onApply, onClose }: Omit<Props, "open">) {
  const [draft, setDraft] = useState<Filters>(applied);
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useDragToClose(panel, onClose);
  const matches = countMatches(draft);
  const n = activeCount(draft);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    return () => opener?.focus();
  }, []);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") { e.stopPropagation(); onClose(); return; }
    if (e.key !== "Tab") return;
    const items = Array.from(panel.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
    const first = items[0], last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === panel.current)) { e.preventDefault(); last?.focus(); }
    else if (!e.shiftKey && active === last) { e.preventDefault(); first?.focus(); }
  }

  return (
    <div className="fixed inset-0 z-50 animate-fade-in motion-reduce:animate-none md:hidden" style={{ backgroundColor: "rgb(0 0 0 / calc(0.6 * var(--dim, 1)))" }} onKeyDown={onKeyDown} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div
        ref={panel} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
        className="absolute inset-x-0 bottom-0 top-[80px] flex animate-panel-in flex-col rounded-t-3xl bg-white outline-none motion-reduce:animate-none"
      >
        {/* Pull the panel down to close it (or tap this handle). */}
        <button type="button" aria-label="Close filters" onClick={onClose} className="flex h-6 w-full shrink-0 touch-none items-center justify-center pt-2">
          <span className="h-1 w-10 rounded-full bg-neutral-300" />
        </button>
        <div className="flex items-center justify-between gap-3 px-4 pb-3 pt-2">
          <h1 id={titleId} className="text-h1 text-brand-green">Filters</h1>
          <p role="status" className="ml-auto text-body-small text-neutral-600">{matches} {matches === 1 ? "cafe matches" : "cafes match"}</p>
        </div>

        <div data-filter-scroll className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pb-4">
          <section aria-label="Price range per person" className="rounded-2xl bg-neutral-50 p-4">
            <h2 className="mb-1 text-body-small font-semibold uppercase tracking-wide text-neutral-600">Price range · per person</h2>
            <PriceRange from={draft.priceFrom} to={draft.priceTo} onChange={(priceFrom, priceTo) => setDraft({ ...draft, priceFrom, priceTo })} />
          </section>
          {TAG_GROUPS.map((g) => (
            <section key={g.id} aria-label={g.label} className="rounded-2xl bg-neutral-50 p-4">
              <h2 className="mb-2 text-body-small font-semibold uppercase tracking-wide text-neutral-600">{g.label}</h2>
              <div className="flex flex-wrap gap-2">
                {g.tags.map((t) => (
                  <TagChip key={t.id} label={t.label} icon={t.icon} selected={draft.tags.includes(t.id)} onClick={() => setDraft(toggleTag(draft, t.id))} />
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="flex gap-3 border-t border-neutral-100 bg-white px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3">
          <button type="button" onClick={() => setDraft(NO_FILTERS)} className="h-12 flex-1 rounded-full border border-neutral-500 bg-white text-body font-semibold text-neutral-800">
            Clear Filters
          </button>
          <button type="button" onClick={() => { onApply(draft); onClose(); }} className="h-12 flex-1 rounded-full bg-orange-500 text-body font-semibold text-white">
            Apply Filters{n > 0 ? ` (${n})` : ""}
          </button>
        </div>
      </div>
    </div>
  );
}
