"use client";

import { useEffect, useRef } from "react";

/** How long the logo is on screen at least, so it is written out in full and has a beat to rest. */
export const SPLASH_MIN_MS = 2000;
/** If the browser never says the fade has ended, take the splash away after this long. */
const REMOVE_AFTER_MS = 1500;

const LOGO = "/brand/splash-logo.png";

/**
 * The opening screen: brand green with the logo written on, 'been' then 'there'. When `leaving` it eases out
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
      <div className="relative aspect-[368/363] w-[184px] md:w-[216px]">
        {/* Two copies of the same logo, each showing half: the top half is written first, then the bottom half. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LOGO} alt="" width={368} height={363} fetchPriority="high" draggable={false} className="splash-write splash-line-1 absolute inset-0 size-full" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LOGO} alt="" width={368} height={363} fetchPriority="high" draggable={false} className="splash-write splash-line-2 absolute inset-0 size-full" />
      </div>
    </div>
  );
}
