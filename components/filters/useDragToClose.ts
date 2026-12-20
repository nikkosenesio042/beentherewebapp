"use client";

import { useEffect, useRef, type RefObject } from "react";

const SLOP = 6; // px before a touch counts as a drag (so taps still work)
const FLICK = 0.5; // px per ms: a quick flick closes it even if it did not travel far
const FLICK_WINDOW = 100; // ms of recent movement used to judge speed
const CLOSE_DISTANCE = 100; // px the panel must be pulled down (at most; a quarter of its height if that is shorter) to close, however slowly
const GLIDE_MS = 240;

/**
 * Pull-down-to-close for a bottom panel on a phone, with the same feel as the cafe list drawer: the panel follows the
 * finger, and lets go either closing (a quarter of its height or 100px, or a flick) or springing back.
 * A pull only starts from the top of the scrolling list (so the list can still scroll) and never from a slider handle.
 * The dim backdrop (the panel's parent) fades with the pull.
 */
export function useDragToClose(panel: RefObject<HTMLElement | null>, onClose: () => void) {
  const close = useRef(onClose); // always the latest, so a re-render in the middle of the glide cannot lose the close
  useEffect(() => { close.current = onClose; });
  useEffect(() => {
    const el = panel.current;
    const backdrop = el?.parentElement;
    if (!el || !backdrop) return;
    type Gesture = { y0: number; scrolledDown: boolean; drag: boolean | null; pos: number; samples: { y: number; t: number }[] };
    let g: Gesture | null = null;
    let timer: number | undefined;
    const dim = (pos: number) => backdrop.style.setProperty("--dim", String(Math.max(0, 1 - pos / Math.max(el.offsetHeight, 1))));

    const start = (e: TouchEvent) => {
      const target = e.target as Element;
      if (e.touches.length !== 1 || target.closest?.('input[type="range"]')) { g = null; return; }
      window.clearTimeout(timer);
      const scroller = target.closest?.("[data-filter-scroll]") as HTMLElement | null;
      const y0 = e.touches[0].clientY;
      g = { y0, scrolledDown: !!scroller && scroller.scrollTop > 0, drag: null, pos: 0, samples: [{ y: y0, t: performance.now() }] };
    };

    const move = (e: TouchEvent) => {
      if (!g || e.touches.length !== 1) return;
      const cy = e.touches[0].clientY;
      const dy = cy - g.y0;
      if (g.drag === null) {
        if (Math.abs(dy) < SLOP) return;
        g.drag = dy > 0 && !g.scrolledDown; // only a pull down, and only from the top of the list
        if (g.drag) el.style.transition = "none";
      }
      if (!g.drag) return;
      e.preventDefault();
      g.pos = Math.max(0, dy);
      el.style.transform = `translateY(${g.pos}px)`;
      dim(g.pos);
      const t = performance.now();
      g.samples.push({ y: cy, t });
      while (g.samples.length > 2 && t - g.samples[1].t > FLICK_WINDOW) g.samples.shift();
    };

    const end = () => {
      const done = g;
      g = null;
      if (!done?.drag) return;
      const first = done.samples[0];
      const last = done.samples[done.samples.length - 1];
      const v = (last.y - first.y) / Math.max(last.t - first.t, 1); // px/ms, positive = down
      const need = Math.min(el.offsetHeight / 4, CLOSE_DISTANCE);
      const closing = (v > FLICK && done.pos > 10) || done.pos >= need;
      const glide = `transform ${GLIDE_MS}ms cubic-bezier(0.32, 0.72, 0, 1)`;
      el.style.transition = glide;
      backdrop.style.transition = `background-color ${GLIDE_MS}ms ease-out`;
      if (closing) {
        el.style.transform = `translateY(${el.offsetHeight}px)`;
        dim(el.offsetHeight);
        timer = window.setTimeout(() => close.current(), GLIDE_MS);
      } else {
        el.style.transform = "";
        backdrop.style.setProperty("--dim", "1");
      }
    };

    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", end);
    el.addEventListener("touchcancel", end);
    return () => {
      window.clearTimeout(timer);
      el.removeEventListener("touchstart", start);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", end);
      el.removeEventListener("touchcancel", end);
    };
  }, [panel]);
}
