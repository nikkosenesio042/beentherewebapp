import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeCafe } from "../helpers";

const calls = vi.hoisted(() => ({
  fitBounds: vi.fn(), setCenter: vi.fn(), setZoom: vi.fn(), extend: vi.fn(),
  markers: [] as { content: HTMLElement; handlers: Record<string, () => void>; map: unknown }[],
  clusterer: { addMarkers: vi.fn(), clearMarkers: vi.fn() },
  importLibrary: vi.fn(),
  setOptions: vi.fn(),
}));

vi.mock("@googlemaps/js-api-loader", () => ({
  setOptions: calls.setOptions,
  importLibrary: calls.importLibrary,
}));
vi.mock("@googlemaps/markerclusterer", () => ({
  MarkerClusterer: class { constructor() { Object.assign(this, calls.clusterer); } },
}));

import { MapView } from "@/components/landing/MapView";
import { createPinElement } from "@/components/landing/pinElement";

class FakeMap { fitBounds = calls.fitBounds; setCenter = calls.setCenter; setZoom = calls.setZoom; }
class FakeBounds { extend = calls.extend; }
class FakeMarker {
  content: HTMLElement; handlers: Record<string, () => void> = {}; map: unknown;
  constructor(o: { content: HTMLElement; map: unknown }) { this.content = o.content; this.map = o.map; calls.markers.push(this); }
  addEventListener(name: string, cb: () => void) { this.handlers[name] = cb; }
}

beforeEach(() => {
  Object.values(calls).forEach((v) => typeof v === "function" && "mockClear" in v && v.mockClear());
  calls.markers.length = 0;
  calls.importLibrary.mockImplementation(async (name: string) =>
    ({ maps: { Map: FakeMap }, core: { LatLngBounds: FakeBounds }, marker: { AdvancedMarkerElement: FakeMarker } })[name as "maps"]);
});

const cafes3 = [makeCafe({ lat: 14.5, lng: 121.0 }), makeCafe({ lat: 14.6, lng: 121.1 }), makeCafe({ lat: 14.7, lng: 121.2 })];
const borders = (cs: typeof cafes3) => Object.fromEntries(cs.map((c, i) => [c.id, i % 2 ? "green" : "orange"])) as Record<string, "orange" | "green">;

describe("createPinElement", () => {
  it("is a cover-photo thumbnail with an orange or green border", () => {
    const c = makeCafe({ name: "Coze Coffee", coverImageUrl: "/sample/coze-1.svg" });
    const orange = createPinElement(c, "orange");
    expect(orange.querySelector("img")).toHaveAttribute("src", "/sample/coze-1.svg");
    expect(orange.querySelector("img")).toHaveAttribute("alt", "Coze Coffee");
    expect(orange.style.borderColor).toBe("rgb(255, 96, 0)");
    expect(createPinElement(c, "green").style.borderColor).toBe("rgb(3, 97, 71)");
  });
  it("is a 3:4 portrait thumbnail", () => {
    const el = createPinElement(makeCafe(), "orange");
    expect(el.style.width).toBe("42px");
    expect(el.style.height).toBe("56px");
  });
});

describe("MapView (Google)", () => {
  it("loads with the key, creates one marker per cafe and fits bounds once over all of them", async () => {
    render(<MapView apiKey="test-key" cafes={cafes3} borders={borders(cafes3)} onSelect={() => {}} onError={() => {}} />);
    await waitFor(() => expect(calls.fitBounds).toHaveBeenCalledTimes(1));
    expect(calls.setOptions).toHaveBeenCalledWith(expect.objectContaining({ key: "test-key" }));
    expect(calls.markers).toHaveLength(3);
    expect(calls.extend).toHaveBeenCalledTimes(3);
    expect(calls.extend).toHaveBeenCalledWith({ lat: 14.7, lng: 121.2 });
    expect(calls.clusterer.addMarkers).toHaveBeenCalled();
  });
  it("does not fit bounds and does not throw with zero cafes", async () => {
    render(<MapView apiKey="test-key" cafes={[]} borders={{}} onSelect={() => {}} onError={() => {}} />);
    await waitFor(() => expect(calls.importLibrary).toHaveBeenCalled());
    expect(calls.fitBounds).not.toHaveBeenCalled();
    expect(calls.markers).toHaveLength(0);
  });
  it("centres on a single cafe instead of zooming the bounds to a point", async () => {
    const one = [makeCafe({ lat: 14.58, lng: 121.04 })];
    render(<MapView apiKey="test-key" cafes={one} borders={borders(one)} onSelect={() => {}} onError={() => {}} />);
    await waitFor(() => expect(calls.setCenter).toHaveBeenCalledWith({ lat: 14.58, lng: 121.04 }));
    expect(calls.setZoom).toHaveBeenCalledWith(15);
    expect(calls.fitBounds).not.toHaveBeenCalled();
  });
  it("calls onSelect with the slug when a pin is clicked", async () => {
    const onSelect = vi.fn();
    render(<MapView apiKey="test-key" cafes={cafes3} borders={borders(cafes3)} onSelect={onSelect} onError={() => {}} />);
    await waitFor(() => expect(calls.markers).toHaveLength(3));
    calls.markers[1].handlers["gmp-click"]();
    expect(onSelect).toHaveBeenCalledWith(cafes3[1].slug);
  });
  it("reports a load failure through onError", async () => {
    calls.importLibrary.mockRejectedValue(new Error("RefererNotAllowed"));
    const onError = vi.fn();
    render(<MapView apiKey="bad" cafes={cafes3} borders={borders(cafes3)} onSelect={() => {}} onError={onError} />);
    await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
  });
});

describe("MapView (placeholder when there is no API key)", () => {
  it("renders a labelled pin per cafe that selects on click, and never loads Google", async () => {
    const onSelect = vi.fn();
    render(<MapView apiKey="" cafes={cafes3} borders={borders(cafes3)} onSelect={onSelect} onError={() => {}} />);
    const pin = screen.getByRole("button", { name: cafes3[2].name });
    await userEvent.click(pin);
    expect(onSelect).toHaveBeenCalledWith(cafes3[2].slug);
    expect(calls.importLibrary).not.toHaveBeenCalled();
  });
  it("renders with no pins for zero cafes", () => {
    render(<MapView apiKey="" cafes={[]} borders={{}} onSelect={() => {}} onError={() => {}} />);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
