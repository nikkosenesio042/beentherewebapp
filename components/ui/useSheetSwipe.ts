"use client";

import { useRef, type TouchEvent } from "react";

const SWIPE_THRESHOLD = 40;

/**
 * Lets a bottom sheet be swiped from anywhere on its surface, not just the handle.
 * Swipe up expands; swipe down collapses — unless the touch started inside a
 * scrollable region (`data-sheet-scroll`) that is scrolled down, so the user can scroll back up.
 * Uses passive touch events, so native scrolling is never blocked.
 */
export function useSheetSwipe(onToggle: (expanded: boolean) => void) {
  const start = useRef<{ y: number; scrolled: boolean } | null>(null);

  return {
    onTouchStart(e: TouchEvent) {
      const scroller = (e.target as Element).closest?.("[data-sheet-scroll]") as HTMLElement | null;
      start.current = { y: e.touches[0].clientY, scrolled: !!scroller && scroller.scrollTop > 0 };
    },
    onTouchEnd(e: TouchEvent) {
      const s = start.current;
      start.current = null;
      if (!s) return;
      const dy = e.changedTouches[0].clientY - s.y;
      if (dy < -SWIPE_THRESHOLD) onToggle(true);
      else if (dy > SWIPE_THRESHOLD && !s.scrolled) onToggle(false);
    },
    onTouchCancel() {
      start.current = null;
    },
  };
}
