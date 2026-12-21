"use client";

import { useMemo, type CSSProperties } from "react";
import { CoverImg } from "@/components/ui/CoverImg";
import { projectPins } from "@/lib/geo";
import { pinBorderColor, pinDelayMs } from "./pinElement";
import type { MapProps } from "./GoogleMap";

// Phase A stand-in for Google Maps (no API key yet): a quiet map-like backdrop with the real pins.
export function PlaceholderMap({
  cafes,
  borders,
  onSelect,
}: Pick<MapProps, "cafes" | "borders" | "onSelect">) {
  const pos = useMemo(() => projectPins(cafes), [cafes]);
  return (
    <div className="relative size-full overflow-hidden bg-[#e8efe9]">
      <svg
        aria-hidden="true"
        className="absolute inset-0 size-full"
        viewBox="0 0 400 800"
        preserveAspectRatio="xMidYMid slice"
      >
        <path
          d="M-20 560 C 80 520, 140 640, 240 600 S 380 520, 430 560 L430 820 L-20 820Z"
          fill="#d6e6f0"
        />
        <ellipse cx="90" cy="180" rx="70" ry="48" fill="#d3e5d3" />
        <ellipse cx="320" cy="360" rx="60" ry="40" fill="#d3e5d3" />
        <g stroke="#ffffff" strokeWidth="9" fill="none" strokeLinecap="round">
          <path d="M-10 120 L410 260" />
          <path d="M-10 420 L410 330" />
          <path d="M120 -10 L180 810" />
          <path d="M300 -10 L250 810" />
        </g>
        <g stroke="#f7faf7" strokeWidth="4" fill="none" strokeLinecap="round">
          <path d="M-10 250 L410 180" />
          <path d="M-10 640 L410 700" />
          <path d="M20 -10 L60 810" />
          <path d="M370 -10 L350 810" />
        </g>
      </svg>
      {/* Pins live in the area not covered by the drawer/sidebar, like the real map's fit padding. */}
      <div className="absolute inset-x-0 bottom-[300px] top-[88px] md:inset-y-0 md:left-[456px] md:right-0 md:top-0 md:bottom-0">
        {cafes.map((c, i) => (
          <button
            key={c.id}
            type="button"
            aria-label={c.name}
            onClick={() => onSelect(c.slug)}
            style={{
              left: `${pos[c.id].x}%`,
              top: `${pos[c.id].y}%`,
              "--pin-delay": `${pinDelayMs(i)}ms`,
              borderColor: pinBorderColor(borders[c.id] ?? "orange"),
            } as CSSProperties}
            className="pin-enter absolute h-14 w-[42px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-xl border-[3px] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.3)]"
          >
            <CoverImg
              thumb={c.coverThumbUrl}
              full={c.coverImageUrl}
              alt=""
              className="size-full object-cover"
            />
          </button>
        ))}
      </div>
      <p
        aria-hidden="true"
        className="absolute right-3 top-[80px] rounded-full bg-white/80 px-3 py-1 text-body-small text-neutral-500 md:top-4"
      >
        Placeholder map
      </p>
    </div>
  );
}
