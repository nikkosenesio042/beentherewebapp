import { render, screen, within, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeCafe } from "../helpers";

const push = vi.hoisted(() => vi.fn());
const loader = vi.hoisted(() => ({ importLibrary: vi.fn(), setOptions: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@googlemaps/js-api-loader", () => loader);
vi.mock("@googlemaps/markerclusterer", () => ({ MarkerClusterer: class {} }));

import { LandingShell } from "@/components/landing/LandingShell";

const cafes = [
  makeCafe({ name: "Older Manila Cafe", city: "Manila", address: "1 Rizal Ave", publishedAt: "2026-02-01T00:00:00Z" }),
  makeCafe({ name: "Newest Makati Cafe", city: "Makati", address: "9 Ayala Ave", publishedAt: "2026-05-01T00:00:00Z" }),
  makeCafe({ name: "Mid Manila Cafe", city: "Manila", address: "5 Taft Ave", publishedAt: "2026-03-01T00:00:00Z" }),
];

const cardNames = () => screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
beforeEach(() => { push.mockClear(); loader.importLibrary.mockReset(); });

describe("LandingShell", () => {
  it("lists cafes newest first", () => {
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    expect(cardNames()).toEqual(["Newest Makati Cafe", "Mid Manila Cafe", "Older Manila Cafe"]);
  });
  it("offers exactly one chip per city, newest city first", () => {
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    const group = screen.getByRole("group", { name: "Filter by city" });
    expect(within(group).getAllByRole("button").map((b) => b.textContent)).toEqual(["Makati", "Manila"]);
  });
  it("filters the list when a city chip is selected and clears when pressed again", async () => {
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    const chip = within(screen.getByRole("group", { name: "Filter by city" })).getByRole("button", { name: "Manila" });
    await userEvent.click(chip);
    expect(chip).toHaveAttribute("aria-pressed", "true");
    expect(cardNames()).toEqual(["Mid Manila Cafe", "Older Manila Cafe"]);
    await userEvent.click(chip);
    expect(cardNames()).toHaveLength(3);
  });
  it("filters the map pins together with the list", async () => {
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    expect(screen.getAllByRole("button", { name: /Cafe$/ }).filter((b) => b.closest("[data-map]"))).toHaveLength(3);
    await userEvent.click(within(screen.getByRole("group", { name: "Filter by city" })).getByRole("button", { name: "Makati" }));
    expect(screen.getAllByRole("button", { name: /Cafe$/ }).filter((b) => b.closest("[data-map]"))).toHaveLength(1);
  });
  it("filters by search text and shows a no-results message", async () => {
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    await userEvent.type(screen.getByRole("searchbox", { name: "Search cafes" }), "taft");
    expect(cardNames()).toEqual(["Mid Manila Cafe"]);
    await userEvent.type(screen.getByRole("searchbox", { name: "Search cafes" }), "zzz");
    expect(screen.getByRole("status")).toHaveTextContent("No cafes match your search.");
    expect(screen.queryAllByRole("heading", { level: 2 })).toHaveLength(0);
  });
  it("hides every card but the latest in the collapsed mobile drawer, and shows all when expanded", async () => {
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    const cards = () => screen.getAllByRole("heading", { level: 2 }).map((h) => h.closest("a")!);
    expect(cards()[0]).not.toHaveClass("max-md:hidden");
    expect(cards()[1]).toHaveClass("max-md:hidden");
    expect(cards()[2]).toHaveClass("max-md:hidden");
    const handle = screen.getByRole("button", { name: "Expand cafe list" });
    expect(handle).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(handle);
    expect(screen.getByRole("button", { name: "Collapse cafe list" })).toHaveAttribute("aria-expanded", "true");
    cards().forEach((a) => expect(a).not.toHaveClass("max-md:hidden"));
  });
  it("renders without crashing when there are no cafes", () => {
    render(<LandingShell cafes={[]} mapsApiKey="" />);
    expect(screen.getByRole("status")).toHaveTextContent("No cafes yet");
    expect(screen.getByRole("searchbox", { name: "Search cafes" })).toBeInTheDocument();
  });
  it("opens a cafe when its pin is clicked", async () => {
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    const pin = screen.getAllByRole("button", { name: "Newest Makati Cafe" }).find((b) => b.closest("[data-map]"))!;
    await userEvent.click(pin);
    expect(push).toHaveBeenCalledWith(`/cafe/${cafes[1].slug}`);
  });
  it("keeps the list, chips and search working when Google Maps fails to load", async () => {
    loader.importLibrary.mockRejectedValue(new Error("blocked"));
    render(<LandingShell cafes={cafes} mapsApiKey="bad-key" />);
    expect(await screen.findByText("Map unavailable right now")).toBeInTheDocument();
    await userEvent.type(screen.getByRole("searchbox", { name: "Search cafes" }), "taft");
    await waitFor(() => expect(cardNames()).toEqual(["Mid Manila Cafe"]));
  });
  it("renders children (the cafe details panel) over the map", () => {
    render(<LandingShell cafes={cafes} mapsApiKey=""><div>details panel</div></LandingShell>);
    expect(screen.getByText("details panel")).toBeInTheDocument();
  });
});

describe("drawer swipe anywhere", () => {
  const swipe = (el: Element, from: number, to: number) => {
    fireEvent.touchStart(el, { touches: [{ clientY: from }] });
    fireEvent.touchEnd(el, { changedTouches: [{ clientY: to }] });
  };
  it("expands on an upward swipe over a card and collapses on a downward swipe", () => {
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    const card = screen.getAllByRole("heading", { level: 2 })[0];
    swipe(card, 500, 300);
    expect(screen.getByRole("button", { name: "Collapse cafe list" })).toBeInTheDocument();
    swipe(card, 300, 500);
    expect(screen.getByRole("button", { name: "Expand cafe list" })).toBeInTheDocument();
  });
  it("ignores tiny movements", () => {
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    swipe(screen.getAllByRole("heading", { level: 2 })[0], 500, 480);
    expect(screen.getByRole("button", { name: "Expand cafe list" })).toBeInTheDocument();
  });
  it("lets a scrolled list scroll instead of collapsing the drawer", () => {
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    const card = screen.getAllByRole("heading", { level: 2 })[0];
    swipe(card, 500, 300);
    const scroller = card.closest("[data-sheet-scroll]") as HTMLElement;
    scroller.scrollTop = 80;
    swipe(card, 300, 500);
    expect(screen.getByRole("button", { name: "Collapse cafe list" })).toBeInTheDocument();
  });
});
