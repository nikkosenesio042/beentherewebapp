import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeCafe } from "../helpers";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn() }) }));

import { CafeDetails } from "@/components/cafe/CafeDetails";
import { ReelChips } from "@/components/cafe/ReelChips";

const TT = "https://www.tiktok.com/@been.there.nz/video/123";
const IG = "https://www.instagram.com/reel/Cabc123/";

/** White text over a black scrim of the given opacity, worst case: a pure white photo underneath. */
function contrastOverWhite(alpha: number) {
  const bg = Math.round(255 * (1 - alpha));
  const lin = (c: number) => ((c / 255) ** 2.2);
  return (1 + 0.05) / (lin(bg) + 0.05);
}

describe("ReelChips", () => {
  it("keeps white text readable (4.5:1) even over a pure white photo", () => {
    const { container } = render(<ReelChips tiktokUrl={TT} instagramUrl={IG} placement="desktop" />);
    const cls = container.querySelector("a")!.className;
    const alpha = Number(/bg-black\/(\d+)/.exec(cls)?.[1]) / 100;
    expect(contrastOverWhite(alpha)).toBeGreaterThanOrEqual(4.5);
  });

  it("reads 'Watch it on' followed by the platform's logo (no platform name in the visible text), on phone and desktop", () => {
    for (const placement of ["phone", "desktop"] as const) {
      const { container, unmount } = render(<ReelChips tiktokUrl={TT} instagramUrl={IG} placement={placement} />);
      for (const a of Array.from(container.querySelectorAll("a"))) {
        expect(a.textContent?.trim()).toBe("Watch it on");
        expect(a.lastElementChild?.tagName.toLowerCase()).toBe("svg"); // logo comes after the words
      }
      unmount();
    }
  });

  it("shows a TikTok and an Instagram chip that open the reels in a new tab", () => {
    render(<ReelChips tiktokUrl={TT} instagramUrl={IG} />);
    const tt = screen.getByRole("link", { name: "Watch it on Tiktok" });
    const ig = screen.getByRole("link", { name: "Watch it on Instagram" });
    expect(tt).toHaveAttribute("href", TT);
    expect(ig).toHaveAttribute("href", IG);
    for (const a of [tt, ig]) {
      expect(a).toHaveAttribute("target", "_blank");
      expect(a.getAttribute("rel")).toMatch(/noopener/);
      expect(a.getAttribute("rel")).toMatch(/noreferrer/);
    }
  });
  it("shows only the chips a cafe has links for", () => {
    const { rerender } = render(<ReelChips tiktokUrl={null} instagramUrl={IG} />);
    expect(screen.queryByRole("link", { name: "Watch it on Tiktok" })).toBeNull();
    expect(screen.getByRole("link", { name: "Watch it on Instagram" })).toBeInTheDocument();
    rerender(<ReelChips tiktokUrl={TT} instagramUrl={null} />);
    expect(screen.getByRole("link", { name: "Watch it on Tiktok" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Watch it on Instagram" })).toBeNull();
  });
  it("renders nothing at all when there are no links", () => {
    const { container } = render(<ReelChips tiktokUrl={null} instagramUrl={null} />);
    expect(container).toBeEmptyDOMElement();
  });
  it("never renders an unsafe or look-alike link, even if one reached the database", () => {
    const { container } = render(<ReelChips tiktokUrl="javascript:alert(1)" instagramUrl="https://instagram.com.evil.com/reel/x" />);
    expect(container).toBeEmptyDOMElement();
  });
  it("styles the chips as outlined, see-through pills with a 16px brand icon", () => {
    render(<ReelChips tiktokUrl={TT} instagramUrl={IG} />);
    const tt = screen.getByRole("link", { name: "Watch it on Tiktok" });
    expect(tt).toHaveClass("border-white", "text-white", "rounded-full");
    expect(tt.querySelector("svg")).toHaveAttribute("width", "16");
  });
});

describe("reel chips on the cafe page", () => {
  const cafe = makeCafe({ id: "c1", name: "Sanfo Coffee", tiktokReelUrl: TT, instagramReelUrl: IG });
  beforeEach(() => vi.stubGlobal("fetch", vi.fn()));

  it("has one set for phones (riding on the sheet) and one for desktop (on the photo), each showing both chips", () => {
    render(<CafeDetails cafe={cafe} comments={[]} glimpse="hi" />);
    expect(screen.getAllByRole("link", { name: "Watch it on Tiktok" })).toHaveLength(2);
    expect(screen.getAllByRole("link", { name: "Watch it on Instagram" })).toHaveLength(2);
    const sets = document.querySelectorAll("[data-reel-chips]");
    expect(sets).toHaveLength(2);
    const phone = document.querySelector('[data-reel-chips="phone"]') as HTMLElement;
    const desktop = document.querySelector('[data-reel-chips="desktop"]') as HTMLElement;
    expect(phone).toHaveClass("md:hidden");
    expect(desktop).toHaveClass("max-md:hidden");
    expect(phone.closest("[data-sheet]")).not.toBeNull(); // moves with the sheet
    expect(desktop.closest("[data-sheet]")).toBeNull(); // fixed to the photo
  });
  it("on phones the chips are centred 14px Body text in a 32px chip, wrap rather than cut the text, and sit just above the sheet", () => {
    render(<CafeDetails cafe={cafe} comments={[]} glimpse="hi" />);
    const phone = document.querySelector('[data-reel-chips="phone"]') as HTMLElement;
    expect(phone).toHaveClass("absolute", "bottom-full", "px-4", "pb-4", "flex-wrap", "justify-center");
    phone.querySelectorAll("a").forEach((a) => {
      expect(a).toHaveClass("text-body", "h-8");
      expect(a).not.toHaveClass("text-body-small");
      expect(a).not.toHaveClass("max-md:flex-auto"); // chips keep their own width and sit centred
    });
  });
  it("on desktop the chips are small 12px text, centred at the bottom of the photo in ONE row (never stacked), every chip reading 'Watch it on' + the platform logo", () => {
    render(<CafeDetails cafe={cafe} comments={[]} glimpse="hi" />);
    const desktop = document.querySelector('[data-reel-chips="desktop"]') as HTMLElement;
    expect(desktop).toHaveClass("absolute", "bottom-4", "inset-x-3", "justify-center", "flex-nowrap");
    expect(desktop).not.toHaveClass("flex-wrap");
    expect(desktop).not.toHaveClass("left-4");
    desktop.querySelectorAll("a").forEach((a) => expect(a).toHaveClass("text-body-small"));
  });
  it("on phones the chips fade away once the sheet is opening, so they never crowd the top buttons", async () => {
    const { default: userEvent } = await import("@testing-library/user-event");
    render(<CafeDetails cafe={cafe} comments={[]} glimpse="hi" />);
    const phone = () => document.querySelector('[data-reel-chips="phone"]') as HTMLElement;
    expect(phone()).not.toHaveClass("opacity-0");
    await userEvent.click(screen.getByRole("button", { name: "Expand details" }));
    expect(phone()).toHaveClass("opacity-0", "pointer-events-none");
  });
  it("shows no chips for a cafe without reel links", () => {
    render(<CafeDetails cafe={makeCafe({ id: "c2" })} comments={[]} glimpse="hi" />);
    expect(document.querySelector("[data-reel-chips]")).toBeNull();
  });
});
