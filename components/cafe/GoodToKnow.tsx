"use client";

import { useId, useState } from "react";
import { IconChevronDown, IconChevronUp } from "@tabler/icons-react";
import { TagIcon } from "@/components/filters/TagIcon";
import { ALL_TAGS } from "@/lib/filters";

const FIRST = 6;

/** The cafe's good-to-know tags: six at first, all of them once the heading is tapped (no heading button when there are six or fewer). */
export function GoodToKnow({ tags }: { tags: string[] }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const list = ALL_TAGS.filter((t) => tags.includes(t.id));
  if (list.length === 0) return null;
  const collapsible = list.length > FIRST;
  const shown = collapsible && !open ? list.slice(0, FIRST) : list;
  return (
    // The whole grey frame toggles (the heading button stays the keyboard and screen-reader control).
    <section
      data-testid="good-to-know"
      onClick={collapsible ? () => setOpen((o) => !o) : undefined}
      className={`mb-3 rounded-2xl bg-neutral-50 p-3 ${collapsible ? "cursor-pointer" : ""}`}
    >
      {collapsible ? (
        <button
          type="button" aria-expanded={open} aria-controls={id} onClick={(e) => { e.stopPropagation(); setOpen(!open); }}
          className={`mb-3 flex w-full cursor-pointer items-center justify-between py-1 text-left text-h2 ${open ? "text-orange-700" : "text-neutral-800"}`}
        >
          Good to know
          {open ? <IconChevronUp size={20} className="text-orange-500" aria-hidden /> : <IconChevronDown size={20} className="text-orange-500" aria-hidden />}
        </button>
      ) : (
        <h2 className="mb-3 py-1 text-h2 text-neutral-800">Good to know</h2>
      )}
      <ul id={id} aria-label="Good to know" className="flex flex-wrap gap-2">
        {shown.map((t) => (
          <li key={t.id} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-neutral-500 bg-white px-3 text-body-small text-neutral-800">
            <TagIcon name={t.icon} size={16} className="text-orange-500" />
            {t.label}
          </li>
        ))}
      </ul>
    </section>
  );
}
