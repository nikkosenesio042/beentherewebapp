import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { CafeImage } from "@/lib/types";

const upload = vi.hoisted(() => vi.fn(async () => ({ error: null })));
vi.mock("@/lib/supabase/browser", () => ({ createBrowserClient: () => ({ storage: { from: () => ({ upload }) } }) }));
vi.mock("@/lib/images-browser", () => ({ resizeToWebp: async () => ({ blob: new Blob(["x"], { type: "image/webp" }), width: 810, height: 1440 }) }));

import { PhotoCarousel } from "@/components/cafe/PhotoCarousel";
import { PhotoManager } from "@/components/admin/PhotoManager";
import { PHOTO_CACHE_SECONDS, UPLOAD_MAX_EDGE, UPLOAD_QUALITY } from "@/lib/images";

const img = (n: number): CafeImage => ({ id: `i${n}`, url: `/sample/x-${n}.svg`, position: n, width: 810, height: 1440, isCover: n === 0 });
const five = [0, 1, 2, 3, 4].map(img);
const photo = (n: number) => screen.getByAltText(`Sanfo photo ${n} of 5`);

describe("the photo carousel loads the first photo first", () => {
  it("fetches photo 1 at high priority, the next one ahead of time, and holds the rest back", () => {
    render(<PhotoCarousel images={five} cafeName="Sanfo" />);
    expect(photo(1)).toHaveAttribute("loading", "eager");
    expect(photo(1)).toHaveAttribute("fetchpriority", "high");
    expect(photo(2)).toHaveAttribute("loading", "eager");
    expect(photo(2)).toHaveAttribute("fetchpriority", "low");
    for (const n of [3, 4, 5]) expect(photo(n)).toHaveAttribute("loading", "lazy");
  });
  it("starts fetching the following photo as soon as a visitor reaches the current one", async () => {
    render(<PhotoCarousel images={five} cafeName="Sanfo" />);
    await userEvent.click(screen.getByRole("button", { name: "Next photo" }));
    expect(photo(3)).toHaveAttribute("loading", "eager");
    expect(photo(4)).toHaveAttribute("loading", "lazy");
  });
  it("keeps already-seen photos loaded when going back", async () => {
    render(<PhotoCarousel images={five} cafeName="Sanfo" />);
    await userEvent.click(screen.getByRole("button", { name: "Next photo" }));
    await userEvent.click(screen.getByRole("button", { name: "Previous photo" }));
    expect(photo(3)).toHaveAttribute("loading", "eager");
  });
  it("shows a quiet placeholder behind every photo while it loads, and not to screen readers", () => {
    const { container } = render(<PhotoCarousel images={five} cafeName="Sanfo" />);
    const slide = container.querySelector('[aria-roledescription="slide"]')!;
    const ph = slide.querySelector("[data-photo-placeholder]")!;
    expect(ph).toHaveAttribute("aria-hidden", "true");
    expect(ph).toHaveClass("motion-safe:animate-pulse");
    expect(slide.querySelector("img")).toHaveClass("relative");
  });
});

describe("new uploads are lighter and cached for a year", () => {
  it("uses a 1440px long edge at 75% quality", () => {
    expect(UPLOAD_MAX_EDGE).toBe(1440);
    expect(UPLOAD_QUALITY).toBe(0.75);
  });
  it("uploads each photo with a one-year cache", async () => {
    render(<PhotoManager photos={[]} coverIndex={0} onChange={() => {}} />);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    await userEvent.upload(input, new File(["a"], "a.jpg", { type: "image/jpeg" }));
    await waitFor(() => expect(upload).toHaveBeenCalled());
    expect((upload.mock.calls[0] as unknown[])[2]).toMatchObject({ contentType: "image/webp", cacheControl: PHOTO_CACHE_SECONDS });
    expect(PHOTO_CACHE_SECONDS).toBe("31536000");
  });
});
