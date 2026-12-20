import { render, screen, within, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeCafe } from "../helpers";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@googlemaps/js-api-loader", () => ({ importLibrary: vi.fn(), setOptions: vi.fn() }));
vi.mock("@googlemaps/markerclusterer", () => ({ MarkerClusterer: class {} }));

import { TAG_ICON_NAMES } from "@/components/filters/TagIcon";
import { ALL_TAGS, TAG_GROUPS } from "@/lib/filters";
import { LandingShell } from "@/components/landing/LandingShell";

const cafes = [
  makeCafe({ name: "Cheap Quiet", city: "Manila", tags: ["wifi", "quiet"], priceMin: 150, priceMax: 250, publishedAt: "2026-03-01T00:00:00Z" }),
  makeCafe({ name: "Pricey Pets", city: "Makati", tags: ["wifi", "pet-friendly"], priceMin: 800, priceMax: 1000, publishedAt: "2026-02-01T00:00:00Z" }),
  makeCafe({ name: "Unpriced", city: "Makati", tags: [], publishedAt: "2026-01-01T00:00:00Z" }),
];
const names = () => screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent).filter((t) => cafes.some((c) => c.name === t));
const openPanel = async () => {
  await userEvent.click(screen.getByRole("button", { name: "Filters" }));
  return screen.getByRole("dialog", { name: "Filters" });
};
beforeEach(() => { render(<LandingShell cafes={cafes} mapsApiKey="" splash={false} />); });

describe("icons", () => {
  it("every tag and group has an icon", () => {
    for (const name of [...ALL_TAGS.map((t) => t.icon), ...TAG_GROUPS.map((g) => g.icon)]) expect(TAG_ICON_NAMES, name).toContain(name);
  });
});

describe("phone filter panel", () => {
  it("opens from the Filters button with every group and a live match count", async () => {
    const panel = await openPanel();
    for (const g of ["Price range per person", "Work", "Open", "Comfort", "Good for", "Food", "Payment"]) expect(within(panel).getByRole("region", { name: g })).toBeInTheDocument();
    expect(within(panel).getByRole("status")).toHaveTextContent("3 cafes match");
    await userEvent.click(within(panel).getByRole("button", { name: "Quiet" }));
    expect(within(panel).getByRole("status")).toHaveTextContent("1 cafe matches");
    expect(within(panel).getByRole("button", { name: "Apply Filters (1)" })).toBeInTheDocument();
  });
  it("does nothing to the list until Apply, then shows the matches and a Clear Filters (N) button", async () => {
    const panel = await openPanel();
    await userEvent.click(within(panel).getByRole("button", { name: "Free Wi-Fi" }));
    expect(names()).toHaveLength(3);
    await userEvent.click(within(panel).getByRole("button", { name: "Apply Filters (1)" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(names()).toEqual(["Cheap Quiet", "Pricey Pets"]);
    expect(screen.getByRole("button", { name: "Filters, 1 applied" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Clear Filters (1)" }));
    expect(names()).toHaveLength(3);
    expect(screen.queryByRole("button", { name: /Clear Filters \(/ })).toBeNull();
  });
  it("keeps cafes with no price when the price range is set, and counts the range as one filter", async () => {
    const panel = await openPanel();
    fireEvent.change(within(panel).getByLabelText("Maximum price per person"), { target: { value: "3" } }); // ₱300
    expect(within(panel).getByText(/₱ 150\.00 - ₱ 300\.00/)).toBeInTheDocument();
    await userEvent.click(within(panel).getByRole("button", { name: "Apply Filters (1)" }));
    expect(names()).toEqual(["Cheap Quiet", "Unpriced"]);
  });
  it("Clear Filters in the panel empties the draft; Escape closes without applying; the footer is outside the scroll area", async () => {
    let panel = await openPanel();
    await userEvent.click(within(panel).getByRole("button", { name: "Quiet" }));
    await userEvent.click(within(panel).getByRole("button", { name: "Clear Filters" }));
    expect(within(panel).getByRole("button", { name: "Apply Filters" })).toBeInTheDocument();
    await userEvent.click(within(panel).getByRole("button", { name: "Quiet" }));
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(names()).toHaveLength(3);
    panel = await openPanel();
    expect(panel.querySelector("[data-filter-scroll]")).not.toContainElement(within(panel).getByRole("button", { name: "Clear Filters" }));
  });
  it("says so when nothing matches", async () => {
    const panel = await openPanel();
    await userEvent.click(within(panel).getByRole("button", { name: "Quiet" }));
    await userEvent.click(within(panel).getByRole("button", { name: "Pet-friendly" }));
    await userEvent.click(within(panel).getByRole("button", { name: /Apply Filters/ }));
    expect(screen.getByText(/No cafes match your search and filters/)).toBeInTheDocument();
  });
});

describe("web map chips", () => {
  it("shows the five chips; one card opens at a time and picks apply at once", async () => {
    for (const n of ["Price range", "Work", "Open", "Comfort", "Good for", "Food", "Payment"]) expect(screen.getByRole("button", { name: n })).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(screen.getByRole("button", { name: "Work" }));
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(screen.getByRole("button", { name: "Work" })).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(screen.getByRole("button", { name: "Work" }));
    const card = screen.getByRole("group", { name: "Work" });
    await userEvent.click(within(card).getByRole("button", { name: "Quiet" }));
    expect(names()).toEqual(["Cheap Quiet"]);
    expect(within(card).getByRole("status")).toHaveTextContent("1 cafe matches");
    expect(screen.getByRole("button", { name: "Work, 1 selected" })).toBeInTheDocument();
    await userEvent.click(within(card).getByRole("button", { name: "Clear" }));
    expect(names()).toHaveLength(3);
  });
  it("closes on a click outside and on Escape", async () => {
    await userEvent.click(screen.getByRole("button", { name: "Comfort" }));
    expect(screen.getByRole("group", { name: "Comfort" })).toBeInTheDocument();
    await userEvent.click(document.body);
    expect(screen.queryByRole("group", { name: "Comfort" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Comfort" }));
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("group", { name: "Comfort" })).toBeNull();
  });
  it("the price card moves both handles and the chip shows the range", async () => {
    await userEvent.click(screen.getByRole("button", { name: "Price range" }));
    const card = screen.getByRole("group", { name: "Price range" });
    fireEvent.change(within(card).getByLabelText("Minimum price per person"), { target: { value: "10" } }); // ₱650
    expect(names()).toEqual(["Pricey Pets", "Unpriced"]);
    expect(screen.getByRole("button", { name: /Price range/ })).toHaveTextContent("₱650");
  });
});
