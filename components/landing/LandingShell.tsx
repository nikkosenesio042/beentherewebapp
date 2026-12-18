"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { TopNav } from "@/components/ui/TopNav";
import { citiesOf, filterCafes, pinBorders, sortForDisplay } from "@/lib/cafes";
import type { Cafe } from "@/lib/types";
import { ContactModal } from "@/components/cafe/ContactModal";
import { CafeDrawer } from "./CafeDrawer";
import { MapView } from "./MapView";

type Props = {
  cafes: Cafe[];
  /** Overrides NEXT_PUBLIC_GOOGLE_MAPS_API_KEY (used by tests); empty string forces the placeholder map. */
  mapsApiKey?: string;
  /** Slug of the cafe whose details are open, if any: the map glides to it. */
  selectedSlug?: string | null;
  /** The cafe details panel, rendered over the map (Task 6). */
  children?: ReactNode;
};

export function LandingShell({ cafes, mapsApiKey, selectedSlug = null, children }: Props) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [city, setCity] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);

  const sorted = useMemo(() => sortForDisplay(cafes), [cafes]);
  const cities = useMemo(() => citiesOf(cafes), [cafes]);
  const borders = useMemo(() => pinBorders(cafes), [cafes]);
  const visible = useMemo(() => filterCafes(sorted, { query, city }), [sorted, query, city]);

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-neutral-100">
      <div data-map className="absolute inset-0">
        {mapFailed ? (
          <div role="status" className="flex size-full items-center justify-center bg-neutral-100 text-body text-neutral-500">
            Map unavailable right now
          </div>
        ) : (
          <MapView
            apiKey={mapsApiKey}
            cafes={visible}
            borders={borders}
            focusSlug={selectedSlug}
            onSelect={(slug) => router.push(`/cafe/${slug}`)}
            onError={() => setMapFailed(true)}
          />
        )}
      </div>

      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col p-3 md:w-[456px] md:gap-3 md:p-4">
        <div className="pointer-events-auto animate-nav-in motion-reduce:animate-none">
          <TopNav onContact={() => setContactOpen(true)} />
        </div>
        <CafeDrawer
          cafes={visible}
          totalCount={cafes.length}
          cities={cities}
          city={city}
          onCity={setCity}
          query={query}
          onQuery={setQuery}
          expanded={expanded}
          onToggle={setExpanded}
        />
      </div>

      {children}
      <ContactModal open={contactOpen} onClose={() => setContactOpen(false)} />
    </div>
  );
}
