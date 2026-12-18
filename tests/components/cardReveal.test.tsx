import { readFileSync } from "node:fs";
import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeCafe } from "../helpers";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@googlemaps/js-api-loader", () => ({ importLibrary: vi.fn(), setOptions: vi.fn() }));
vi.mock("@googlemaps/markerclusterer", () => ({ MarkerClusterer: class {} }));

import { LandingShell } from "@/components/landing/LandingShell";
import { CafeCard } from "@/components/ui/CafeCard";

// A fake IntersectionObserver we drive by hand, and a layout where the scroll area is 400px tall and card n sits at n*150:
// cards 0-2 are on screen, 3-5 are below the fold.
type Obs = { cb: IntersectionObserverCallback; els: Set<Element>; opts?: IntersectionObserverInit; disconnected: boolean };
let observers: Obs[] = [];
const rect = (top: number, h = 140) => ({ top, bottom: top + h, height: h, left: 0, right: 300, width: 300, x: 0, y: top, toJSON: () => ({}) }) as DOMRect;
const cards = () => [...document.querySelectorAll<HTMLElement>("[data-reveal-card]")];

function fakeObserver() {
  vi.stubGlobal("IntersectionObserver", class {
    o: Obs;
    constructor(cb: IntersectionObserverCallback, opts?: IntersectionObserverInit) { this.o = { cb, els: new Set(), opts, disconnected: false }; observers.push(this.o); }
    observe(el: Element) { this.o.els.add(el); }
    unobserve(el: Element) { this.o.els.delete(el); }
    disconnect() { this.o.disconnected = true; this.o.els.clear(); }
  });
}
beforeEach(() => {
  observers = [];
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  fakeObserver();
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    if (this.hasAttribute("data-sheet-scroll")) return rect(0, 400);
    const i = cards().indexOf(this as HTMLElement);
    return i < 0 ? rect(0, 0) : rect(i * 150);
  });
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const cafes = Array.from({ length: 6 }, (_, i) => makeCafe({ name: `Cafe ${i}`, publishedAt: `2026-06-0${6 - i}T00:00:00Z` }));
const mount = () => render(<LandingShell cafes={cafes} mapsApiKey="" splash={false} />);
const intersect = (els: HTMLElement[]) =>
  act(() => {
    const o = observers.at(-1)!;
    o.cb(els.map((target) => ({ target, isIntersecting: true, boundingClientRect: target.getBoundingClientRect() })) as unknown as IntersectionObserverEntry[], {} as IntersectionObserver);
  });

describe("cafe cards ease in as they scroll into view", () => {
  it("eases the cards already on screen in with the page (one after another) and holds back the ones below the fold", () => {
    mount();
    const c = cards();
    expect(c).toHaveLength(6);
    c.slice(0, 3).forEach((el) => expect(el).toHaveAttribute("data-reveal", "intro"));
    expect(c.slice(0, 3).map((el) => el.style.getPropertyValue("--reveal-delay"))).toEqual(["400ms", "490ms", "580ms"]);
    c.slice(3).forEach((el) => expect(el).toHaveAttribute("data-reveal", "hidden"));
    expect([...observers.at(-1)!.els]).toEqual(c.slice(3)); // only the hidden ones are watched
  });

  it("watches the list's own scroll area, and waits until the card is (almost) fully in view so the motion is seen", () => {
    mount();
    const o = observers.at(-1)!;
    expect(o.opts?.root).toBe(document.querySelector("[data-sheet-scroll]"));
    expect(o.opts?.threshold).toBeGreaterThanOrEqual(0.9);
    expect(o.opts?.rootMargin ?? "0px").not.toMatch(/[1-9]\d*px/); // no early start: not before it is visible
  });

  it("reveals a card when it comes into view, once, and stops watching it", () => {
    mount();
    const c = cards();
    intersect([c[3]]);
    expect(c[3]).toHaveAttribute("data-reveal", "shown");
    expect(observers.at(-1)!.els.has(c[3])).toBe(false);
    expect(c[4]).toHaveAttribute("data-reveal", "hidden");
  });

  it("ripples cards that appear together, a few tens of milliseconds apart, never making a late one wait long", () => {
    mount();
    const c = cards();
    intersect([c[3], c[4], c[5]]);
    expect(c.slice(3).map((el) => el.style.getPropertyValue("--reveal-delay"))).toEqual(["0ms", "60ms", "120ms"]);
    const many = Array.from({ length: 12 }, (_, i) => makeCafe({ name: `M${i}` }));
    document.body.innerHTML = "";
    render(<LandingShell cafes={many} mapsApiKey="" splash={false} />);
    const m = cards();
    intersect(m.slice(3));
    expect(Math.max(...m.slice(3).map((el) => Number.parseInt(el.style.getPropertyValue("--reveal-delay"))))).toBeLessThanOrEqual(300);
  });

  it("does nothing for visitors who prefer reduced motion: every card just shows", () => {
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduce") }));
    mount();
    cards().forEach((el) => expect(el).not.toHaveAttribute("data-reveal"));
    expect(observers).toHaveLength(0);
  });

  it("does nothing where the browser has no IntersectionObserver: never hides a card it cannot reveal", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    mount();
    cards().forEach((el) => expect(el).not.toHaveAttribute("data-reveal"));
  });

  it("stops watching when the list goes away", () => {
    const { unmount } = mount();
    unmount();
    expect(observers.at(-1)!.disconnected).toBe(true);
  });

  it("has the fade-and-rise in the stylesheet, and switches it off for reduced motion", () => {
    const css = readFileSync("app/globals.css", "utf8");
    expect(css).toMatch(/\[data-reveal="hidden"\]\s*\{[^}]*opacity:\s*0/);
    expect(css).toMatch(/\[data-reveal="hidden"\]\s*\{[^}]*translate:\s*0 \d+px/);
    expect(css).toMatch(/\[data-reveal="shown"\]\s*\{[^}]*transition-delay:[^;]*--reveal-delay/);
    expect(css).toMatch(/\[data-reveal="intro"\]\s*\{[^}]*animation:[^;]*card-in[^;]*backwards/);
    expect(css).toMatch(/\[data-ready\] \[data-reveal="intro"\]\s*\{[^}]*running/); // waits for the splash
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce\)\s*\{[^}]*\[data-reveal\]/);
  });
});

describe("a cafe card on the web lights up its outline in orange when hovered", () => {
  it("draws a 2px orange-500 outline on hover, inside the card so the list never clips it", () => {
    const { container } = render(<CafeCard cafe={makeCafe({ name: "Foam" })} href="/cafe/foam" />);
    const a = container.querySelector("a")!;
    expect(a).toHaveClass("outline-2", "-outline-offset-2", "outline-transparent", "hover:outline-orange-500", "focus-visible:outline-orange-500");
    expect(a.className).toMatch(/outline-color/); // the colour glides in, not snaps
    expect(a).toHaveClass("active:scale-[0.98]", "motion-reduce:transition-none"); // the press is unchanged
  });
});
