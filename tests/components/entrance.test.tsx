import { act, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { makeCafe } from "../helpers";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
const loader = vi.hoisted(() => ({ importLibrary: vi.fn(), setOptions: vi.fn() }));
vi.mock("@googlemaps/js-api-loader", () => loader);
vi.mock("@googlemaps/markerclusterer", () => ({ MarkerClusterer: class {} }));

import { LandingShell } from "@/components/landing/LandingShell";
import { createClusterElement, createPinElement, pinDelayMs } from "@/components/landing/pinElement";

describe("the landing screen eases in when a visitor arrives", () => {
  const cafes = [makeCafe({ name: "Foam" }), makeCafe({ name: "Brew" })];

  it("slides the top nav down from above, and never for reduced-motion visitors", () => {
    const { container } = render(<LandingShell cafes={cafes} mapsApiKey="" splash={false} />);
    const nav = container.querySelector("nav")!.parentElement as HTMLElement;
    expect(nav).toHaveClass("animate-nav-in", "motion-reduce:animate-none");
  });

  it("slides the cafe drawer up from below (phone and desktop), and never for reduced-motion visitors", () => {
    const { container } = render(<LandingShell cafes={cafes} mapsApiKey="" splash={false} />);
    const drawer = container.querySelector("[data-sheet]") as HTMLElement;
    expect(drawer).toHaveClass("max-md:animate-sheet-in", "md:animate-drawer-in", "max-md:motion-reduce:animate-none", "md:motion-reduce:animate-none");
  });

  it("eases the placeholder map's pins in one after another", () => {
    const { container } = render(<LandingShell cafes={cafes} mapsApiKey="" splash={false} />);
    const pins = [...container.querySelectorAll<HTMLElement>("[data-map] button")];
    expect(pins).toHaveLength(2);
    // the same held-until-ready entrance the Google pins use, so they never play unseen behind the splash
    pins.forEach((p) => expect(p).toHaveClass("pin-enter"));
    expect(pins[1].style.getPropertyValue("--pin-delay")).not.toBe(pins[0].style.getPropertyValue("--pin-delay"));
  });
});

describe("Google map pins", () => {
  it("ease in with a stagger, then drop the entrance class so zooming never replays it", () => {
    const el = createPinElement(makeCafe(), "orange", { enter: 3 });
    expect(el).toHaveClass("pin-enter");
    expect(el.style.getPropertyValue("--pin-delay")).toBe("60ms");
    fireEvent.animationEnd(el);
    expect(el).not.toHaveClass("pin-enter");
  });
  it("do not animate unless asked (later search or zoom refreshes)", () => {
    expect(createPinElement(makeCafe(), "orange")).not.toHaveClass("pin-enter");
  });
  it("pins use the small copy and fall back to the full photo once", () => {
    const el = createPinElement(makeCafe({ coverImageUrl: "/f.webp", coverThumbUrl: "/f.thumb.webp" }), "orange");
    const img = el.querySelector("img")!;
    expect(img.getAttribute("src")).toBe("/f.thumb.webp");
    img.dispatchEvent(new Event("error"));
    expect(img.getAttribute("src")).toBe("/f.webp");
    img.dispatchEvent(new Event("error"));
    expect(img.getAttribute("src")).toBe("/f.webp");
  });
  it("clusters never animate", () => {
    expect(createClusterElement(4)).not.toHaveClass("pin-enter");
  });
  it("cap the stagger so a long list never makes a late pin wait", () => {
    expect(createPinElement(makeCafe(), "green", { enter: 500 }).style.getPropertyValue("--pin-delay")).toBe("200ms");
  });
});

describe("everything arrives together, once the map is on screen", () => {
  afterEach(() => { vi.useRealTimers(); loader.importLibrary.mockReset(); });
  const cafes = [makeCafe({ name: "Foam" })];
  const parts = (c: HTMLElement) => ({
    map: c.querySelector("[data-map]") as HTMLElement,
    nav: c.querySelector("nav")!.parentElement as HTMLElement,
    drawer: c.querySelector("[data-sheet]") as HTMLElement,
  });

  it("holds the map, nav and drawer back while Google's map is still loading", () => {
    loader.importLibrary.mockReturnValue(new Promise(() => {}));
    const { container } = render(<LandingShell cafes={cafes} mapsApiKey="key" splash={false} />);
    const { map, nav, drawer } = parts(container);
    for (const el of [map, nav, drawer]) expect(el).toHaveClass("invisible");
    expect(nav).not.toHaveClass("animate-nav-in");
    expect(container.firstElementChild).not.toHaveAttribute("data-ready");
  });

  it("never leaves the page hidden: a map that is slow to settle is shown after a few seconds", () => {
    vi.useFakeTimers();
    loader.importLibrary.mockReturnValue(new Promise(() => {}));
    const { container } = render(<LandingShell cafes={cafes} mapsApiKey="key" splash={false} />);
    act(() => { vi.advanceTimersByTime(4000); });
    const { map, nav } = parts(container);
    expect(map).not.toHaveClass("invisible");
    expect(nav).toHaveClass("animate-nav-in");
  });

  it("shows the page at once when the map cannot load", async () => {
    loader.importLibrary.mockRejectedValue(new Error("RefererNotAllowed"));
    const { container } = render(<LandingShell cafes={cafes} mapsApiKey="key" splash={false} />);
    await act(async () => {});
    expect(parts(container).nav).not.toHaveClass("invisible");
  });

  it("starts the nav, drawer and pins in the same instant", () => {
    const { container } = render(<LandingShell cafes={cafes} mapsApiKey="" splash={false} />);
    const { nav, drawer } = parts(container);
    expect(container.firstElementChild).toHaveAttribute("data-ready");
    expect(nav).toHaveClass("animate-nav-in");
    expect(drawer).toHaveClass("md:animate-drawer-in");
    expect(pinDelayMs(0)).toBe(0); // no head start for the first pin
    expect(pinDelayMs(3)).toBeLessThanOrEqual(150); // and the stagger stays within the same beat
  });
});
