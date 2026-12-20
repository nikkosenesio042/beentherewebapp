"use client";

import { CafeCard } from "@/components/ui/CafeCard";
import { Chip } from "@/components/ui/Chip";
import { SearchField } from "@/components/ui/SearchField";
import { SheetHandle } from "@/components/ui/SheetHandle";
import { useScrollReveal } from "@/components/ui/useScrollReveal";
import { useSheetDrag } from "@/components/ui/useSheetDrag";
import { IconAdjustmentsHorizontal } from "@tabler/icons-react";
import { useLayoutEffect, useRef, useState } from "react";
import { activeCount, type Filters } from "@/lib/filters";
import type { Cafe } from "@/lib/types";

type Props = {
  cafes: Cafe[];
  totalCount: number;
  cities: string[];
  city: string | null;
  onCity: (city: string | null) => void;
  query: string;
  onQuery: (query: string) => void;
  expanded: boolean;
  onToggle: (expanded: boolean) => void;
  /** What the visitor has filtered by (price, tags). The Filters button and the Clear Filters button are phone-only. */
  showFilters: boolean;
  filters: Filters;
  onOpenFilters: () => void;
  onClearFilters: () => void;
  /** False until the map is on screen: the drawer stays out of sight, then eases in with everything else. */
  ready?: boolean;
};

// Bottom sheet below 768px, left sidebar panel from 768px up.
export function CafeDrawer({ cafes, totalCount, cities, city, onCity, query, onQuery, expanded, onToggle, showFilters, filters, onOpenFilters, onClearFilters, ready = true }: Props) {
  const { ref: sheetRef, reveal, motion, toggle: toggleSheet, onTransitionEnd } = useSheetDrag<HTMLElement>({ expanded, onToggle, defaultPeek: 300, peekPadding: 16 });
  const scrollRef = useRef<HTMLDivElement>(null);
  const filterCount = activeCount(filters);
  const listKey = cafes.map((c) => c.id).join();
  useScrollReveal(scrollRef, listKey);

  // Collapsing hides every card but the first, which makes the browser reset the list to the top. Remember where the
  // visitor had scrolled to and put it back when the list shows again (a different list starts at the top).
  // The cafe the collapsed drawer keeps showing: the one about as far down the list as the visitor had scrolled
  // (the newest cafe if they never scrolled, the last one if they reached the bottom).
  const [anchor, setAnchor] = useState({ index: 0, key: listKey });
  const anchorIndex = anchor.key === listKey ? Math.min(anchor.index, Math.max(cafes.length - 1, 0)) : 0;
  const saved = useRef({ top: 0, key: listKey, shown: reveal });
  useLayoutEffect(() => {
    const el = scrollRef.current;
    const s = saved.current;
    if (!el) return;
    if (s.key !== listKey) Object.assign(s, { key: listKey, top: 0 });
    if (reveal && !s.shown) el.scrollTop = s.top;
    s.shown = reveal;
  }, [reveal, listKey]);
  return (
    <section
      ref={sheetRef}
      data-sheet
      onTransitionEnd={onTransitionEnd}
      aria-label="Cafes"
      className={`pointer-events-auto flex flex-col bg-white shadow-[0_-4px_24px_rgba(0,0,0,0.16)] max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:top-[80px] max-md:translate-y-[var(--sheet-y,calc(100%-300px))] max-md:rounded-t-3xl max-md:will-change-transform md:min-h-0 md:flex-1 md:rounded-3xl md:shadow-[0_2px_16px_rgba(0,0,0,0.16)] ${ready ? "max-md:animate-sheet-in md:animate-drawer-in max-md:motion-reduce:animate-none md:motion-reduce:animate-none" : "invisible"} ${motion}`}
    >
      <SheetHandle expanded={expanded} onToggle={toggleSheet} expandLabel="Expand cafe list" collapseLabel="Collapse cafe list" />

      <div className="flex min-h-0 flex-1 flex-col gap-3 px-4 pb-[max(16px,env(safe-area-inset-bottom))] max-md:pt-1 md:py-4">
        <SearchField value={query} onChange={onQuery} />
        <div role="group" aria-label="Filter by city" className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
          {showFilters && <button
            type="button"
            onClick={onOpenFilters}
            aria-label={filterCount > 0 ? `Filters, ${filterCount} applied` : "Filters"}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-body-small md:hidden ${filterCount > 0 ? "border-brand-green bg-brand-green text-white" : "border-neutral-500 bg-white text-neutral-800"}`}
          >
            <IconAdjustmentsHorizontal size={16} aria-hidden className={filterCount > 0 ? "text-white" : "text-orange-500"} />
            Filters
            {filterCount > 0 && <span aria-hidden className="flex size-5 items-center justify-center rounded-full bg-orange-500 text-[11px] font-semibold text-white">{filterCount}</span>}
          </button>}
          {cities.map((c) => (
            <Chip key={c} selected={city === c} onClick={() => onCity(city === c ? null : c)}>
              {c}
            </Chip>
          ))}
        </div>
        <div ref={scrollRef} data-sheet-scroll onScroll={(e) => {
            if (!saved.current.shown) return;
            const el = e.currentTarget;
            saved.current.top = el.scrollTop;
            const room = el.scrollHeight - el.clientHeight;
            const index = room > 0 && cafes.length > 1 ? Math.round((Math.min(el.scrollTop, room) / room) * (cafes.length - 1)) : 0;
            setAnchor((a) => (a.index === index && a.key === listKey ? a : { index, key: listKey }));
          }} className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
          {totalCount === 0 && <p role="status" className="py-6 text-center text-body text-neutral-500">No cafes yet. Check back soon!</p>}
          {totalCount > 0 && cafes.length === 0 && (
            <p role="status" className="py-6 text-center text-body text-neutral-500">No cafes match your search{filterCount > 0 ? " and filters" : ""}.</p>
          )}
          {cafes.map((cafe, i) => {
            const card = (
              <CafeCard cafe={cafe} href={`/cafe/${cafe.slug}`} className={!reveal && i !== anchorIndex ? "max-md:hidden" : ""} />
            );
            // The card the collapsed sheet keeps showing marks how much of the sheet shows when collapsed.
            return i === anchorIndex ? <div key={cafe.id} data-peek-end>{card}</div> : <div key={cafe.id} className="contents">{card}</div>;
          })}
        </div>
        {showFilters && filterCount > 0 && (
          <button type="button" onClick={onClearFilters} className="h-12 shrink-0 rounded-full border border-neutral-500 bg-white text-body font-semibold text-neutral-800 md:hidden">
            Clear Filters ({filterCount})
          </button>
        )}
      </div>
    </section>
  );
}
