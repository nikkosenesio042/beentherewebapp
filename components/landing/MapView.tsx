"use client";

import { GoogleMap, type MapProps } from "./GoogleMap";
import { PlaceholderMap } from "./PlaceholderMap";

/** Google Map when an API key is configured, otherwise the placeholder map. */
export function MapView({ apiKey, ...props }: MapProps & { apiKey?: string }) {
  const key = apiKey ?? process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";
  return key ? <GoogleMap {...props} apiKey={key} /> : <PlaceholderMap {...props} />;
}
