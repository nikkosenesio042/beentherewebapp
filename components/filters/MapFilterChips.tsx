"use client";

import { useEffect, useRef, useState } from "react";
import { IconAdjustmentsHorizontal, IconChevronDown, IconChevronUp, IconCurrencyPeso } from "@tabler/icons-react";
import { formatPeso, LAST_STOP, NO_FILTERS, priceActive, PRICE_STOPS, TAG_GROUPS, toggleTag, type Filters } from "@/lib/filters";
import { PriceRange } from "./PriceRange";
import { TagChip } from "./TagChip";
import { TagIcon } from "./TagIcon";

type Props = { filters: Filters; onChange: (f: Filters) => void; matches: number };

/** Web (md and up): five chips floating on the map. Each opens a small card under it; choices apply at once. */
export function MapFilterChips({ filters, onChange, matches }: Props) {
  const [open, setOpen] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(null); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(null); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  const chips = [
    { id: "price", label: "Price range", icon: <IconCurrencyPeso size={16} aria-hidden />, count: priceActive(filters) ? 1 : 0,
      text: priceActive(filters) ? `${formatPeso(PRICE_STOPS[filters.priceFrom]).replace(".00", "").replace("₱ ", "₱")} – ${formatPeso(PRICE_STOPS[filters.priceTo], filters.priceTo === LAST_STOP).replace(".00", "").replace("₱ ", "₱")}` : "Price range" },
    ...TAG_GROUPS.map((g) => ({
      id: g.id, label: g.label, icon: <TagIcon name={g.icon} size={16} />, text: g.label,
      count: g.tags.filter((t) => filters.tags.includes(t.id)).length,
    })),
  ];

  return (
    <div ref={root} className="pointer-events-none absolute left-[488px] top-4 z-10 hidden items-start gap-2 md:flex">
      {chips.map((c) => {
        const isOpen = open === c.id;
        const on = c.count > 0;
        return (
          <div key={c.id} className="pointer-events-auto relative">
            <button
              type="button" aria-expanded={isOpen} aria-controls={`filter-card-${c.id}`} aria-label={on ? `${c.label}, ${c.count} selected` : c.label}
              onClick={() => setOpen(isOpen ? null : c.id)}
              className={`inline-flex h-10 items-center gap-1.5 rounded-full border px-3 text-body-small shadow-[0_2px_8px_rgba(0,0,0,0.16)] ${on ? "border-brand-green bg-brand-green text-white" : "border-neutral-100 bg-white text-neutral-800"}`}
            >
              <span className={on ? "text-white" : "text-orange-500"}>{c.icon}</span>
              {c.text}
              {on && c.id !== "price" && <span aria-hidden className="flex size-5 items-center justify-center rounded-full bg-orange-500 text-[11px] font-semibold text-white">{c.count}</span>}
              {isOpen ? <IconChevronUp size={14} aria-hidden /> : <IconChevronDown size={14} aria-hidden />}
            </button>
            {isOpen && (
              <div id={`filter-card-${c.id}`} role="group" aria-label={c.label} className="absolute left-0 top-12 w-[300px] rounded-2xl bg-white p-4 shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                {c.id === "price" ? (
                  <>
                    <h2 className="mb-1 text-body-small font-semibold text-neutral-600">Price range · per person</h2>
                    <PriceRange compact from={filters.priceFrom} to={filters.priceTo} onChange={(priceFrom, priceTo) => onChange({ ...filters, priceFrom, priceTo })} />
                  </>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {TAG_GROUPS.find((g) => g.id === c.id)?.tags.map((t) => (
                      <TagChip key={t.id} label={t.label} icon={t.icon} selected={filters.tags.includes(t.id)} onClick={() => onChange(toggleTag(filters, t.id))} />
                    ))}
                  </div>
                )}
                <div className="mt-3 flex items-center justify-between text-body-small">
                  <button
                    type="button"
                    disabled={!on}
                    onClick={() => onChange(c.id === "price" ? { ...filters, priceFrom: 0, priceTo: LAST_STOP } : { ...filters, tags: filters.tags.filter((t) => !TAG_GROUPS.find((g) => g.id === c.id)?.tags.some((x) => x.id === t)) })}
                    className="font-semibold text-orange-600 underline disabled:text-neutral-300 disabled:no-underline"
                  >
                    Clear
                  </button>
                  <span role="status" className="text-neutral-600">{matches} {matches === 1 ? "cafe matches" : "cafes match"}</span>
                </div>
              </div>
            )}
          </div>
        );
      })}
      {filters.tags.length + (priceActive(filters) ? 1 : 0) > 0 && (
        <button type="button" onClick={() => { setOpen(null); onChange(NO_FILTERS); }} className="pointer-events-auto inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-3 text-body-small font-semibold text-orange-600 shadow-[0_2px_8px_rgba(0,0,0,0.16)]">
          <IconAdjustmentsHorizontal size={16} aria-hidden /> Clear all
        </button>
      )}
    </div>
  );
}
