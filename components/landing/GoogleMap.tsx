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

/** Centre on a single cafe, shifted so it sits in the visible area beside the sidebar / above the phone sheet. */
function focusOn(m: google.maps.Map, cafe: Cafe) {
  const pad = fitPadding();
  m.setCenter({ lat: cafe.lat, lng: cafe.lng });
  m.setZoom(FOCUS_ZOOM);
  m.panBy(-(pad.left - pad.right) / 2 || 0, -(pad.top - pad.bottom) / 2 || 0);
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

export function GoogleMap({ cafes, borders, onSelect, onError, apiKey }: MapProps & { apiKey: string }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<google.maps.Map | null>(null);
  const clusterer = useRef<MarkerClusterer | null>(null);
  const markers = useRef<google.maps.marker.AdvancedMarkerElement[]>([]);
  const viewSet = useRef(false);
  const frame = useRef<number | null>(null);
  const latest = useRef({ cafes, borders, onSelect, onError });
  useEffect(() => {
    latest.current = { cafes, borders, onSelect, onError };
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
        const [{ Map }, { AdvancedMarkerElement }, { LatLngBounds }] = await Promise.all([
          importLibrary("maps"),
          importLibrary("marker"),
          importLibrary("core"),
        ]);
        if (cancelled || !el.current) return;
        const { cafes: list, borders: b } = latest.current;

        map.current ??= new Map(el.current, {
          center: MANILA,
          zoom: 11,
          mapId: process.env.NEXT_PUBLIC_GOOGLE_MAP_ID || "DEMO_MAP_ID",
          disableDefaultUI: true,
          clickableIcons: false,
          gestureHandling: "greedy",
          minZoom: 5,
          restriction: { latLngBounds: PHILIPPINES, strictBounds: true },
        });
        const m = map.current;

        clusterer.current ??= new MarkerClusterer({
          map: m,
          renderer: {
            render: ({ count, position }) =>
              new AdvancedMarkerElement({ position, content: createClusterElement(count) }),
          },
        });
        clusterer.current.clearMarkers();
        markers.current = list.map((c) => {
          const marker = new AdvancedMarkerElement({
            position: { lat: c.lat, lng: c.lng },
            content: createPinElement(c, b[c.id] ?? "orange"),
            title: c.name,
            gmpClickable: true,
          });
          marker.addEventListener("gmp-click", () => latest.current.onSelect(c.slug));
          return marker;
        });
        clusterer.current.addMarkers(markers.current);

        if (list.length > 0 && viewSet.current) {
          // Later changes (search / city chips): glide, never jump.
          const size = { width: el.current.clientWidth || window.innerWidth, height: el.current.clientHeight || window.innerHeight };
          flyTo(m, cameraForBounds(list.map((c) => ({ lat: c.lat, lng: c.lng })), size, fitPadding()), size, frame);
        } else if (list.length === 1) {
          viewSet.current = true;
          focusOn(m, list[0]);
        } else if (list.length > 1) {
          viewSet.current = true;
          const bounds = new LatLngBounds();
          list.forEach((c) => bounds.extend({ lat: c.lat, lng: c.lng }));
          m.fitBounds(bounds, fitPadding());
        }
      } catch {
        if (!cancelled) latest.current.onError();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [idsKey, apiKey]);

  useEffect(() => () => { if (frame.current !== null) cancelAnimationFrame(frame.current); }, []);

  return <div ref={el} className="size-full" />;
}
