import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeCafe } from "../helpers";

const calls = vi.hoisted(() => ({
  listeners: [] as { name: string; cb: () => void }[],
  fitBounds: vi.fn(), setCenter: vi.fn(), setZoom: vi.fn(), panBy: vi.fn(), moveCamera: vi.fn(), extend: vi.fn(),
  mapOptions: [] as Record<string, unknown>[],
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
import { cameraForBounds } from "@/lib/mapCamera";

class FakeMap {
  moveCamera = calls.moveCamera; getCenter = () => ({ lat: () => 14.6, lng: () => 121.1 }); getZoom = () => 11;
  addListener = (name: string, cb: () => void) => { calls.listeners.push({ name, cb }); return { remove: vi.fn() }; };
  fitBounds = calls.fitBounds; setCenter = calls.setCenter; setZoom = calls.setZoom; panBy = calls.panBy;
  constructor(_el: unknown, o: Record<string, unknown>) { calls.mapOptions.push(o); }
}
class FakeBounds { extend = calls.extend; }
class FakeMarker {
  content: HTMLElement; handlers: Record<string, () => void> = {}; map: unknown;
  constructor(o: { content: HTMLElement; map: unknown }) { this.content = o.content; this.map = o.map; calls.markers.push(this); }
  addEventListener(name: string, cb: () => void) { this.handlers[name] = cb; }
}

beforeEach(() => {
  Object.values(calls).forEach((v) => typeof v === "function" && "mockClear" in v && v.mockClear());
  calls.markers.length = 0;
  calls.mapOptions.length = 0;
  calls.listeners.length = 0;
  calls.importLibrary.mockImplementation(async (name: string) =>
    ({ maps: { Map: FakeMap }, core: { LatLngBounds: FakeBounds }, marker: { AdvancedMarkerElement: FakeMarker } })[name as "maps"]);
});

const cafes3 = [makeCafe({ lat: 14.5, lng: 121.0 }), makeCafe({ lat: 14.6, lng: 121.1 }), makeCafe({ lat: 14.7, lng: 121.2 })];
const borders = (cs: typeof cafes3) => Object.fromEntries(cs.map((c, i) => [c.id, i % 2 ? "green" : "orange"])) as Record<string, "orange" | "green">;

describe("createPinElement", () => {
  it("is a cover-photo thumbnail with an orange or green border", () => {
    const c = makeCafe({ name: "Coze Coffee", coverImageUrl: "/sample/coze-1.svg", coverThumbUrl: "/sample/coze-1.svg" });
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
  it("loads with the key and creates one marker per cafe", async () => {
    render(<MapView apiKey="test-key" cafes={cafes3} borders={borders(cafes3)} onSelect={() => {}} onError={() => {}} />);
    await waitFor(() => expect(calls.markers).toHaveLength(3));
    expect(calls.setOptions).toHaveBeenCalledWith(expect.objectContaining({ key: "test-key" }));
    expect(calls.clusterer.addMarkers).toHaveBeenCalled();
  });
  it("keeps visitors inside the Philippines", async () => {
    render(<MapView apiKey="test-key" cafes={cafes3} borders={borders(cafes3)} onSelect={() => {}} onError={() => {}} />);
    await waitFor(() => expect(calls.mapOptions).toHaveLength(1));
    const o = calls.mapOptions[0] as { restriction: { latLngBounds: Record<string, number>; strictBounds: boolean }; minZoom: number };
    expect(o.restriction.strictBounds).toBe(true);
    expect(o.restriction.latLngBounds).toEqual({ north: 21.5, south: 4, west: 116, east: 127 });
    expect(o.minZoom).toBeGreaterThanOrEqual(5);
    // every sample cafe lies inside the allowed area
    for (const c of cafes3) {
      expect(c.lat).toBeGreaterThan(4); expect(c.lat).toBeLessThan(21.5);
      expect(c.lng).toBeGreaterThan(116); expect(c.lng).toBeLessThan(127);
    }
  });
  describe("changing the filter", () => {
    const frames = () => {
      let now = 0;
      vi.stubGlobal("requestAnimationFrame", (cb: (t: number) => void) => setTimeout(() => { now += 100; cb(now); }, 0));
      vi.stubGlobal("cancelAnimationFrame", (id: number) => clearTimeout(id));
    };
    const farCafe = [makeCafe({ lat: 14.59, lng: 121.18 })];
    it("glides to the new results frame by frame instead of jumping (a far city like Antipolo used to pop)", async () => {
      frames();
      vi.stubGlobal("matchMedia", () => ({ matches: false }));
      const { rerender } = render(<MapView apiKey="test-key" cafes={cafes3} borders={borders(cafes3)} onSelect={() => {}} onError={() => {}} />);
      await waitFor(() => expect(calls.clusterer.addMarkers).toHaveBeenCalled());
      rerender(<MapView apiKey="test-key" cafes={farCafe} borders={borders(farCafe)} onSelect={() => {}} onError={() => {}} />);
      await waitFor(() => expect(calls.moveCamera.mock.calls.length).toBeGreaterThan(5));
      const last = () => calls.moveCamera.mock.calls.at(-1)![0] as { center: { lat: number; lng: number }; zoom: number };
      await waitFor(() => expect(last().zoom).toBeCloseTo(15, 3));
      expect(last().center.lng).toBeGreaterThan(121.1);
      expect(calls.fitBounds).not.toHaveBeenCalled(); // the first view is set when the map is made, never by an animated fit
      expect(calls.setCenter).not.toHaveBeenCalled();
      vi.unstubAllGlobals();
    });
    it("a new choice mid-flight takes over from where the camera is", async () => {
      frames();
      vi.stubGlobal("matchMedia", () => ({ matches: false }));
      const { rerender } = render(<MapView apiKey="test-key" cafes={cafes3} borders={borders(cafes3)} onSelect={() => {}} onError={() => {}} />);
      await waitFor(() => expect(calls.clusterer.addMarkers).toHaveBeenCalled());
      rerender(<MapView apiKey="test-key" cafes={farCafe} borders={borders(farCafe)} onSelect={() => {}} onError={() => {}} />);
      await waitFor(() => expect(calls.moveCamera).toHaveBeenCalled());
      rerender(<MapView apiKey="test-key" cafes={cafes3.slice(1)} borders={borders(cafes3)} onSelect={() => {}} onError={() => {}} />);
      await waitFor(() => {
        const z = (calls.moveCamera.mock.calls.at(-1)![0] as { zoom: number }).zoom;
        expect(z).toBeLessThan(14);
      });
      vi.unstubAllGlobals();
    });
    it("moves straight to the new view when the visitor prefers reduced motion", async () => {
      vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduce") }));
      const { rerender } = render(<MapView apiKey="test-key" cafes={cafes3} borders={borders(cafes3)} onSelect={() => {}} onError={() => {}} />);
      await waitFor(() => expect(calls.clusterer.addMarkers).toHaveBeenCalled());
      rerender(<MapView apiKey="test-key" cafes={farCafe} borders={borders(farCafe)} onSelect={() => {}} onError={() => {}} />);
      await waitFor(() => expect(calls.moveCamera).toHaveBeenCalledTimes(1));
      vi.unstubAllGlobals();
    });
  });
  it("does not fit bounds and does not throw with zero cafes", async () => {
    render(<MapView apiKey="test-key" cafes={[]} borders={{}} onSelect={() => {}} onError={() => {}} />);
    await waitFor(() => expect(calls.importLibrary).toHaveBeenCalled());
    expect(calls.fitBounds).not.toHaveBeenCalled();
    expect(calls.markers).toHaveLength(0);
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

describe("MapView (Google): opening and closing a cafe", () => {
  const reduced = () => vi.stubGlobal("matchMedia", (q: string) => ({ matches: true, media: q }));
  const view = (focusSlug: string | null) => (
    <MapView apiKey="test-key" cafes={cafes3} borders={borders(cafes3)} focusSlug={focusSlug} onSelect={() => {}} onError={() => {}} />
  );
  it("keeps the one map (one billable load) and glides to the cafe, then back out to the default view", async () => {
    reduced();
    const { rerender } = render(view(null));
    await waitFor(() => expect(calls.clusterer.addMarkers).toHaveBeenCalled());
    calls.moveCamera.mockClear();

    rerender(view(cafes3[1].slug));
    await waitFor(() => expect(calls.moveCamera).toHaveBeenCalledTimes(1));
    const open = calls.moveCamera.mock.calls[0][0];
    expect(open.zoom).toBe(15);
    expect(Math.abs(open.center.lat - 14.6)).toBeLessThan(0.01);

    rerender(view(null));
    await waitFor(() => expect(calls.moveCamera).toHaveBeenCalledTimes(2));
    expect(calls.moveCamera.mock.calls[1][0].zoom).toBeLessThan(15); // back to the overview of every cafe
    expect(calls.mapOptions).toHaveLength(1); // never created a second map
    expect(calls.markers).toHaveLength(3); // pins were not rebuilt either
  });
  it("opening straight on a cafe page starts focused on it, without a fly-in", async () => {
    reduced();
    render(view(cafes3[2].slug));
    await waitFor(() => expect(calls.clusterer.addMarkers).toHaveBeenCalled());
    expect((calls.mapOptions[0] as { zoom: number }).zoom).toBe(15);
    expect(calls.setCenter).not.toHaveBeenCalled();
    expect(calls.fitBounds).not.toHaveBeenCalled();
  });
});

describe("MapView (Google): the first view never animates", () => {
  it("is created already framed on every pin, so there is no pan or zoom to watch", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    render(<MapView apiKey="test-key" cafes={cafes3} borders={borders(cafes3)} onSelect={() => {}} onError={() => {}} />);
    await waitFor(() => expect(calls.clusterer.addMarkers).toHaveBeenCalled());
    const o = calls.mapOptions[0] as { center: { lat: number; lng: number }; zoom: number };
    const want = cameraForBounds(cafes3.map((c) => ({ lat: c.lat, lng: c.lng })), { width: 1024, height: 768 }, { top: 90, right: 30, bottom: 300, left: 30 });
    expect(o.center.lat).toBeCloseTo(want.center.lat, 5);
    expect(o.center.lng).toBeCloseTo(want.center.lng, 5);
    expect(o.zoom).toBeCloseTo(want.zoom, 5);
    expect(calls.fitBounds).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
  it("starts a single cafe already centred, without panning", async () => {
    const one = [makeCafe({ lat: 14.58, lng: 121.04 })];
    render(<MapView apiKey="test-key" cafes={one} borders={borders(one)} onSelect={() => {}} onError={() => {}} />);
    await waitFor(() => expect(calls.clusterer.addMarkers).toHaveBeenCalled());
    expect((calls.mapOptions[0] as { zoom: number }).zoom).toBe(15);
    expect(calls.panBy).not.toHaveBeenCalled();
    expect(calls.setCenter).not.toHaveBeenCalled();
    expect(calls.setZoom).not.toHaveBeenCalled();
  });
  it("starts on the open cafe when a visitor lands on its page", async () => {
    render(<MapView apiKey="test-key" cafes={cafes3} borders={borders(cafes3)} focusSlug={cafes3[1].slug} onSelect={() => {}} onError={() => {}} />);
    await waitFor(() => expect(calls.clusterer.addMarkers).toHaveBeenCalled());
    expect((calls.mapOptions[0] as { zoom: number }).zoom).toBe(15);
    expect(calls.panBy).not.toHaveBeenCalled();
  });
});

describe("MapView (Google): tells the page when the map has finished drawing", () => {
  const fire = (name: string) => calls.listeners.filter((l) => l.name === name).forEach((l) => l.cb());
  const mount = (onReady: () => void) =>
    render(<MapView apiKey="test-key" cafes={cafes3} borders={borders(cafes3)} onSelect={() => {}} onError={() => {}} onReady={onReady} />);
  it("waits for both the tiles and the camera to settle, so the first sight of the map is final", async () => {
    const onReady = vi.fn();
    mount(onReady);
    await waitFor(() => expect(calls.listeners.length).toBeGreaterThan(0));
    fire("idle");
    expect(onReady).not.toHaveBeenCalled();
    fire("tilesloaded");
    expect(onReady).toHaveBeenCalledTimes(1);
  });
  it("says so only once, however many times the map goes idle afterwards", async () => {
    const onReady = vi.fn();
    mount(onReady);
    await waitFor(() => expect(calls.listeners.length).toBeGreaterThan(0));
    fire("tilesloaded"); fire("idle"); fire("idle"); fire("tilesloaded");
    expect(onReady).toHaveBeenCalledTimes(1);
  });
  it("is ready straight away for the placeholder map", () => {
    const onReady = vi.fn();
    render(<MapView apiKey="" cafes={cafes3} borders={borders(cafes3)} onSelect={() => {}} onError={() => {}} onReady={onReady} />);
    expect(onReady).toHaveBeenCalledTimes(1);
  });
});
