"use client";

import { IconX } from "@tabler/icons-react";
import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from "react";

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

type Props = { open: boolean; onClose: () => void; title: string; children: ReactNode; titleClassName?: string; icon?: ReactNode; media?: ReactNode; showClose?: boolean };

export function Modal({ open, onClose, title, children, titleClassName = "mb-3 text-h1 text-neutral-800", icon, media, showClose = false }: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const first = panel.current?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? panel.current)?.focus();
    return () => opener?.focus();
  }, [open]);

  if (!open) return null;

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== "Tab") return;
    const items = Array.from(panel.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
    if (items.length === 0) {
      e.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === panel.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onKeyDown={onKeyDown}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`relative w-full max-w-sm rounded-3xl bg-white outline-none ${media ? "overflow-hidden" : "p-6"}`}
      >
        {media}
        <div className={media ? "p-6" : undefined}>
          {icon}
          <h2 id={titleId} className={titleClassName}>{title}</h2>
          {children}
        </div>
        {showClose && (
          // Last in the DOM so focus lands on the form first; it sits in the top-right corner.
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="absolute right-2 top-2 flex size-10 items-center justify-center rounded-full text-neutral-500 hover:bg-neutral-50 hover:text-neutral-800"
          >
            <IconX size={20} aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}
