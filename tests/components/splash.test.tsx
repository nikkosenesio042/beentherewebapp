import { readFileSync } from "node:fs";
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
    expect(s).toHaveClass("absolute", "inset-0", "bg-brand-green");
    // Never position:fixed. iOS Safari tints its top and bottom bars from fixed elements at the screen edges, and a
    // fixed green splash left the bottom bar green even after the splash had gone.
    expect(s).not.toHaveClass("fixed");
    expect(s.querySelectorAll("svg").length).toBe(2);
  });

  it("is just two steps: the whole wordmark ('been there by nik & zel') is written on as one, then the sun rises", () => {
    const css = readFileSync("app/globals.css", "utf8");
    const ms = (rule: string, prop: string) => {
      const m = css.match(new RegExp(`\\.${rule}\\s*\\{[^}]*?${prop}:\\s*(\\d+)ms`));
      if (!m) throw new Error(`no ${prop} for .${rule}`);
      return Number(m[1]);
    };
    const wordStart = ms("splash-wordmark", "animation-delay");
    const wordEnd = wordStart + ms("splash-wordmark", "animation-duration");
    const rise = css.match(/\.splash-rise\s*\{\s*animation:\s*splash-rise\s+(\d+)ms\s+cubic-bezier\([^)]*\)\s+(\d+)ms/)!;
    const sunStart = Number(rise[2]);
    const sunEnd = sunStart + Number(rise[1]);
    expect(sunStart).toBeGreaterThanOrEqual(wordEnd); // the sun comes after the words are all in
    expect(sunEnd).toBeLessThanOrEqual(SPLASH_MIN_MS); // fully risen before the fade begins
    expect(SPLASH_MIN_MS).toBeLessThanOrEqual(2000); // and the whole thing stays brief
    expect(css).not.toMatch(/\.splash-(been|there|tagline)\b/); // no per-word stepping
  });

  it("stacks the sun behind one wordmark layer that wipes left to right", () => {
    const { container } = render(<LandingShell cafes={cafes} mapsApiKey="" />);
    const parts = [...splash(container)!.querySelectorAll("[data-splash-part]")];
    expect(parts.map((p) => p.getAttribute("data-splash-part"))).toEqual(["sun", "wordmark"]);
    expect(parts[0]).toHaveClass("splash-rise");
    expect(parts[1]).toHaveClass("splash-write");
    expect(parts[1].querySelectorAll("path")).toHaveLength(4); // been, there, NIK & ZEL, BY
  });

  it("draws exactly the supplied logo: every path and colour comes from the brand's SVG file", () => {
    const { container } = render(<LandingShell cafes={cafes} mapsApiKey="" />);
    const file = readFileSync("public/brand/splash-screen.svg", "utf8");
    const want = [...file.matchAll(/<path d="([^"]*)" fill="([^"]*)"/g)].map((m) => [m[1], m[2]]);
    const got = [...splash(container)!.querySelectorAll("path")].map((p) => [p.getAttribute("d"), p.getAttribute("fill")]);
    expect(want).toHaveLength(5);
    expect(got).toEqual(want);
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
