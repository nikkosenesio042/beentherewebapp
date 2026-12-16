import { SiteShell } from "@/components/landing/SiteShell";
import { getPublishedCafes } from "@/lib/data";

// One shared layout for the home page and every cafe page: the map lives here, so it is created once
// (one map load) and glides between views instead of being rebuilt each time a cafe opens or closes.
export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const cafes = await getPublishedCafes();
  return <SiteShell cafes={cafes}>{children}</SiteShell>;
}
