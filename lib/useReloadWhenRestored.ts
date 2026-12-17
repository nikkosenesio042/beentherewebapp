"use client";

import { useEffect } from "react";

/**
 * Safari freezes a page when you leave it (for example to the Google Maps app) and can bring it back frozen:
 * the map stops responding and buttons do nothing. When that happens ("pageshow" with persisted = true) we reload,
 * which gives a fresh, working page.
 */
export function useReloadWhenRestored(reload: () => void = () => window.location.reload()): void {
  useEffect(() => {
    const onShow = (event: Event) => {
      if ((event as PageTransitionEvent).persisted) reload();
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, [reload]);
}
