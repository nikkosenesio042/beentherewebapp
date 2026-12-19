"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type TransitionEvent } from "react";

type Phase = "rest" | "drag" | "settle";

const SLOP = 6; // px before a touch counts as a drag (so taps still open cafes)
const FLICK = 0.5; // px per ms: a quick flick goes its way even if it did not travel far
const FLICK_WINDOW = 100; // ms of recent movement used to judge speed
const MIN_PEEK = 160; // most px of a sheet that always stay showing when collapsed (a sheet whose own peek is smaller keeps that), so it can never slide out of reach
const OPEN_DISTANCE = 100; // px a sheet must be pulled (at most; a quarter of its travel if that is shorter) to open or close, however slowly
const SETTLE_MS = 450; // safety net if no transitionend arrives (e.g. reduced motion)

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

type Options = {
  expanded: boolean;
  onToggle: (expanded: boolean) => void;
  /** Height (px) of the visible part when collapsed, until the real height is measured. */
  defaultPeek: number;
  /** Extra space (px) under the element marked `data-peek-end` when measuring the collapsed height. */
  peekPadding?: number;
};

/**
 * A bottom sheet that follows the finger. The sheet is always full height and is moved with
 * `translateY(var(--sheet-y))` (phone sizes only, set by the component's classes): 0 = fully open,
 * `collapsedY` = only the peek shows. While dragging, the position is written straight to the DOM
 * (no re-render per touch move). On release it snaps open or closed with a short glide.
 *
 * Touch rules: a collapsed sheet always drags; an open sheet only drags down from the top of its
 * scroll area, so the content can still scroll. Page scrolling is blocked only while dragging.
 */
export function useSheetDrag<T extends HTMLElement>({ expanded, onToggle, defaultPeek, peekPadding = 0 }: Options) {
  const ref = useRef<T>(null);
  const [phase, setPhase] = useState<Phase>("rest");
  const phaseRef = useRef<Phase>("rest");
  const peek = useRef(defaultPeek);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const live = useRef({ expanded, onToggle });

  useEffect(() => {
    live.current = { expanded, onToggle };
  });

  const changePhase = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);

  // How far down the collapsed sheet rests. The visible part is never smaller than the sheet's minimum peek, whatever was measured.
  const minPeek = Math.min(MIN_PEEK, defaultPeek);
  const collapsedY = useCallback(() => {
    const h = ref.current?.offsetHeight ?? 0;
    return Math.max(0, h - Math.min(h, Math.max(minPeek, peek.current)));
  }, [minPeek]);
  const setY = useCallback((px: number) => ref.current?.style.setProperty("--sheet-y", `${px}px`), []);

  const toggle = useCallback(
    (next: boolean) => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => changePhase("rest"), SETTLE_MS);
      changePhase("settle");
      setY(next ? 0 : collapsedY());
      live.current.onToggle(next);
    },
    [changePhase, collapsedY, setY],
  );

  // Keep the resting position right after every render (also measures the collapsed height).
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (phase === "rest" && !expanded) {
      const end = el.querySelector("[data-peek-end]");
      const r = end?.getBoundingClientRect();
      // If the list is scrolled, the first card has moved up by that much: put it back before measuring. Without this
      // a scrolled list measured a tiny peek and the sheet slid almost (or completely) out of sight.
      const scrolled = (el.querySelector("[data-sheet-scroll]") as HTMLElement | null)?.scrollTop ?? 0;
      if (r && r.height > 0) peek.current = r.bottom + scrolled - el.getBoundingClientRect().top + peekPadding;
    }
    if (phase !== "drag") setY(expanded ? 0 : collapsedY());
  });

  useEffect(() => {
    const onResize = () => {
      if (phaseRef.current !== "drag") setY(live.current.expanded ? 0 : collapsedY());
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [collapsedY, setY]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    type Gesture = { open: boolean; y0: number; startY: number; drag: boolean | null; scrolledDown: boolean; samples: { y: number; t: number }[]; pos: number };
    let g: Gesture | null = null;

    const start = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        g = null;
        return;
      }
      const scroller = (e.target as Element).closest?.("[data-sheet-scroll]") as HTMLElement | null;
      const y0 = e.touches[0].clientY;
      const t = performance.now();
      const startY = live.current.expanded ? 0 : collapsedY();
      g = { open: live.current.expanded, y0, startY, drag: null, scrolledDown: !!scroller && scroller.scrollTop > 0, samples: [{ y: y0, t }], pos: startY };
    };

    const move = (e: TouchEvent) => {
      if (!g || e.touches.length !== 1) return;
      const cy = e.touches[0].clientY;
      const dy = cy - g.y0;
      if (g.drag === null) {
        if (Math.abs(dy) < SLOP) return;
        // Open: only a pull down from the top of the list closes it. Collapsed: only a pull up opens it; a pull further down has nowhere to go, so it is left alone.
        g.drag = live.current.expanded ? dy > 0 && !g.scrolledDown : dy < 0;
        if (g.drag) {
          if (timer.current) clearTimeout(timer.current);
          changePhase("drag");
        }
      }
      if (!g.drag) return;
      e.preventDefault();
      g.pos = clamp(g.startY + dy, 0, collapsedY());
      setY(g.pos);
      const t = performance.now();
      g.samples.push({ y: cy, t });
      while (g.samples.length > 2 && t - g.samples[1].t > FLICK_WINDOW) g.samples.shift();
    };

    const end = () => {
      const done = g;
      g = null;
      if (!done?.drag) return;
      const max = collapsedY();
      const first = done.samples[0];
      const last = done.samples[done.samples.length - 1];
      const v = (last.y - first.y) / Math.max(last.t - first.t, 1); // px/ms over the last moments, negative = up
      const flicked = Math.abs(v) > FLICK && Math.abs(done.pos - done.startY) > 10;
      const moved = done.pos - done.startY; // negative = up
      const need = Math.min(max / 4, OPEN_DISTANCE);
      toggle(flicked ? v < 0 : done.open ? moved < need : -moved >= need);
    };

    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", end, { passive: true });
    el.addEventListener("touchcancel", end, { passive: true });
    return () => {
      el.removeEventListener("touchstart", start);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", end);
      el.removeEventListener("touchcancel", end);
    };
  }, [changePhase, collapsedY, setY, toggle]);

  return {
    ref,
    toggle,
    /** True while the sheet is open, being dragged or gliding: show everything. Collapsed and settled: hide what is below the peek. */
    reveal: expanded || phase !== "rest",
    /** Phone-size motion classes: no transition while the finger is down, a short glide otherwise. */
    motion:
      phase === "drag"
        ? "max-md:transition-none"
        : "max-md:transition-transform max-md:duration-300 max-md:ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none",
    onTransitionEnd(e: TransitionEvent) {
      if (e.target === e.currentTarget && phaseRef.current === "settle") {
        if (timer.current) clearTimeout(timer.current);
        changePhase("rest");
      }
    },
  };
}
