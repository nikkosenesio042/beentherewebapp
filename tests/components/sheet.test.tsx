import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeCafe } from "../helpers";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn() }) }));
vi.mock("@googlemaps/js-api-loader", () => ({ importLibrary: vi.fn(), setOptions: vi.fn() }));
vi.mock("@googlemaps/markerclusterer", () => ({ MarkerClusterer: class {} }));

import { LandingShell } from "@/components/landing/LandingShell";
import { CafeDetails } from "@/components/cafe/CafeDetails";

const cafes = [
  makeCafe({ name: "Older Cafe", city: "Manila", publishedAt: "2026-02-01T00:00:00Z" }),
  makeCafe({ name: "Newest Cafe", city: "Makati", publishedAt: "2026-05-01T00:00:00Z" }),
];
const cafe = makeCafe({ id: "c1", name: "Sanfo Coffee", descriptionHtml: "<p>Long text</p>" });

// jsdom has no layout: give every sheet a 700px-tall box. The built-in peek heights then fix the collapsed
// offset (drawer 300 -> 400px down, details 120 -> 580px down).
const DRAWER_REST = 400;
const DETAILS_REST = 580;
let now = 0;
beforeEach(() => {
  now = 0;
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(700);
  vi.spyOn(performance, "now").mockImplementation(() => now);
});
afterEach(() => vi.restoreAllMocks());

const y = () => (document.querySelector("[data-sheet]") as HTMLElement).style.getPropertyValue("--sheet-y");
const sheet = () => document.querySelector("[data-sheet]") as HTMLElement;
const finger = (el: Element) => ({
  down: (at: number) => fireEvent.touchStart(el, { touches: [{ clientY: at }] }),
  move: (at: number, ms = 100) => { now += ms; fireEvent.touchMove(el, { touches: [{ clientY: at }] }); },
  up: (at: number) => fireEvent.touchEnd(el, { changedTouches: [{ clientY: at }] }),
});
const firstCard = () => screen.getAllByRole("heading", { level: 2 })[0];

describe("the cafe list drawer follows the finger", () => {
  it("starts collapsed, resting a peek's height above the bottom", () => {
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    expect(y()).toBe(`${DRAWER_REST}px`);
    expect(screen.getByRole("button", { name: "Expand cafe list" })).toHaveAttribute("aria-expanded", "false");
  });
  it("moves with the finger while dragging, one pixel for one pixel", () => {
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    const f = finger(firstCard());
    f.down(600);
    f.move(560);
    expect(y()).toBe(`${DRAWER_REST - 40}px`);
    f.move(450);
    expect(y()).toBe(`${DRAWER_REST - 150}px`);
  });
  it("shows the rest of the list while dragging so it is not cut off mid-way", () => {
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    const second = () => screen.getAllByRole("heading", { level: 2 })[1].closest("a")!;
    expect(second()).toHaveClass("max-md:hidden");
    const f = finger(firstCard());
    f.down(600);
    f.move(560);
    expect(second()).not.toHaveClass("max-md:hidden");
  });
  it("cannot be dragged past fully open or below its resting place", () => {
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    const f = finger(firstCard());
    f.down(600);
    f.move(100);
    expect(y()).toBe("0px");
    f.move(900);
    expect(y()).toBe(`${DRAWER_REST}px`);
  });
  it("opens fully when released past halfway and closes again when released before halfway", () => {
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    let f = finger(firstCard());
    f.down(600); f.move(300, 600); f.up(300);
    expect(y()).toBe("0px");
    expect(screen.getByRole("button", { name: "Collapse cafe list" })).toHaveAttribute("aria-expanded", "true");
    f = finger(firstCard());
    f.down(100); f.move(150, 600); f.up(150);
    expect(y()).toBe("0px");
    expect(screen.getByRole("button", { name: "Collapse cafe list" })).toBeInTheDocument();
  });
  it("snaps back when released after only a short, slow pull", () => {
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    const f = finger(firstCard());
    f.down(600); f.move(560, 800); f.up(560);
    expect(y()).toBe(`${DRAWER_REST}px`);
    expect(screen.getByRole("button", { name: "Expand cafe list" })).toBeInTheDocument();
  });
  it("a quick flick opens it even though it did not travel far", () => {
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    const f = finger(firstCard());
    f.down(600); f.move(570, 40); f.up(570);
    expect(y()).toBe("0px");
    expect(screen.getByRole("button", { name: "Collapse cafe list" })).toBeInTheDocument();
  });
  it("a flick down closes it", () => {
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    let f = finger(firstCard());
    f.down(600); f.move(300, 600); f.up(300);
    f = finger(firstCard());
    f.down(200); f.move(240, 40); f.up(240);
    expect(y()).toBe(`${DRAWER_REST}px`);
  });
  it("ignores tiny movements so taps still open a cafe", () => {
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    const f = finger(firstCard());
    f.down(600); f.move(597); f.up(597);
    expect(y()).toBe(`${DRAWER_REST}px`);
    expect(screen.getByRole("button", { name: "Expand cafe list" })).toBeInTheDocument();
  });
  it("when open, a swipe up scrolls the list instead of dragging the sheet", () => {
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    let f = finger(firstCard());
    f.down(600); f.move(300, 600); f.up(300);
    f = finger(firstCard());
    f.down(500);
    const notPrevented = fireEvent.touchMove(firstCard(), { touches: [{ clientY: 400 }] });
    expect(notPrevented).toBe(true); // native scrolling was not blocked
    expect(y()).toBe("0px");
  });
  it("when open and scrolled down, a swipe down scrolls back up instead of closing", () => {
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    let f = finger(firstCard());
    f.down(600); f.move(300, 600); f.up(300);
    (firstCard().closest("[data-sheet-scroll]") as HTMLElement).scrollTop = 80;
    f = finger(firstCard());
    f.down(300); f.move(500, 600); f.up(500);
    expect(y()).toBe("0px");
  });
  it("blocks the page's own scroll only while the sheet is being dragged", () => {
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    const f = finger(firstCard());
    f.down(600);
    expect(fireEvent.touchMove(firstCard(), { touches: [{ clientY: 520 }] })).toBe(false);
  });
  it("the handle still toggles by tap and keyboard", async () => {
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    await userEvent.click(screen.getByRole("button", { name: "Expand cafe list" }));
    expect(y()).toBe("0px");
    await userEvent.click(screen.getByRole("button", { name: "Collapse cafe list" }));
    expect(y()).toBe(`${DRAWER_REST}px`);
  });
  it("takes no part on desktop: the sheet is only moved by the phone-size classes", () => {
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    expect(sheet().className).toMatch(/max-md:translate-y-/);
    expect(sheet().className).not.toMatch(/(^|\s)translate-y-/);
  });
});

describe("the cafe details sheet", () => {
  it("starts collapsed and follows the finger like the list", () => {
    render(<CafeDetails cafe={cafe} comments={[]} glimpse="Long text" />);
    expect(y()).toBe(`${DETAILS_REST}px`);
    const f = finger(screen.getByText("been there by nik & zel"));
    f.down(600); f.move(500);
    expect(y()).toBe(`${DETAILS_REST - 100}px`);
  });
  it("keeps the comment box out of sight until the sheet is completely open, so the photos stay clear", () => {
    render(<CafeDetails cafe={cafe} comments={[]} glimpse="Long text" />);
    const box = () => screen.getByRole("textbox", { name: "Add a comment" }).closest("[data-comment-bar]")!;
    expect(box()).toHaveClass("max-md:invisible");
    const f = finger(screen.getByText("been there by nik & zel"));
    f.down(600); f.move(500);
    expect(box()).toHaveClass("max-md:invisible"); // still hidden while the sheet is only part-way up
    f.move(30, 600); f.up(30);
    expect(y()).toBe("0px");
    expect(box()).not.toHaveClass("max-md:invisible");
  });
  it("hides the comment box again as soon as the sheet is closed, and it cannot be reached by keyboard while hidden", async () => {
    render(<CafeDetails cafe={cafe} comments={[]} glimpse="Long text" />);
    const box = () => screen.getByRole("textbox", { name: "Add a comment" }).closest("[data-comment-bar]")!;
    await userEvent.click(screen.getByRole("button", { name: "Expand details" }));
    expect(box()).not.toHaveClass("max-md:invisible");
    await userEvent.click(screen.getByRole("button", { name: "Collapse details" }));
    expect(box()).toHaveClass("max-md:invisible");
  });
  it("keeps the comment box in the layout when hidden, so opening the sheet does not shift the content", () => {
    render(<CafeDetails cafe={cafe} comments={[]} glimpse="Long text" />);
    expect(screen.getByRole("textbox", { name: "Add a comment" }).closest("[data-comment-bar]")).not.toHaveClass("max-md:hidden");
  });
});

describe("the drawer can never disappear off the bottom of the screen", () => {
  const rect = (top: number, bottom: number) => ({ top, bottom, height: bottom - top, left: 0, right: 0, width: 0, x: 0, y: top, toJSON: () => ({}) }) as DOMRect;
  // The sheet starts at y=100. Its first card is "peek-end"; where it is measured decides how much of the sheet stays visible.
  const measure = (cardBottom: number) =>
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      if (this.hasAttribute("data-peek-end")) return rect(cardBottom - 140, cardBottom);
      if (this.hasAttribute("data-sheet")) return rect(100, 800);
      return rect(0, 0);
    });

  it("keeps the search and city chips in view even when the first card is measured scrolled out of sight", () => {
    measure(110); // first card scrolled almost out of the top of the list: bottom only 10px below the sheet's top
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    expect(Number.parseFloat(y())).toBeLessThanOrEqual(700 - 160); // at least 160px of the 700px sheet remains showing
  });

  it("measures the first card as if the list were scrolled back to the top", () => {
    measure(110);
    vi.spyOn(Element.prototype, "scrollTop", "get").mockReturnValue(300); // the list has been scrolled 300px
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    // true bottom of the first card = 110 + 300 = 410, so peek = 410 - 100 + 16 = 326 and the sheet rests 700 - 326 down
    expect(y()).toBe(`${700 - 326}px`);
  });

  it("never rests lower than its own height even if measured nonsense (a negative card position)", () => {
    measure(-500);
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    expect(Number.parseFloat(y())).toBeLessThanOrEqual(700 - 160);
    expect(Number.parseFloat(y())).toBeGreaterThanOrEqual(0);
  });

  it("when hidden-looking, the open and close buttons still work (the handle stays reachable)", async () => {
    measure(110);
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    await userEvent.click(screen.getByRole("button", { name: "Expand cafe list" }));
    expect(y()).toBe("0px");
  });
});

describe("collapsing the drawer keeps your place in the list", () => {
  const scroller = () => document.querySelector("[data-sheet-scroll]") as HTMLElement;
  const settle = () => fireEvent.transitionEnd(sheet());
  const many = Array.from({ length: 6 }, (_, i) => makeCafe({ name: `Cafe ${i}`, publishedAt: `2026-06-0${6 - i}T00:00:00Z` }));
  const open = async () => {
    render(<LandingShell cafes={many} mapsApiKey="" splash={false} />);
    await userEvent.click(screen.getByRole("button", { name: "Expand cafe list" }));
    settle();
  };
  const scrollTo = (top: number) => { scroller().scrollTop = top; fireEvent.scroll(scroller()); };
  // A browser resets a scroll area to the top when its cards are hidden (display: none), which collapsing does.
  const browserResets = () => { scroller().scrollTop = 0; fireEvent.scroll(scroller()); };

  it("opens back at the spot where you last scrolled", async () => {
    await open();
    scrollTo(300);
    await userEvent.click(screen.getByRole("button", { name: "Collapse cafe list" }));
    settle();
    browserResets();
    await userEvent.click(screen.getByRole("button", { name: "Expand cafe list" }));
    expect(scroller().scrollTop).toBe(300);
  });

  it("starts at the top again when the list itself changed (search or city)", async () => {
    await open();
    scrollTo(300);
    await userEvent.click(screen.getByRole("button", { name: "Collapse cafe list" }));
    settle();
    browserResets();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Cafe 1" } });
    await userEvent.click(screen.getByRole("button", { name: "Expand cafe list" }));
    expect(scroller().scrollTop).toBe(0);
  });
});

describe("the collapsed drawer shows the cafe where you stopped scrolling", () => {
  const scroller = () => document.querySelector("[data-sheet-scroll]") as HTMLElement;
  const many = Array.from({ length: 5 }, (_, i) => makeCafe({ name: `Cafe ${i}`, publishedAt: `2026-06-0${5 - i}T00:00:00Z` }));
  const settle = () => fireEvent.transitionEnd(sheet());
  // The one card left showing once the drawer has collapsed (the others are display: none on a phone).
  const shown = () => screen.getAllByRole("heading", { level: 2 }).filter((h) => !h.closest("a")!.className.includes("max-md:hidden")).map((h) => h.textContent);
  const collapseAfterScrolling = async (top: number) => {
    render(<LandingShell cafes={many} mapsApiKey="" splash={false} />);
    await userEvent.click(screen.getByRole("button", { name: "Expand cafe list" }));
    settle();
    const el = scroller();
    Object.defineProperty(el, "scrollHeight", { configurable: true, value: 1000 });
    Object.defineProperty(el, "clientHeight", { configurable: true, value: 400 });
    el.scrollTop = top;
    fireEvent.scroll(el);
    await userEvent.click(screen.getByRole("button", { name: "Collapse cafe list" }));
    settle();
  };

  it("stopped at the bottom: the last cafe stays showing", async () => {
    await collapseAfterScrolling(600);
    expect(shown()).toEqual(["Cafe 4"]);
  });

  it("stopped halfway: the cafe about halfway down stays showing", async () => {
    await collapseAfterScrolling(300);
    expect(shown()).toEqual(["Cafe 2"]);
  });

  it("never scrolled: the newest cafe shows, as before", async () => {
    await collapseAfterScrolling(0);
    expect(shown()).toEqual(["Cafe 0"]);
  });

  it("the peek is measured on that cafe so the sheet always rests with it in view", async () => {
    await collapseAfterScrolling(600);
    expect(document.querySelectorAll("[data-peek-end]")).toHaveLength(1);
    expect(document.querySelector("[data-peek-end]")).toHaveTextContent("Cafe 4");
  });
});

describe("opening and closing a sheet takes one ordinary drag, not a hard double pull", () => {
  it("a slow drag of about a fifth of the way up opens the drawer", () => {
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    const f = finger(firstCard());
    f.down(600); f.move(500, 900); f.up(500); // 100px of 400, slowly
    expect(y()).toBe("0px");
    expect(screen.getByRole("button", { name: "Collapse cafe list" })).toBeInTheDocument();
  });
  it("a slow drag of about a fifth of the way down closes it", () => {
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    let f = finger(firstCard());
    f.down(600); f.move(300, 600); f.up(300);
    f = finger(firstCard());
    f.down(100); f.move(200, 900); f.up(200); // 100px down, slowly
    expect(y()).toBe(`${DRAWER_REST}px`);
    expect(screen.getByRole("button", { name: "Expand cafe list" })).toBeInTheDocument();
  });
  it("the details sheet opens with a slow 100px drag too", () => {
    render(<CafeDetails cafe={cafe} comments={[]} glimpse="Long text" />);
    const f = finger(document.querySelector("[data-sheet]")!);
    f.down(700); f.move(600, 900); f.up(600);
    expect(y()).toBe("0px");
  });
  it("a small slow pull (under the opening distance) still snaps back", () => {
    render(<CafeDetails cafe={cafe} comments={[]} glimpse="Long text" />);
    const f = finger(document.querySelector("[data-sheet]")!);
    f.down(700); f.move(660, 900); f.up(660);
    expect(y()).toBe(`${DETAILS_REST}px`);
  });
});

describe("pulling a collapsed sheet further down does nothing", () => {
  it("the reel buttons stay and the description stays clipped (no half-open look)", () => {
    render(<CafeDetails cafe={makeCafe({ id: "c2", name: "Reels", tiktokReelUrl: "https://www.tiktok.com/@x/video/1", descriptionHtml: "<p>Long text</p>" })} comments={[]} glimpse="Long text" />);
    const chips = () => document.querySelector('[data-reel-chips="phone"]') as HTMLElement;
    const f = finger(document.querySelector("[data-sheet]")!);
    f.down(700); f.move(760, 100);
    expect(chips()).not.toHaveClass("opacity-0");
    expect(document.querySelector("[data-peek-end]")).toBeInTheDocument();
    expect(y()).toBe(`${DETAILS_REST}px`);
    f.up(760);
    expect(chips()).not.toHaveClass("opacity-0");
  });
  it("a downward pull does not block the page (nothing to drag)", () => {
    render(<CafeDetails cafe={cafe} comments={[]} glimpse="Long text" />);
    const f = finger(document.querySelector("[data-sheet]")!);
    f.down(700);
    expect(fireEvent.touchMove(document.querySelector("[data-sheet]")!, { touches: [{ clientY: 780 }] })).toBe(true);
  });
  it("pulling up then back down in one gesture still follows the finger", () => {
    render(<LandingShell cafes={cafes} mapsApiKey="" />);
    const f = finger(firstCard());
    f.down(600); f.move(500); f.move(560);
    expect(y()).toBe(`${DRAWER_REST - 40}px`);
  });
});
