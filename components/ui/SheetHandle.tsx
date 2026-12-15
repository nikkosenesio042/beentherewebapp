"use client";

import { useRef } from "react";

const DRAG_THRESHOLD = 40;

type Props = {
  expanded: boolean;
  onToggle: (expanded: boolean) => void;
  expandLabel: string;
  collapseLabel: string;
};

/** Drag handle of a bottom sheet: drag up/down, tap, or press to toggle. Hidden from 768px up. */
export function SheetHandle({ expanded, onToggle, expandLabel, collapseLabel }: Props) {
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
    <button
      type="button"
      aria-expanded={expanded}
      aria-label={expanded ? collapseLabel : expandLabel}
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
  );
}
