"use client";

import { useRef } from "react";
import { CafeCard } from "@/components/ui/CafeCard";
import { Chip } from "@/components/ui/Chip";
import { SearchField } from "@/components/ui/SearchField";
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
};

const DRAG_THRESHOLD = 40;

// Bottom sheet below 768px, left sidebar panel from 768px up.
export function CafeDrawer({ cafes, totalCount, cities, city, onCity, query, onQuery, expanded, onToggle }: Props) {
  const startY = useRef<number | null>(null);

  function release(clientY: number) {
    if (startY.current === null) return;
    const dy = clientY - startY.current;
    startY.current = null;
    if (dy < -DRAG_THRESHOLD) onToggle(true);
    else if (dy > DRAG_THRESHOLD) onToggle(false);
    else onToggle(!expanded);
  }

  return (
    <section
      aria-label="Cafes"
      className={`pointer-events-auto flex flex-col bg-white shadow-[0_-4px_24px_rgba(0,0,0,0.16)] max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:rounded-t-3xl md:min-h-0 md:flex-1 md:rounded-3xl md:shadow-[0_2px_16px_rgba(0,0,0,0.16)] ${expanded ? "max-md:top-[72px]" : ""}`}
    >
      <button
        type="button"
        aria-expanded={expanded}
        aria-label={expanded ? "Collapse cafe list" : "Expand cafe list"}
        onPointerDown={(e) => {
          startY.current = e.clientY;
          e.currentTarget.setPointerCapture?.(e.pointerId);
        }}
        onPointerUp={(e) => release(e.clientY)}
        onPointerCancel={() => (startY.current = null)}
        onClick={(e) => {
          // Keyboard/assistive activation has no pointer position (detail 0): toggle directly.
          if (e.detail === 0) onToggle(!expanded);
        }}
        className="flex h-6 w-full shrink-0 touch-none items-center justify-center md:hidden"
      >
        <span className="h-1 w-10 rounded-full bg-neutral-300" />
      </button>

      <div className="flex min-h-0 flex-1 flex-col gap-3 px-4 pb-[max(16px,env(safe-area-inset-bottom))] max-md:pt-1 md:py-4">
        <SearchField value={query} onChange={onQuery} />
        {cities.length > 0 && (
          <div role="group" aria-label="Filter by city" className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
            {cities.map((c) => (
              <Chip key={c} selected={city === c} onClick={() => onCity(city === c ? null : c)}>
                {c}
              </Chip>
            ))}
          </div>
        )}
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
          {totalCount === 0 && <p role="status" className="py-6 text-center text-body text-neutral-500">No cafes yet. Check back soon!</p>}
          {totalCount > 0 && cafes.length === 0 && (
            <p role="status" className="py-6 text-center text-body text-neutral-500">No cafes match your search.</p>
          )}
          {cafes.map((cafe, i) => (
            <CafeCard
              key={cafe.id}
              cafe={cafe}
              href={`/cafe/${cafe.slug}`}
              className={!expanded && i > 0 ? "max-md:hidden" : ""}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
