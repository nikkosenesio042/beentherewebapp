"use client";

import { useId } from "react";
import { formatPeso, LAST_STOP, PRICE_MAX, PRICE_MIN, PRICE_STOPS } from "@/lib/filters";

type Props = { from: number; to: number; onChange: (from: number, to: number) => void; compact?: boolean };

/** Two handles on one bar: the lowest and highest price per person a visitor wants. Values are stops (see PRICE_STOPS). */
export function PriceRange({ from, to, onChange, compact = false }: Props) {
  const id = useId();
  const pct = (i: number) => (i / LAST_STOP) * 100;
  const amount = `${formatPeso(PRICE_STOPS[from])} - ${formatPeso(PRICE_STOPS[to], to === LAST_STOP)}`;
  return (
    <div>
      <p id={`${id}-amount`} aria-live="polite" className={`${compact ? "text-h2" : "text-h1"} text-neutral-800`}>{amount}</p>
      <div className="relative mt-2 h-11" data-price-range>
        <div className="absolute inset-x-3 top-1/2 h-1 -translate-y-1/2 rounded-full bg-neutral-100" />
        <div
          className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-orange-500"
          style={{ left: `calc(12px + (100% - 24px) * ${pct(from) / 100})`, right: `calc(12px + (100% - 24px) * ${1 - pct(to) / 100})` }}
        />
        <input
          type="range" min={0} max={LAST_STOP} step={1} value={from} aria-label="Minimum price per person"
          aria-valuetext={formatPeso(PRICE_STOPS[from])} className={`range-dual ${from > LAST_STOP / 2 ? "z-20" : "z-10"}`}
          onChange={(e) => onChange(Math.min(Number(e.target.value), to), to)}
        />
        <input
          type="range" min={0} max={LAST_STOP} step={1} value={to} aria-label="Maximum price per person"
          aria-valuetext={formatPeso(PRICE_STOPS[to], to === LAST_STOP)} className="range-dual z-10"
          onChange={(e) => onChange(from, Math.max(Number(e.target.value), from))}
        />
      </div>
      <div className="flex justify-between text-body-small text-neutral-600">
        <span>Minimum<br />{formatPeso(PRICE_MIN).replace(".00", "")}</span>
        <span className="text-right">Maximum<br />{formatPeso(PRICE_MAX, true).replace(".00", "")}</span>
      </div>
    </div>
  );
}
