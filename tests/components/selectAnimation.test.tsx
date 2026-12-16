import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { makeCafe } from "../helpers";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn() }) }));

import { CafeCard } from "@/components/ui/CafeCard";
import { CafeDetails } from "@/components/cafe/CafeDetails";

describe("selecting a cafe animates in, softly, and never for reduced-motion visitors", () => {
  const cafe = makeCafe({ name: "Foam" });
  it("fades the backdrop and pops the desktop card up", () => {
    const { container } = render(<CafeDetails cafe={cafe} comments={[]} glimpse="hi" />);
    const overlay = container.firstElementChild as HTMLElement;
    expect(overlay).toHaveClass("animate-fade-in", "motion-reduce:animate-none");
    const pop = overlay.firstElementChild as HTMLElement; // the card wrapper
    expect(pop.className).toMatch(/md:animate-pop-in/);
    expect(pop.className).toMatch(/md:motion-reduce:animate-none/); // must out-rank the md rule, or reduced-motion visitors would still see it
  });
  it("lifts the phone sheet up from below", () => {
    const { container } = render(<CafeDetails cafe={cafe} comments={[]} glimpse="hi" />);
    const sheet = container.querySelector("[data-sheet]") as HTMLElement;
    expect(sheet).toHaveClass("max-md:animate-sheet-rise", "max-md:motion-reduce:animate-none");
  });
  it("gives a cafe card a gentle press", () => {
    const { container } = render(<CafeCard cafe={cafe} href="/cafe/foam" />);
    const a = container.querySelector("a")!;
    expect(a).toHaveClass("active:scale-[0.98]", "transition-transform", "motion-reduce:transition-none");
  });
});
