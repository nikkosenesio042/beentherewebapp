"use client";

import { useEffect, useRef } from "react";
import { importLibrary, setOptions } from "@googlemaps/js-api-loader";
import { MarkerClusterer } from "@googlemaps/markerclusterer";
import { cameraAt, cameraForBounds, type Camera, type Size } from "@/lib/mapCamera";
import type { Cafe } from "@/lib/types";
import { createClusterElement, createPinElement, type PinBorder } from "./pinElement";

export type MapProps = {
  cafes: Cafe[];
  borders: Record<string, PinBorder>;
  onSelect: (slug: string) => void;
  onError: () => void;
  /** Called once, when the map's tiles and camera have both settled: the first moment it is worth showing. */
  onReady?: () => void;
  /** The cafe that is open (its details page is showing): the map glides to it, and back out when it closes. */
  focusSlug?: string | null;
};

let configuredKey: string | null = null;
const MANILA = { lat: 14.5995, lng: 120.9842 };
// Visitors can't pan outside the Philippines (a little sea margin around it).
const PHILIPPINES = { north: 21.5, south: 4, west: 116, east: 127 };
const FOCUS_ZOOM = 15;

function fitPadding() {
  const desktop = typeof window !== "undefined" && window.matchMedia?.("(min-width: 768px)").matches;
  return desktop ? { top: 60, right: 60, bottom: 60, left: 480 } : { top: 90, right: 30, bottom: 300, left: 30 };
}

/** Glide the camera to `target` (pulling back mid-flight for far moves); jump if the visitor prefers reduced motion. */
function flyTo(m: google.maps.Map, target: Camera, size: Size, frame: { current: number | null }) {
  if (frame.current !== null) cancelAnimationFrame(frame.current);
  frame.current = null;
  if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    m.moveCamera(target);
    return;
  }
  const c = m.getCenter();
  const from: Camera = { center: { lat: c?.lat() ?? target.center.lat, lng: c?.lng() ?? target.center.lng }, zoom: m.getZoom() ?? target.zoom };
  const gap = Math.hypot(target.center.lng - from.center.lng, target.center.lat - from.center.lat) / 360;
  const px = gap * 256 * 2 ** Math.min(from.zoom, target.zoom);
  const duration = Math.min(1500, Math.max(600, 500 + px * 0.6));
  let t0: number | null = null;
  const step = (ts: number) => {
    t0 ??= ts;
    const t = Math.min(1, (ts - t0) / duration);
    m.moveCamera(cameraAt(from, target, t, size));
    frame.current = t < 1 ? requestAnimationFrame(step) : null;
  };
  frame.current = requestAnimationFrame(step);
}

export function GoogleMap({ cafes, borders, onSelect, onError, onReady, focusSlug = null, apiKey }: MapProps & { apiKey: string }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<google.maps.Map | null>(null);
  const clusterer = useRef<MarkerClusterer | null>(null);
  const markers = useRef<google.maps.marker.AdvancedMarkerElement[]>([]);
  const viewSet = useRef(false);
  const ready = useRef(false);
  const frame = useRef<number | null>(null);
  const latest = useRef({ cafes, borders, onSelect, onError, onReady, focusSlug });
  useEffect(() => {
    latest.current = { cafes, borders, onSelect, onError, onReady, focusSlug };
  });

  // Re-run only when the set of cafes (or the key) changes, not on every parent render.
  const idsKey = cafes.map((c) => c.id).join("|");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (configuredKey !== apiKey) {
          setOptions({ key: apiKey, v: "weekly" });
          configuredKey = apiKey;
        }
        const [{ Map }, { AdvancedMarkerElement }] = await Promise.all([importLibrary("maps"), importLibrary("marker")]);
        if (cancelled || !el.current) return;
        const { cafes: list, borders: b } = latest.current;

        // The first view is worked out before the map exists, so it opens already framed: nothing pans or zooms on arrival.
        const size = { width: el.current.clientWidth || window.innerWidth, height: el.current.clientHeight || window.innerHeight };
        const open = latest.current.focusSlug ? list.find((c) => c.slug === latest.current.focusSlug) : undefined;
        const points = (open ? [open] : list).map((c) => ({ lat: c.lat, lng: c.lng }));
        const first = points.length > 0 ? cameraForBounds(points, size, fitPadding(), { singleZoom: FOCUS_ZOOM }) : null;

        const created = !map.current;
        map.current ??= new Map(el.current, {
          center: first?.center ?? MANILA,
          zoom: first?.zoom ?? 11,
          mapId: process.env.NEXT_PUBLIC_GOOGLE_MAP_ID || "DEMO_MAP_ID",
          disableDefaultUI: true,
          clickableIcons: false,
          gestureHandling: "greedy",
          minZoom: 5,
          restriction: { latLngBounds: PHILIPPINES, strictBounds: true },
        });
        const m = map.current;
        if (created) {
          // Ready = tiles drawn AND camera still, in either order, once. Until then the page keeps the map out of sight.
          const seen = { tiles: false, idle: false };
          const check = () => {
            if (seen.tiles && seen.idle && !ready.current) {
              ready.current = true;
              latest.current.onReady?.();
            }
          };
          m.addListener("tilesloaded", () => { seen.tiles = true; check(); });
          m.addListener("idle", () => { seen.idle = true; check(); });
        }

        clusterer.current ??= new MarkerClusterer({
          map: m,
          renderer: {
            render: ({ count, position }) =>
              new AdvancedMarkerElement({ position, content: createClusterElement(count) }),
          },
        });
        clusterer.current.clearMarkers();
        const entering = !viewSet.current; // only the first set of pins eases in; later search/city refreshes stay still
        markers.current = list.map((c, i) => {
          const marker = new AdvancedMarkerElement({
            position: { lat: c.lat, lng: c.lng },
            content: createPinElement(c, b[c.id] ?? "orange", entering ? { enter: i } : {}),
            title: c.name,
            gmpClickable: true,
          });
          marker.addEventListener("gmp-click", () => latest.current.onSelect(c.slug));
          return marker;
        });
        clusterer.current.addMarkers(markers.current);

        if (!viewSet.current && first) {
          // The map was empty at first (no cafes yet): jump, never glide, to the first real view.
          viewSet.current = true;
          if (!created) m.moveCamera(first);
        } else if (viewSet.current && latest.current.focusSlug) {
          // A cafe is open: the map stays on it while pins refresh.
        } else if (viewSet.current && list.length > 0) {
          // Later changes (search / city chips): glide, never jump.
          flyTo(m, cameraForBounds(list.map((c) => ({ lat: c.lat, lng: c.lng })), size, fitPadding()), size, frame);
        }
      } catch {
        if (!cancelled) latest.current.onError();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [idsKey, apiKey]);

  // Opening a cafe glides in to it; closing glides back out to the overview. Same map throughout: no new map load.
  const shown = useRef(focusSlug);
  useEffect(() => {
    if (shown.current === focusSlug) return;
    shown.current = focusSlug;
    const m = map.current;
    if (!m || !viewSet.current || !el.current) return; // first view is set when the map is created
    const { cafes: list } = latest.current;
    const size = { width: el.current.clientWidth || window.innerWidth, height: el.current.clientHeight || window.innerHeight };
    const target = focusSlug ? list.find((c) => c.slug === focusSlug) : undefined;
    const points = target ? [{ lat: target.lat, lng: target.lng }] : list.map((c) => ({ lat: c.lat, lng: c.lng }));
    if (points.length === 0) return;
    flyTo(m, cameraForBounds(points, size, fitPadding(), { singleZoom: FOCUS_ZOOM }), size, frame);
  }, [focusSlug]);

  useEffect(() => () => { if (frame.current !== null) cancelAnimationFrame(frame.current); }, []);

  return <div ref={el} className="size-full" />;
}
