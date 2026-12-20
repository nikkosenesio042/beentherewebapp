import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeCafe } from "../helpers";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@googlemaps/js-api-loader", () => ({ importLibrary: vi.fn(), setOptions: vi.fn() }));
vi.mock("@googlemaps/markerclusterer", () => ({ MarkerClusterer: class {} }));

import { LandingShell } from "@/components/landing/LandingShell";

// The real site (Supabase connected) before the owner sets NEXT_PUBLIC_FILTERS_ENABLED=true.
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://x.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "k");
});
afterEach(() => vi.unstubAllEnvs());

describe("filters switched off", () => {
  it("shows no Filters button and no map chips, but still lists and searches cafes", () => {
    render(<LandingShell cafes={[makeCafe({ name: "Only Cafe", tags: ["wifi"] })]} mapsApiKey="" splash={false} />);
    expect(screen.queryByRole("button", { name: /^Filters/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Price range" })).toBeNull();
    expect(screen.getByRole("heading", { name: "Only Cafe" })).toBeInTheDocument();
  });
  it("shows them once switched on", () => {
    vi.stubEnv("NEXT_PUBLIC_FILTERS_ENABLED", "true");
    render(<LandingShell cafes={[makeCafe({ name: "Only Cafe" })]} mapsApiKey="" splash={false} />);
    expect(screen.getByRole("button", { name: "Filters" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Price range" })).toBeInTheDocument();
  });
});
