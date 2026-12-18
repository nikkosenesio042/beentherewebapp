import { useLayoutEffect, type RefObject } from "react";

const LEAD_PX = 60; // start easing a card in just before it scrolls into view
const STEP_MS = 60; // ripple between cards that appear together
const MAX_STEPS = 5; // so a late card never waits long

/**
 * Cards below the fold fade and rise into place as they scroll into view (once each). Cards already on screen are
 * left alone, and nothing is ever hidden for visitors who prefer reduced motion or whose browser can't reveal it.
 */
export function useScrollReveal(scroller: RefObject<HTMLElement | null>, key: string) {
  useLayoutEffect(() => {
    const root = scroller.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const view = root.getBoundingClientRect();
    const pending: HTMLElement[] = [];
    for (const el of root.querySelectorAll<HTMLElement>("[data-reveal-card]")) {
      if (el.dataset.reveal === "shown") continue;
      if (el.dataset.reveal !== "hidden") {
        const r = el.getBoundingClientRect();
        if (r.height > 0 && r.top < view.bottom && r.bottom > view.top) continue; // already seen: leave it
        el.dataset.reveal = "hidden";
      }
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
      { root, rootMargin: `0px 0px ${LEAD_PX}px 0px`, threshold: 0.05 },
    );
    pending.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [scroller, key]);
}
