"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { TopNav } from "@/components/ui/TopNav";
import { citiesOf, filterCafes, pinBorders, sortForDisplay } from "@/lib/cafes";
import { FilterPanel } from "@/components/filters/FilterPanel";
import { MapFilterChips } from "@/components/filters/MapFilterChips";
import { filtersEnabled } from "@/lib/featureFlags";
import { NO_FILTERS, type Filters } from "@/lib/filters";
import type { Cafe } from "@/lib/types";
import { ContactModal } from "@/components/cafe/ContactModal";
import { markSplashSeen, splashSeen } from "@/lib/splash";
import { CafeDrawer } from "./CafeDrawer";
import { MapView } from "./MapView";
import { Splash, SPLASH_MIN_MS } from "./Splash";

type Props = {
  cafes: Cafe[];
  /** Overrides NEXT_PUBLIC_GOOGLE_MAPS_API_KEY (used by tests); empty string forces the placeholder map. */
  mapsApiKey?: string;
  /** Slug of the cafe whose details are open, if any: the map glides to it. */
  selectedSlug?: string | null;
  /** Play the opening splash screen (once per visit). */
  splash?: boolean;
  /** The cafe details panel, rendered over the map (Task 6). */
  children?: ReactNode;
};

// If the map has not settled by now, show the page anyway.
const READY_FALLBACK_MS = 4000;
// With reduced motion the logo is not written out, so it only needs a short look.
const REDUCED_SPLASH_MS = 500;

export function LandingShell({ cafes, mapsApiKey, selectedSlug = null, splash = true, children }: Props) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [city, setCity] = useState<string | null>(null);
  const showFilters = filtersEnabled();
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  // The splash covers the page first. The map, nav, drawer and pins wait for BOTH the splash's moment and the map
  // being on screen, then arrive together as the splash eases out.
  const [showSplash] = useState(() => splash && !splashSeen());
  const [splashGone, setSplashGone] = useState(!showSplash);
  const [splashDone, setSplashDone] = useState(!showSplash);
  const [mapReady, setMapReady] = useState(false);
  const ready = mapReady && splashDone;
  useEffect(() => {
    const t = window.setTimeout(() => setMapReady(true), READY_FALLBACK_MS); // never leave the page hidden
    return () => window.clearTimeout(t);
  }, []);
  useEffect(() => {
    if (!showSplash) return;
    markSplashSeen();
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const t = window.setTimeout(() => setSplashDone(true), reduced ? REDUCED_SPLASH_MS : SPLASH_MIN_MS);
    return () => window.clearTimeout(t);
  }, [showSplash]);

  const sorted = useMemo(() => sortForDisplay(cafes), [cafes]);
  const cities = useMemo(() => citiesOf(cafes), [cafes]);
  const borders = useMemo(() => pinBorders(cafes), [cafes]);
  const visible = useMemo(() => filterCafes(sorted, { query, city, filters }), [sorted, query, city, filters]);
  const countMatches = (f: Filters) => filterCafes(sorted, { query, city, filters: f }).length;

  return (
    <div data-ready={ready ? "" : undefined} className="relative h-dvh w-full overflow-hidden bg-neutral-100">
      <div data-map className={`absolute inset-0 ${ready ? "" : "invisible"}`}>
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
            onError={() => { setMapFailed(true); setMapReady(true); }}
            onReady={() => setMapReady(true)}
          />
        )}
      </div>

      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col p-3 md:w-[456px] md:gap-3 md:p-4">
        <div className={`pointer-events-auto ${ready ? "animate-nav-in motion-reduce:animate-none" : "invisible"}`}>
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
          showFilters={showFilters}
          filters={filters}
          onOpenFilters={() => setFiltersOpen(true)}
          onClearFilters={() => setFilters(NO_FILTERS)}
          expanded={expanded}
          onToggle={setExpanded}
          ready={ready}
        />
      </div>

      {showFilters && ready && <MapFilterChips filters={filters} onChange={setFilters} matches={visible.length} hidden={selectedSlug !== null} />}
      {showFilters && <FilterPanel open={filtersOpen} applied={filters} countMatches={countMatches} onApply={setFilters} onClose={() => setFiltersOpen(false)} />}
      {children}
      {!splashGone && <Splash leaving={ready} onGone={() => setSplashGone(true)} />}
      <ContactModal open={contactOpen} onClose={() => setContactOpen(false)} />
    </div>
  );
}
