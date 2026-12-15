import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@googlemaps/js-api-loader", () => ({ importLibrary: vi.fn(), setOptions: vi.fn() }));
vi.mock("@googlemaps/markerclusterer", () => ({ MarkerClusterer: class {} }));

import { ContactModal } from "@/components/cafe/ContactModal";
import { LandingShell } from "@/components/landing/LandingShell";
import { makeCafe } from "../helpers";

const TITLE = "We’d love to hear from you!";

describe("ContactModal", () => {
  it("renders nothing when closed", () => {
    render(<ContactModal open={false} onClose={() => {}} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
  it("shows the illustration, a green centered title and the intro copy", () => {
    render(<ContactModal open onClose={() => {}} />);
    const dialog = screen.getByRole("dialog", { name: TITLE });
    expect(dialog.querySelector("img")).toHaveAttribute("src", "/illustrations/contact.webp");
    expect(screen.getByRole("heading", { name: TITLE })).toHaveClass("text-green-500", "text-center");
    expect(
      screen.getByText("If you’d like to invite us, recommend a place, or give feedback about our site, reach out to us on our socials."),
    ).toHaveClass("text-center");
  });
  it("is a layered scene: still base picture, two heads that nod, rising steam; all motion only when allowed", () => {
    render(<ContactModal open onClose={() => {}} />);
    const dialog = screen.getByRole("dialog", { name: TITLE });
    const imgs = [...dialog.querySelectorAll("img")].map((i) => i.getAttribute("src"));
    expect(imgs).toEqual(["/illustrations/contact.webp", "/illustrations/contact-man-head.webp", "/illustrations/contact-woman-head.webp"]);
    expect(dialog.querySelector("[data-scene]")).toHaveClass("motion-safe:animate-drift");
    const heads = dialog.querySelectorAll("[data-head]");
    expect(heads.length).toBe(2);
    expect(heads[0]).toHaveClass("motion-safe:animate-nod-a");
    expect(heads[1]).toHaveClass("motion-safe:animate-nod-b");
    heads.forEach((h) => expect(h).toHaveAttribute("alt", ""));
    const steam = dialog.querySelectorAll("[data-steam]");
    expect(steam.length).toBe(6); // three overlapping wisps per mug keep the steam continuous
    steam.forEach((w) => {
      expect(w).toHaveAttribute("aria-hidden", "true");
      expect(w).toHaveClass("motion-safe:animate-steam");
    });
    // each mug's three wisps are staggered so there is always one mid-rise
    const delays = [...steam].map((w) => (w as HTMLElement).style.animationDelay);
    expect(delays).toEqual(["0s", "-1.5s", "-3s", "0s", "-1.5s", "-3s"]);
    // with motion reduced, one still wisp per mug stays visible and the rest are hidden
    expect([...steam].filter((w) => w.classList.contains("hidden")).length).toBe(4);
  });
  it("links to Instagram and TikTok in a new tab, with 20px icons", () => {
    render(<ContactModal open onClose={() => {}} />);
    const ig = screen.getByRole("link", { name: "Check us out on Instagram" });
    const tt = screen.getByRole("link", { name: "Check us out on Tiktok" });
    expect(ig).toHaveAttribute("href", "https://www.instagram.com/been.there.nz/");
    expect(tt).toHaveAttribute("href", "https://www.tiktok.com/@been.there.nz");
    for (const a of [ig, tt]) {
      expect(a).toHaveAttribute("target", "_blank");
      expect(a).toHaveAttribute("rel", "noopener noreferrer");
      expect(a).toHaveClass("h-12", "rounded-full");
      expect(a.querySelector("svg")).toHaveAttribute("width", "20");
    }
  });
  it("collects nothing: no inputs and no network call", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<ContactModal open onClose={() => {}} />);
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("closes with Escape", async () => {
    const onClose = vi.fn();
    render(<ContactModal open onClose={onClose} />);
    await userEvent.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("Contact Us from the landing page", () => {
  it("opens from the top-nav button", async () => {
    render(<LandingShell cafes={[makeCafe()]} mapsApiKey="" />);
    await userEvent.click(screen.getByRole("button", { name: /Contact Us/ }));
    expect(screen.getByRole("dialog", { name: TITLE })).toBeInTheDocument();
  });
});
