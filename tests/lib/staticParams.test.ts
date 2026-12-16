import { describe, expect, it, vi } from "vitest";

const cafes: { slug: string }[] = [];
vi.mock("@/lib/data", () => ({ getPublishedCafes: async () => cafes, getCafeBySlug: vi.fn(), getApprovedComments: vi.fn() }));
vi.mock("@/components/cafe/CafeDetails", () => ({ CafeDetails: () => null }));
vi.mock("@/components/landing/LandingShell", () => ({ LandingShell: () => null }));

import { generateStaticParams } from "@/app/(site)/cafe/[slug]/page";

describe("cafe page generateStaticParams", () => {
  it("returns at least one entry even when no cafe is published yet (Cache Components requires it)", async () => {
    expect((await generateStaticParams()).length).toBeGreaterThan(0);
  });
  it("returns the real slugs when cafes exist", async () => {
    cafes.push({ slug: "foam" });
    expect(await generateStaticParams()).toEqual([{ slug: "foam" }]);
    cafes.length = 0;
  });
});
