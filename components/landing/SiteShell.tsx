"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { selectedSlugFromPath } from "@/lib/urls";
import { useReloadWhenRestored } from "@/lib/useReloadWhenRestored";
import type { Cafe } from "@/lib/types";
import { LandingShell } from "./LandingShell";

/**
 * The landing screen (map, list, search) shared by every public page, so the map is built once and stays
 * while a cafe opens and closes. It follows the address to know which cafe is open.
 */
export function SiteShell({ cafes, children }: { cafes: Cafe[]; children: ReactNode }) {
  useReloadWhenRestored();
  const selectedSlug = selectedSlugFromPath(usePathname());
  return <LandingShell cafes={cafes} selectedSlug={selectedSlug}>{children}</LandingShell>;
}
