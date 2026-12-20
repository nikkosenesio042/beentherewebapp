"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { IconAdjustmentsHorizontal, IconChevronDown, IconChevronLeft, IconChevronRight, IconChevronUp, IconCurrencyPeso } from "@tabler/icons-react";
import { formatPeso, LAST_STOP, NO_FILTERS, priceActive, PRICE_STOPS, TAG_GROUPS, toggleTag, type Filters } from "@/lib/filters";
import { PriceRange } from "./PriceRange";
import { TagChip } from "./TagChip";
import { TagIcon } from "./TagIcon";

type Props = { filters: Filters; onChange: (f: Filters) => void; matches: number };

const CARD_WIDTH = 300;
const FADE = 48; // px: how far the fade reaches in from an edge where chips are cut off (a bit more than an arrow, so chips melt under it)
// The fades grow with the scroll position (see update below), so they never pop in or out.
const FADE_MASK = "linear-gradient(to right, transparent 0, #000 var(--fl), #000 calc(100% - var(--fr)), transparent 100%)";
// The arrows float over the ends of the row (they never take its space, so the chips never jump when one appears).
const arrowClass = "pointer-events-auto absolute top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-neutral-800 shadow-[0_2px_8px_rgba(0,0,0,0.16)] transition-[opacity,visibility] duration-200 motion-reduce:transition-none";

/**
 * Web (md and up): chips floating on the map, in ONE row. When the screen is too tight for all of them they scroll
 * sideways, with a left and a right arrow that appear only when there is more to see (like Google Maps).
 * Each chip opens a small card under it (kept outside the scrolling row, so it is never clipped); choices apply at once.
 */
export function MapFilterChips({ filters, onChange, matches }: Props) {
  const [open, setOpen] = useState<string | null>(null);
  const [cardLeft, setCardLeft] = useState(0);
  const [more, setMore] = useState({ left: false, right: false });
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const settling = useRef(false); // true just after a card opens: the scroll that brings its chip into view must not close it

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(null); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(null); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  const update = () => {
    const el = scroller.current;
    if (!el) return;
    const room = el.scrollWidth - el.clientWidth;
    el.style.setProperty("--fl", `${Math.round(Math.min(FADE, Math.max(0, el.scrollLeft)))}px`);
    el.style.setProperty("--fr", `${Math.round(Math.min(FADE, Math.max(0, room - el.scrollLeft)))}px`);
    const left = el.scrollLeft > 1;
    const right = el.scrollLeft < room - 1;
    setMore((m) => (m.left === left && m.right === right ? m : { left, right }));
  };
  useLayoutEffect(update);
  useEffect(() => {
    const el = scroller.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Where an arrow click is heading: the very end of the row, or a place on it. Some browsers (Safari) stop a smooth
  // scroll part-way, which left the visitor needing a second click, so once the row has stopped we finish the move.
  const goal = useRef<{ edge: 1 | -1 } | { at: number } | null>(null);
  const settleTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(settleTimer.current), []);

  function settle(tries: number) {
    window.clearTimeout(settleTimer.current);
    settleTimer.current = window.setTimeout(() => {
      const el = scroller.current;
      const g = goal.current;
      if (!el || !g) return;
      const max = Math.max(0, el.scrollWidth - el.clientWidth);
      const to = "edge" in g ? (g.edge > 0 ? max : 0) : Math.min(max, Math.max(0, g.at));
      if (Math.abs(el.scrollLeft - to) <= 1 || tries <= 0) { goal.current = null; return; }
      el.scrollTo({ left: to, behavior: "auto" }); // the last bit jumps (it is short) so nothing can cut it off again
      settle(tries - 1);
    }, 160);
  }

  function scrollBy(dir: 1 | -1) {
    const el = scroller.current;
    if (!el) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    // One page at a time, but when what is left is not much more than a page (the usual case, even with filters
    // applied and "Clear all" added), one click goes all the way to the end.
    const room = dir > 0 ? el.scrollWidth - el.clientWidth - el.scrollLeft : el.scrollLeft;
    const toEdge = room <= el.clientWidth * 1.5;
    const step = toEdge ? room : Math.max(160, el.clientWidth * 0.9);
    goal.current = toEdge ? { edge: dir } : { at: el.scrollLeft + dir * step };
    el.scrollBy({ left: dir * step, behavior: reduced ? "auto" : "smooth" });
    settle(3);
  }

  function toggle(id: string, button: HTMLElement) {
    if (open === id) { setOpen(null); return; }
    settling.current = true;
    window.setTimeout(() => { settling.current = false; }, 300);
    button.scrollIntoView?.({ inline: "nearest", block: "nearest" }); // a half-hidden chip slides fully into view first
    const box = root.current!.getBoundingClientRect();
    const chip = button.getBoundingClientRect();
    setCardLeft(Math.max(0, Math.min(chip.left - box.left, box.width - CARD_WIDTH)));
    setOpen(id);
  }

  const chips = [
    { id: "price", label: "Price range", icon: <IconCurrencyPeso size={16} aria-hidden />, count: priceActive(filters) ? 1 : 0,
      text: priceActive(filters) ? `${formatPeso(PRICE_STOPS[filters.priceFrom]).replace(".00", "").replace("₱ ", "₱")} – ${formatPeso(PRICE_STOPS[filters.priceTo], filters.priceTo === LAST_STOP).replace(".00", "").replace("₱ ", "₱")}` : "Price range" },
    ...TAG_GROUPS.map((g) => ({
      id: g.id, label: g.label, icon: <TagIcon name={g.icon} size={16} />, text: g.label,
      count: g.tags.filter((t) => filters.tags.includes(t.id)).length,
    })),
  ];
  const total = filters.tags.length + (priceActive(filters) ? 1 : 0);
  const group = (id: string) => TAG_GROUPS.find((g) => g.id === id);
  const clearGroup = (id: string) =>
    onChange(id === "price" ? { ...filters, priceFrom: 0, priceTo: LAST_STOP } : { ...filters, tags: filters.tags.filter((t) => !group(id)?.tags.some((x) => x.id === t)) });
  const current = chips.find((c) => c.id === open);

  return (
    <div ref={root} className="pointer-events-none absolute left-[488px] right-4 top-4 z-10 hidden md:block">
      <div className="relative">
        <div ref={scroller} data-chip-scroll style={{ maskImage: FADE_MASK, WebkitMaskImage: FADE_MASK, "--fl": "0px", "--fr": "0px" } as CSSProperties} onScroll={() => { update(); if (goal.current) settle(3); if (open && !settling.current) setOpen(null); }} onWheel={() => { goal.current = null; }} onTouchStart={() => { goal.current = null; }} onPointerDown={() => { goal.current = null; }} className="-my-2 flex items-start gap-2 overflow-x-auto px-1 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {chips.map((c) => {
            const isOpen = open === c.id;
            const on = c.count > 0;
            return (
              <button
                key={c.id} type="button" aria-expanded={isOpen} aria-controls={`filter-card-${c.id}`} aria-label={on ? `${c.label}, ${c.count} selected` : c.label}
                onClick={(e) => toggle(c.id, e.currentTarget)}
                className={`pointer-events-auto inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3 text-body-small shadow-[0_2px_8px_rgba(0,0,0,0.16)] ${on ? "border-brand-green bg-brand-green text-white" : "border-neutral-100 bg-white text-neutral-800"}`}
              >
                <span className={on ? "text-white" : "text-orange-500"}>{c.icon}</span>
                {c.text}
                {on && c.id !== "price" && <span aria-hidden className="flex size-5 items-center justify-center rounded-full bg-orange-500 text-[11px] font-semibold text-white">{c.count}</span>}
                {isOpen ? <IconChevronUp size={14} aria-hidden /> : <IconChevronDown size={14} aria-hidden />}
              </button>
            );
          })}
          {total > 0 && (
            <button type="button" onClick={() => { setOpen(null); onChange(NO_FILTERS); }} className="pointer-events-auto inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-white px-3 text-body-small font-semibold text-orange-600 shadow-[0_2px_8px_rgba(0,0,0,0.16)]">
              <IconAdjustmentsHorizontal size={16} aria-hidden /> Clear all
            </button>
          )}
        </div>
        <button type="button" aria-label="Scroll filters left" onClick={() => scrollBy(-1)} className={`${arrowClass} left-0 ${more.left ? "opacity-100" : "invisible opacity-0"}`}>
          <IconChevronLeft size={18} aria-hidden />
        </button>
        <button type="button" aria-label="Scroll filters right" onClick={() => scrollBy(1)} className={`${arrowClass} right-0 ${more.right ? "opacity-100" : "invisible opacity-0"}`}>
          <IconChevronRight size={18} aria-hidden />
        </button>
      </div>

      {current && (
        <div
          id={`filter-card-${current.id}`} role="group" aria-label={current.label}
          style={{ left: cardLeft, width: CARD_WIDTH }}
          className="pointer-events-auto absolute top-12 rounded-2xl bg-white p-4 shadow-[0_4px_24px_rgba(0,0,0,0.2)]"
        >
          {current.id === "price" ? (
            <>
              <h2 className="mb-1 text-body-small font-semibold text-neutral-600">Price range · per person</h2>
              <PriceRange compact from={filters.priceFrom} to={filters.priceTo} onChange={(priceFrom, priceTo) => onChange({ ...filters, priceFrom, priceTo })} />
            </>
          ) : (
            <div className="flex flex-wrap gap-2">
              {group(current.id)?.tags.map((t) => (
                <TagChip key={t.id} label={t.label} icon={t.icon} selected={filters.tags.includes(t.id)} onClick={() => onChange(toggleTag(filters, t.id))} />
              ))}
            </div>
          )}
          <div className="mt-3 flex items-center justify-between text-body-small">
            <button type="button" disabled={current.count === 0} onClick={() => clearGroup(current.id)} className="font-semibold text-orange-600 underline disabled:text-neutral-300 disabled:no-underline">
              Clear
            </button>
            <span role="status" className="text-neutral-600">{matches} {matches === 1 ? "cafe matches" : "cafes match"}</span>
          </div>
        </div>
      )}
    </div>
  );
}
