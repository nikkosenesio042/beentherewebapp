import { useLayoutEffect, type RefObject } from "react";

const HALF_VISIBLE = 0.5; // start once half the card is on screen: enough to be seen, without leaving an empty gap below
const STEP_MS = 60; // ripple between cards that appear together
const INTRO_BASE_MS = 400; // the cards follow the drawer, which is already easing in
const INTRO_STEP_MS = 90;
const MAX_STEPS = 5; // so a late card never waits long

/**
 * Cards below the fold fade and rise into place as they scroll into view (once each). Cards already on screen ease in with the page
 * after the splash, and nothing is ever hidden for visitors who prefer reduced motion or whose browser can't reveal it.
 */
export function useScrollReveal(scroller: RefObject<HTMLElement | null>, key: string) {
  useLayoutEffect(() => {
    const root = scroller.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const view = root.getBoundingClientRect();
    const pending: HTMLElement[] = [];
    let intro = 0;
    for (const el of root.querySelectorAll<HTMLElement>("[data-reveal-card]")) {
      if (el.dataset.reveal) {
        if (el.dataset.reveal === "hidden") pending.push(el);
        continue;
      }
      const r = el.getBoundingClientRect();
      if (r.height > 0 && r.top < view.bottom && r.bottom > view.top) {
        // On screen at the start: ease in with the rest of the page once the splash is gone, one after another.
        el.style.setProperty("--reveal-delay", `${INTRO_BASE_MS + Math.min(intro++, MAX_STEPS) * INTRO_STEP_MS}ms`);
        el.dataset.reveal = "intro";
        continue;
      }
      el.dataset.reveal = "hidden";
      pending.push(el);
    }
    if (pending.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const batch = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        batch.forEach(({ target }, i) => {
          const el = target as HTMLElement;
          el.style.setProperty("--reveal-delay", `${Math.min(i, MAX_STEPS) * STEP_MS}ms`);
          el.dataset.reveal = "shown";
          observer.unobserve(el);
        });
      },
      { root, threshold: HALF_VISIBLE },
    );
    pending.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [scroller, key]);
}
