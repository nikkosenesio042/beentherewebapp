import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeCafe } from "../helpers";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
const loader = vi.hoisted(() => ({ importLibrary: vi.fn(), setOptions: vi.fn() }));
vi.mock("@googlemaps/js-api-loader", () => loader);
vi.mock("@googlemaps/markerclusterer", () => ({ MarkerClusterer: class {} }));

import { LandingShell } from "@/components/landing/LandingShell";
import { SPLASH_MIN_MS } from "@/components/landing/Splash";

const cafes = [makeCafe({ name: "Foam" })];
const splash = (c: HTMLElement) => c.querySelector("[data-splash]") as HTMLElement | null;
const root = (c: HTMLElement) => c.firstElementChild as HTMLElement;

beforeEach(() => {
  vi.useFakeTimers();
  delete (window as unknown as Record<string, unknown>).__beenThereSplashSeen;
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); loader.importLibrary.mockReset(); });

describe("the splash screen", () => {
  it("covers the page in brand green with the logo, from the very first paint, and says nothing to screen readers", () => {
    const { container } = render(<LandingShell cafes={cafes} mapsApiKey="" />);
    const s = splash(container)!;
    expect(s).toHaveAttribute("aria-hidden", "true");
    expect(s).toHaveClass("fixed", "inset-0", "bg-brand-green");
    const logos = s.querySelectorAll("img");
    expect(logos.length).toBeGreaterThan(0);
    logos.forEach((l) => expect(l).toHaveAttribute("src", "/brand/splash-logo.png"));
  });

  it("writes the logo on in two passes, 'been' first and 'there' after, each wiping left to right", () => {
    const { container } = render(<LandingShell cafes={cafes} mapsApiKey="" />);
    const layers = splash(container)!.querySelectorAll(".splash-write");
    expect(layers).toHaveLength(2);
    expect(layers[0]).toHaveClass("splash-line-1");
    expect(layers[1]).toHaveClass("splash-line-2");
  });

  it("keeps the page hidden behind it until the logo has had its moment, even if the map is instant", () => {
    const { container } = render(<LandingShell cafes={cafes} mapsApiKey="" />);
    expect(root(container)).not.toHaveAttribute("data-ready");
    act(() => { vi.advanceTimersByTime(SPLASH_MIN_MS - 50); });
    expect(root(container)).not.toHaveAttribute("data-ready");
    expect(splash(container)).not.toHaveClass("splash-out");
    act(() => { vi.advanceTimersByTime(60); });
    expect(root(container)).toHaveAttribute("data-ready");
  });

  it("eases out at the very moment the nav, drawer and pins start to arrive, then leaves the page", () => {
    const { container } = render(<LandingShell cafes={cafes} mapsApiKey="" />);
    act(() => { vi.advanceTimersByTime(SPLASH_MIN_MS + 10); });
    expect(splash(container)).toHaveClass("splash-out", "pointer-events-none");
    expect(root(container)).toHaveAttribute("data-ready");
    fireEvent.animationEnd(splash(container)!);
    expect(splash(container)).toBeNull();
  });

  it("is removed even if the browser never reports the end of the fade", () => {
    const { container } = render(<LandingShell cafes={cafes} mapsApiKey="" />);
    act(() => { vi.advanceTimersByTime(SPLASH_MIN_MS + 10); });
    act(() => { vi.advanceTimersByTime(1500); });
    expect(splash(container)).toBeNull();
  });

  it("waits for a slow map: the logo just stays until the map has settled", () => {
    loader.importLibrary.mockReturnValue(new Promise(() => {}));
    const { container } = render(<LandingShell cafes={cafes} mapsApiKey="key" />);
    act(() => { vi.advanceTimersByTime(SPLASH_MIN_MS + 500); });
    expect(splash(container)).not.toHaveClass("splash-out");
    expect(root(container)).not.toHaveAttribute("data-ready");
    act(() => { vi.advanceTimersByTime(2500); }); // the 4 second safety net
    expect(splash(container)).toHaveClass("splash-out");
  });

  it("goes quickly, with no writing, for visitors who prefer reduced motion", () => {
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduce") }));
    const { container } = render(<LandingShell cafes={cafes} mapsApiKey="" />);
    act(() => { vi.advanceTimersByTime(700); });
    act(() => { vi.advanceTimersByTime(10); });
    expect(root(container)).toHaveAttribute("data-ready");
    expect(splash(container)).toBeNull(); // no fade to wait for
  });

  it("shows only once per visit: going to another page and back to the map does not replay it", () => {
    const first = render(<LandingShell cafes={cafes} mapsApiKey="" />);
    expect(splash(first.container)).not.toBeNull();
    first.unmount();
    const again = render(<LandingShell cafes={cafes} mapsApiKey="" />);
    expect(splash(again.container)).toBeNull();
    act(() => { vi.advanceTimersByTime(10); });
    expect(root(again.container)).toHaveAttribute("data-ready"); // and the page is not held back either
  });

  it("can be switched off", () => {
    const { container } = render(<LandingShell cafes={cafes} mapsApiKey="" splash={false} />);
    expect(splash(container)).toBeNull();
    expect(screen.getByRole("navigation", { name: "Main" })).toBeInTheDocument();
  });
});
