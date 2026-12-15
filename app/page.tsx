import { LandingShell } from "@/components/landing/LandingShell";
import { getPublishedCafes } from "@/lib/data";

export default async function Home() {
  const cafes = await getPublishedCafes();
  return <LandingShell cafes={cafes} />;
}
