"use client";

type Props = {
  expanded: boolean;
  onToggle: (expanded: boolean) => void;
  expandLabel: string;
  collapseLabel: string;
};

/**
 * Handle of a bottom sheet: tap or press to toggle. Dragging is handled by the sheet itself
 * (the touch starts here and bubbles up), so the handle only needs to be a big, labelled target. Hidden from 768px up.
 */
export function SheetHandle({ expanded, onToggle, expandLabel, collapseLabel }: Props) {
  return (
    <button
      type="button"
      aria-expanded={expanded}
      aria-label={expanded ? collapseLabel : expandLabel}
      onClick={() => onToggle(!expanded)}
      className="flex h-6 w-full shrink-0 touch-none items-center justify-center md:hidden"
    >
      <span className="h-1 w-10 rounded-full bg-neutral-300" />
    </button>
  );
}
