"use client";

import { useEffect, useRef, useState } from "react";
import { importLibrary, setOptions } from "@googlemaps/js-api-loader";

type Props = { lat: number; lng: number; onChange: (lat: number, lng: number, address?: string) => void };

const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
const mapId = process.env.NEXT_PUBLIC_GOOGLE_MAP_ID || "DEMO_MAP_ID";
const START = { lat: 14.5995, lng: 120.9842 };

/** Click or drag the pin to set the location; search is a shortcut. The number boxes in the form always work as a fallback. */
export function PlacePicker({ lat, lng, onChange }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<google.maps.Map | null>(null);
  const marker = useRef<google.maps.marker.AdvancedMarkerElement | null>(null);
  const cb = useRef(onChange);
  const [query, setQuery] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => { cb.current = onChange; });

  useEffect(() => {
    if (!key || !el.current) return;
    let dead = false;
    (async () => {
      try {
        const w = window as unknown as { __btMapsKey?: string };
        if (w.__btMapsKey !== key) { setOptions({ key, v: "weekly" }); w.__btMapsKey = key; }
        const { Map } = (await importLibrary("maps")) as google.maps.MapsLibrary;
        const { AdvancedMarkerElement } = (await importLibrary("marker")) as google.maps.MarkerLibrary;
        if (dead || !el.current) return;
        const has = Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);
        const center = has ? { lat, lng } : START;
        const m = new Map(el.current, { center, zoom: has ? 16 : 6, mapId, disableDefaultUI: true, zoomControl: true, gestureHandling: "cooperative" });
        const pin = new AdvancedMarkerElement({ map: m, position: center, gmpDraggable: true });
        pin.addListener("dragend", () => { const p = pin.position as google.maps.LatLngLiteral | google.maps.LatLng | null; if (p) cb.current(typeof (p as google.maps.LatLng).lat === "function" ? (p as google.maps.LatLng).lat() : (p as google.maps.LatLngLiteral).lat, typeof (p as google.maps.LatLng).lng === "function" ? (p as google.maps.LatLng).lng() : (p as google.maps.LatLngLiteral).lng); });
        m.addListener("click", (e: google.maps.MapMouseEvent) => { if (e.latLng) { pin.position = e.latLng; cb.current(e.latLng.lat(), e.latLng.lng()); } });
        map.current = m; marker.current = pin; setReady(true);
      } catch {
        setNote("The map could not load. Type the latitude and longitude below instead.");
      }
    })();
    return () => { dead = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the pin in step when the number boxes change.
  useEffect(() => {
    if (!ready || !marker.current || !Number.isFinite(lat) || !Number.isFinite(lng)) return;
    marker.current.position = { lat, lng };
  }, [lat, lng, ready]);

  async function search() {
    if (!query.trim() || !ready) return;
    setNote(null);
    try {
      const { Place } = (await importLibrary("places")) as google.maps.PlacesLibrary;
      const { places } = await Place.searchByText({ textQuery: query, fields: ["location", "formattedAddress"], maxResultCount: 1 });
      const hit = places[0];
      if (!hit?.location) return setNote("No match. Try a fuller name, or click the map.");
      map.current?.setCenter(hit.location); map.current?.setZoom(17);
      cb.current(hit.location.lat(), hit.location.lng(), hit.formattedAddress ?? undefined);
    } catch {
      setNote("Search is not available right now. Click the map to place the pin.");
    }
  }

  if (!key) return <p className="text-body-small text-neutral-600">The map is not set up here, so type the latitude and longitude below.</p>;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <input value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void search(); } }} aria-label="Search for the place" placeholder="Search the cafe on the map" className="h-12 min-w-0 flex-1 rounded-full bg-neutral-50 px-4 text-body text-neutral-800 outline-none focus-visible:ring-2 focus-visible:ring-orange-500" />
        <button type="button" onClick={() => void search()} className="h-12 rounded-full border border-neutral-500 bg-white px-6 text-button text-neutral-800">Find</button>
      </div>
      <div ref={el} className="h-72 w-full rounded-2xl bg-neutral-50" role="application" aria-label="Map: click or drag the pin to set the location" />
      {note ? <p role="status" className="text-body-small text-neutral-600">{note}</p> : null}
    </div>
  );
}
