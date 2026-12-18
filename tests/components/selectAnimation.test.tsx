import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { makeCafe } from "../helpers";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn() }) }));

import { CafeCard } from "@/components/ui/CafeCard";
import { CafeDetails } from "@/components/cafe/CafeDetails";

describe("selecting a cafe animates in, softly, and never for reduced-motion visitors", () => {
  const cafe = makeCafe({ name: "Foam" });
  it("fades the backdrop in", () => {
    const { container } = render(<CafeDetails cafe={cafe} comments={[]} glimpse="hi" />);
    expect(container.firstElementChild).toHaveClass("animate-fade-in", "motion-reduce:animate-none");
  });
  it("eases the name, back and directions bar down from above, like the home page's top nav", () => {
    const { container } = render(<CafeDetails cafe={cafe} comments={[]} glimpse="hi" />);
    const bar = screen.getByRole("link", { name: /directions/i }).parentElement as HTMLElement;
    expect(bar).toContainElement(screen.getByRole("button", { name: /back/i }));
    expect(bar).toHaveClass("animate-nav-in", "motion-reduce:animate-none", "await-ready");
    expect(container.querySelector(".md\\:animate-pop-in")).toBeNull(); // the old pop is gone
  });
  it("eases the phone's details sheet up from below, like the home page's drawer", () => {
    const { container } = render(<CafeDetails cafe={cafe} comments={[]} glimpse="hi" />);
    const sheet = container.querySelector("[data-sheet]") as HTMLElement;
    expect(sheet).toHaveClass("max-md:animate-sheet-in", "max-md:motion-reduce:animate-none", "await-ready");
    expect(sheet.className).not.toMatch(/sheet-rise/);
  });
  it("eases the desktop card up from below as well", () => {
    const { container } = render(<CafeDetails cafe={cafe} comments={[]} glimpse="hi" />);
    const card = container.querySelector("main") as HTMLElement;
    expect(card).toHaveClass("md:animate-drawer-in", "md:motion-reduce:animate-none", "await-ready"); // must out-rank the md rule for reduced-motion visitors
  });
  it("gives a cafe card a gentle press", () => {
    const { container } = render(<CafeCard cafe={cafe} href="/cafe/foam" />);
    const a = container.querySelector("a")!;
    expect(a).toHaveClass("active:scale-[0.98]", "motion-reduce:transition-none");
    expect(a.className).toMatch(/transition-\[[^\]]*scale/); // the press scale still glides
  });
});
