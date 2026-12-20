import { isSupabaseConfigured } from "@/lib/supabase/config";

/**
 * Filters (price per person and tags) are hidden from visitors on the real site until the owner sets
 * NEXT_PUBLIC_FILTERS_ENABLED=true in Vercel (and redeploys). In sample mode (staging previews, local) they are on,
 * so the feature can be checked. The admin form always has the price and tag fields.
 */
export function filtersEnabled(): boolean {
  return process.env.NEXT_PUBLIC_FILTERS_ENABLED === "true" || !isSupabaseConfigured();
}
