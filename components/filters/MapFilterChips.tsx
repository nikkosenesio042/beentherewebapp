"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { IconAdjustmentsHorizontal, IconChevronDown, IconChevronLeft, IconChevronRight, IconChevronUp, IconCurrencyPeso } from "@tabler/icons-react";
import { formatPeso, LAST_STOP, NO_FILTERS, priceActive, PRICE_STOPS, TAG_GROUPS, toggleTag, type Filters } from "@/lib/filters";
import { PriceRange } from "./PriceRange";
import { TagChip } from "./TagChip";
import { TagIcon } from "./TagIcon";

type Props = { filters: Filters; onChange: (f: Filters) => void; matches: number; /** True while a cafe's details cover the map: the chips step out of sight (and out of the tab order) without remounting. */ hidden?: boolean };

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
export function MapFilterChips({ filters, onChange, matches, hidden = false }: Props) {
  const [open, setOpen] = useState<string | null>(null);
  const [cardLeft, setCardLeft] = useState(0);
  const [more, setMore] = useState({ left: false, right: false });
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null); // the chip that opened the card (Escape gives focus back to it)
  const cardRef = useRef<HTMLDivElement>(null);
  const settling = useRef(false); // true just after a card opens: the scroll that brings its chip into view must not close it

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(null); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(null); opener.current?.focus({ preventScroll: true }); } };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  // Opening a card moves focus to its first choice, so a keyboard user does not have to Tab past every other chip.
  useEffect(() => {
    if (open) cardRef.current?.querySelector<HTMLElement>("button:not([disabled]), input")?.focus({ preventScroll: true });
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

  // Arrow clicks glide the row with our own frame-by-frame animation, not the browser's smooth scrolling (Safari
  // can stall that part-way, which looked like a flick). Touching, wheeling or pressing the row stops the glide.
  const glide = useRef<number | undefined>(undefined);
  const stopGlide = () => { if (glide.current !== undefined) { cancelAnimationFrame(glide.current); glide.current = undefined; } };
  useEffect(() => stopGlide, []);

  function scrollBy(dir: 1 | -1) {
    const el = scroller.current;
    if (!el) return;
    stopGlide();
    const max = () => Math.max(0, el.scrollWidth - el.clientWidth);
    // One page at a time, but when what is left is not much more than a page (the usual case, even with filters
    // applied and "Clear all" added), one click goes all the way to the end.
    const room = dir > 0 ? max() - el.scrollLeft : el.scrollLeft;
    const toEdge = room <= el.clientWidth * 1.5;
    const from = el.scrollLeft;
    const aim = () => (toEdge ? (dir > 0 ? max() : 0) : Math.min(max(), Math.max(0, from + dir * Math.max(160, el.clientWidth * 0.9))));
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) { el.scrollLeft = aim(); return; }
    const duration = Math.min(600, 280 + Math.abs(aim() - from) * 0.4);
    const t0 = performance.now();
    const frame = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - (1 - p) ** 3; // fast start, gentle stop
      el.scrollLeft = from + (aim() - from) * eased;
      glide.current = p < 1 ? requestAnimationFrame(frame) : undefined;
    };
    glide.current = requestAnimationFrame(frame);
  }

  function toggle(id: string, button: HTMLElement) {
    if (open === id) { setOpen(null); return; }
    opener.current = button;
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
    <div ref={root} data-filter-chips style={{ animationDelay: "120ms" }} className={`pointer-events-none absolute left-[488px] right-4 top-4 z-10 hidden animate-nav-in motion-reduce:animate-none md:block ${hidden ? "invisible" : ""}`}>
      <div className="relative">
        <div ref={scroller} data-chip-scroll style={{ maskImage: FADE_MASK, WebkitMaskImage: FADE_MASK, "--fl": "0px", "--fr": "0px" } as CSSProperties} onScroll={() => { update(); if (open && !settling.current) setOpen(null); }} onWheel={stopGlide} onTouchStart={stopGlide} onPointerDown={stopGlide} className="-my-2 flex items-start gap-2 overflow-x-auto px-1 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
            <button type="button" onClick={() => { setOpen(null); onChange(NO_FILTERS); }} className="pointer-events-auto inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-white px-3 text-body-small font-semibold text-orange-700 shadow-[0_2px_8px_rgba(0,0,0,0.16)]">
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
          ref={cardRef} id={`filter-card-${current.id}`} role="group" aria-label={current.label}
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
            <button type="button" disabled={current.count === 0} onClick={() => clearGroup(current.id)} className="font-semibold text-orange-700 underline disabled:text-neutral-300 disabled:no-underline">
              Clear
            </button>
            <span role="status" className="text-neutral-600">{matches} {matches === 1 ? "cafe matches" : "cafes match"}</span>
          </div>
        </div>
      )}
    </div>
  );
}
