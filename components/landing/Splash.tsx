"use client";

import { useEffect, useRef } from "react";
import { BEEN, BY, NIK_ZEL, SUN, THERE } from "./splashLogoPaths";

/** How long the logo is on screen at least, so it is written out in full and has a beat to rest. */
export const SPLASH_MIN_MS = 2100;
/** If the browser never says the fade has ended, take the splash away after this long. */
const REMOVE_AFTER_MS = 1500;

/**
 * The opening screen: brand green; 'been', 'there' and the tagline are written on, then the sun rises behind them. When `leaving` it eases out
 * over the page, which is arriving at the same moment. Drawn on the server too, so it is there from the first paint.
 */
export function Splash({ leaving, onGone }: { leaving: boolean; onGone: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!leaving || !el) return;
    // The fade ending (not the logo being written, whose events bubble up here too) takes the splash away.
    const onEnd = (e: Event) => {
      if (e.target === el) onGone();
    };
    el.addEventListener("animationend", onEnd);
    return () => el.removeEventListener("animationend", onEnd);
  }, [leaving, onGone]);
  useEffect(() => {
    if (!leaving) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const t = window.setTimeout(onGone, reduced ? 0 : REMOVE_AFTER_MS);
    return () => window.clearTimeout(t);
  }, [leaving, onGone]);

  return (
    <div
      ref={box}
      data-splash
      aria-hidden="true"
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-brand-green ${leaving ? "splash-out pointer-events-none" : ""}`}
    >
      <div className="relative aspect-[161/158] w-[168px] md:w-[200px]">
        <Part name="sun" className="splash-rise" paths={[SUN]} />
        <Part name="been" className="splash-write" paths={[BEEN]} />
        <Part name="there" className="splash-write" paths={[THERE]} />
        <Part name="tagline" className="splash-write" paths={[NIK_ZEL, BY]} />
      </div>
    </div>
  );
}

/** One layer of the logo: every layer shares the same 161 x 158 canvas, so they stack exactly as the brand file draws them. */
function Part({ name, className, paths }: { name: string; className: string; paths: { d: string; fill: string }[] }) {
  return (
    <svg data-splash-part={name} viewBox="0 0 161 158" fill="none" aria-hidden="true" className={`splash-${name} ${className} absolute inset-0 size-full`}>
      {paths.map((p, i) => (
        <path key={i} d={p.d} fill={p.fill} />
      ))}
    </svg>
  );
}
