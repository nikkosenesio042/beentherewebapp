import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CafeDetails } from "@/components/cafe/CafeDetails";
import { LandingShell } from "@/components/landing/LandingShell";
import { getApprovedComments, getCafeBySlug, getPublishedCafes } from "@/lib/data";
import { htmlToText, sanitizeDescription } from "@/lib/sanitize";

// Cafe pages must answer a real HTTP 404 for unknown or unpublished slugs, which a Suspense
// streaming shell would turn into a 200. Known cafes are still prerendered via generateStaticParams.
export const instant = false;

export async function generateStaticParams() {
  const params = (await getPublishedCafes()).map((c) => ({ slug: c.slug }));
  // Cache Components needs at least one entry to validate the route at build time. With no published cafe yet
  // this placeholder is used; it matches no cafe, so visiting it is a normal 404.
  return params.length ? params : [{ slug: "no-cafes-yet" }];
}

export async function generateMetadata({ params }: PageProps<"/cafe/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const cafe = await getCafeBySlug(slug);
  if (!cafe) return {};
  const description = htmlToText(sanitizeDescription(cafe.descriptionHtml)).slice(0, 160);
  return {
    title: `${cafe.name} · been there`,
    description,
    openGraph: { title: cafe.name, description, images: [cafe.coverImageUrl] },
  };
}

export default async function CafePage({ params }: PageProps<"/cafe/[slug]">) {
  const { slug } = await params;
  const cafe = await getCafeBySlug(slug);
  if (!cafe) notFound();
  const [cafes, comments] = await Promise.all([getPublishedCafes(), getApprovedComments(cafe.id)]);
  const safeHtml = sanitizeDescription(cafe.descriptionHtml);
  return (
    <LandingShell cafes={cafes}>
      <CafeDetails
        cafe={{ ...cafe, descriptionHtml: safeHtml }}
        comments={comments}
        glimpse={htmlToText(safeHtml)}
      />
    </LandingShell>
  );
}
