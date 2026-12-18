import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { makeCafe } from "../helpers";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@googlemaps/js-api-loader", () => ({ importLibrary: vi.fn(), setOptions: vi.fn() }));
vi.mock("@googlemaps/markerclusterer", () => ({ MarkerClusterer: class {} }));

import { LandingShell } from "@/components/landing/LandingShell";
import { createClusterElement, createPinElement } from "@/components/landing/pinElement";

describe("the landing screen eases in when a visitor arrives", () => {
  const cafes = [makeCafe({ name: "Foam" }), makeCafe({ name: "Brew" })];

  it("slides the top nav down from above, and never for reduced-motion visitors", () => {
    const { container } = render(<LandingShell cafes={cafes} mapsApiKey="" />);
    const nav = container.querySelector("nav")!.parentElement as HTMLElement;
    expect(nav).toHaveClass("animate-nav-in", "motion-reduce:animate-none");
  });

  it("slides the cafe drawer up from below (phone and desktop), and never for reduced-motion visitors", () => {
    const { container } = render(<LandingShell cafes={cafes} mapsApiKey="" />);
    const drawer = container.querySelector("[data-sheet]") as HTMLElement;
    expect(drawer).toHaveClass("max-md:animate-sheet-in", "md:animate-drawer-in", "max-md:motion-reduce:animate-none", "md:motion-reduce:animate-none");
  });

  it("eases the placeholder map's pins in one after another", () => {
    const { container } = render(<LandingShell cafes={cafes} mapsApiKey="" />);
    const pins = [...container.querySelectorAll<HTMLElement>("[data-map] button")];
    expect(pins).toHaveLength(2);
    pins.forEach((p) => expect(p).toHaveClass("animate-pin-in", "motion-reduce:animate-none"));
    expect(pins[1].style.animationDelay).not.toBe(pins[0].style.animationDelay);
  });
});

describe("Google map pins", () => {
  it("ease in with a stagger, then drop the entrance class so zooming never replays it", () => {
    const el = createPinElement(makeCafe(), "orange", { enter: 3 });
    expect(el).toHaveClass("pin-enter");
    expect(el.style.getPropertyValue("--pin-delay")).toBe("500ms");
    fireEvent.animationEnd(el);
    expect(el).not.toHaveClass("pin-enter");
  });
  it("do not animate unless asked (later search or zoom refreshes)", () => {
    expect(createPinElement(makeCafe(), "orange")).not.toHaveClass("pin-enter");
    expect(createClusterElement(4)).not.toHaveClass("pin-enter");
  });
  it("cap the stagger so a long list never makes a late pin wait", () => {
    expect(createPinElement(makeCafe(), "green", { enter: 500 }).style.getPropertyValue("--pin-delay")).toBe("1050ms");
  });
});
