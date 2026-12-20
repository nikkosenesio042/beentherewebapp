import { render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeCafe } from "../helpers";
import type { CafeImage, Comment } from "@/lib/types";

const nav = vi.hoisted(() => ({ push: vi.fn(), back: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => nav }));

const hard = vi.hoisted(() => ({ go: vi.fn() }));
vi.mock("@/lib/hardNavigate", () => ({ hardNavigate: hard.go }));

import { PhotoCarousel } from "@/components/cafe/PhotoCarousel";
import { CommentList } from "@/components/cafe/CommentList";
import { CafeDetails } from "@/components/cafe/CafeDetails";

const img = (n: number): CafeImage => ({ id: `i${n}`, url: `/sample/x-${n}.svg`, position: n, width: 900, height: 1600, isCover: n === 0 });
const images = [img(0), img(1), img(2)];

describe("PhotoCarousel", () => {
  it("shows no indicator or controls for a single photo", () => {
    render(<PhotoCarousel images={[img(0)]} cafeName="Sanfo Coffee" />);
    expect(screen.getByAltText("Sanfo Coffee photo 1 of 1")).toBeInTheDocument();
    expect(screen.queryByText(/\d \/ \d/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
  it("gives every photo descriptive alt text and shows the position", () => {
    render(<PhotoCarousel images={images} cafeName="Sanfo Coffee" />);
    expect(screen.getByAltText("Sanfo Coffee photo 1 of 3")).toHaveAttribute("src", "/sample/x-0.svg");
    expect(screen.getByAltText("Sanfo Coffee photo 3 of 3")).toBeInTheDocument();
    expect(screen.getByText("1 / 3")).toBeInTheDocument();
  });
  it("moves with arrow keys and stops at both ends", async () => {
    render(<PhotoCarousel images={images} cafeName="Sanfo Coffee" />);
    const region = screen.getByRole("region", { name: /Sanfo Coffee photos/ });
    region.focus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(screen.getByText("1 / 3")).toBeInTheDocument();
    await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}");
    expect(screen.getByText("3 / 3")).toBeInTheDocument();
    await userEvent.keyboard("{ArrowLeft}");
    expect(screen.getByText("2 / 3")).toBeInTheDocument();
  });
  it("has next and previous buttons", async () => {
    render(<PhotoCarousel images={images} cafeName="Sanfo Coffee" />);
    await userEvent.click(screen.getByRole("button", { name: "Next photo" }));
    expect(screen.getByText("2 / 3")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Previous photo" }));
    expect(screen.getByText("1 / 3")).toBeInTheDocument();
  });
});

const comment = (over: Partial<Comment> = {}): Comment => ({ id: "c", cafeId: "x", nickname: "Anonymous1", body: "Nice", createdAt: "2026-01-01T00:00:00Z", ...over });

describe("field typography and nickname pop-up", () => {
  it("comment and nickname fields use Body regular, and the pop-up heading is green-500, centered, 4px above its text", async () => {
    render(<CafeDetails cafe={cafe} comments={[]} glimpse={glimpse} />);
    const comment = screen.getByRole("textbox", { name: "Add a comment" });
    expect(comment).toHaveClass("text-body");
    await userEvent.type(comment, "Hi");
    await userEvent.click(screen.getByRole("button", { name: "Send comment" }));
    const dialog = screen.getByRole("dialog", { name: "Before you post!" });
    expect(within(dialog).getByRole("textbox", { name: "Nickname" })).toHaveClass("text-body");
    const title = within(dialog).getByRole("heading", { name: "Before you post!" });
    expect(title).toHaveClass("text-green-500", "text-center", "mb-1");
    expect(within(dialog).getByText(NICK_PROMPT)).toHaveClass("text-center");
  });
});

describe("CommentList typography", () => {
  it("uses a 32px initials circle, H2 nickname, Body text and a 4px gap between them", () => {
    const { container } = render(<CommentList comments={[comment({ nickname: "Zoë", body: "Hello there" })]} />);
    expect(container.querySelector("li > span")).toHaveClass("size-8");
    expect(screen.getByText("Zoë")).toHaveClass("text-h2");
    expect(screen.getByText("Hello there")).toHaveClass("text-body");
    expect(screen.getByText("Zoë").parentElement).toHaveClass("flex", "flex-col", "gap-1");
  });
});

describe("CafeDetails typography", () => {
  it("uses Body for description and info rows, H2 for the byline, and a 32px brand icon", () => {
    const { container } = render(<CafeDetails cafe={cafe} comments={[]} glimpse={glimpse} />);
    expect(screen.getByText("Still in soft opening.").closest("div")).toHaveClass("text-body");
    expect(screen.getByText("been there by nik & zel")).toHaveClass("text-h2");
    const brand = [...container.querySelectorAll("img")].find((i) => i.getAttribute("src") === "/brand/avatar.png")!;
    expect(brand).toHaveClass("size-8");
    expect(brand).toHaveAttribute("width", "32");
    expect(screen.getByText("@sanfokafe").closest("p")).toHaveClass("text-body");
    expect(screen.getByText("Mon-Thurs: 1PM-10PM").closest("p")).toHaveClass("text-body");
  });
});

describe("CommentList", () => {
  it("renders comment text literally, never as HTML", () => {
    const { container } = render(<CommentList comments={[comment({ body: "<b>bold</b><script>alert(1)</script>" })]} />);
    expect(screen.getByText("<b>bold</b><script>alert(1)</script>")).toBeInTheDocument();
    expect(container.querySelector("b, script")).toBeNull();
  });
  it("shows initials for accented and emoji nicknames", () => {
    render(<CommentList comments={[comment({ id: "1", nickname: "Zoë" }), comment({ id: "2", nickname: "🙂 Kape" })]} />);
    expect(screen.getByText("ZO")).toBeInTheDocument();
    expect(screen.getByText("🙂K")).toBeInTheDocument();
  });
  it("invites the first comment when empty", () => {
    render(<CommentList comments={[]} />);
    expect(screen.getByText("Be the first to comment.")).toBeInTheDocument();
  });
});

const cafe = makeCafe({
  id: "cafe-1", name: "Sanfo Coffee", slug: "sanfo-coffee", address: "32 Mayon St, Mandaluyong",
  openingHours: "Mon-Thurs: 1PM-10PM", instagramHandle: "@sanfokafe", lat: 14.6, lng: 121.0,
  descriptionHtml: "<p>A new hangout spot to check out in Mandaluyong!</p><p>Still in soft opening.</p>", images,
});
const glimpse = "A new hangout spot to check out in Mandaluyong! Still in soft opening.";
const fetchMock = vi.fn();
const NICK_PROMPT = "Want to add a nickname? You can skip and post as Anonymous.";

beforeEach(() => {
  nav.push.mockClear(); nav.back.mockClear(); fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

async function typeAndSend(text: string) {
  await userEvent.type(screen.getByRole("textbox", { name: "Add a comment" }), text);
  await userEvent.click(screen.getByRole("button", { name: "Send comment" }));
}

describe("CafeDetails content", () => {
  it("shows the name pill, address, hours, handle, description, author and a directions link", () => {
    render(<CafeDetails cafe={cafe} comments={[comment()]} glimpse={glimpse} />);
    expect(screen.getAllByText("Sanfo Coffee").length).toBeGreaterThan(0);
    expect(screen.getAllByText("32 Mayon St, Mandaluyong").length).toBeGreaterThan(0);
    expect(screen.getByText("Mon-Thurs: 1PM-10PM")).toBeInTheDocument();
    expect(screen.getByText("@sanfokafe")).toBeInTheDocument();
    expect(screen.getByText("Still in soft opening.")).toBeInTheDocument();
    expect(screen.getByText("been there by nik & zel")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Get directions" })).toHaveAttribute("href", "https://www.google.com/maps/dir/?api=1&destination=14.6,121");
    expect(screen.getByText("Anonymous1")).toBeInTheDocument();
  });
  it("puts no name overlay on the photo (owners add the name in the image) and uses the supplied icons", () => {
    const { container } = render(<CafeDetails cafe={cafe} comments={[]} glimpse={glimpse} />);
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
    expect(screen.queryByAltText("been there")).toBeNull();
    const srcs = [...container.querySelectorAll("img")].map((i) => i.getAttribute("src"));
    expect(srcs).toEqual(expect.arrayContaining(["/icons/location.webp", "/icons/clock.webp", "/icons/social.webp"]));
  });
  it("links the privacy note to /privacy", () => {
    render(<CafeDetails cafe={cafe} comments={[]} glimpse={glimpse} />);
    expect(screen.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("href", "/privacy");
    expect(screen.getByText(/By commenting, I agree to been there's/)).toBeInTheDocument();
  });
  it("collapses the long content on phones and expands from the handle", async () => {
    render(<CafeDetails cafe={cafe} comments={[comment()]} glimpse={glimpse} />);
    expect(screen.getByText("Still in soft opening.").closest("[data-expandable]")).toHaveClass("max-md:hidden");
    await userEvent.click(screen.getByRole("button", { name: "Expand details" }));
    expect(screen.getByText("Still in soft opening.").closest("[data-expandable]")).not.toHaveClass("max-md:hidden");
    expect(screen.getByRole("button", { name: "Collapse details" })).toHaveAttribute("aria-expanded", "true");
  });
  it("always goes to the map from the back button, even when the browser has history (e.g. after Google Maps directions)", async () => {
    vi.spyOn(window.history, "length", "get").mockReturnValue(5);
    render(<CafeDetails cafe={cafe} comments={[]} glimpse={glimpse} />);
    await userEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(nav.push).toHaveBeenCalledWith("/");
    expect(nav.back).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });
});

describe("Back button fallback", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    hard.go.mockClear();
    window.history.pushState({}, "", "/cafe/sanfo-coffee");
  });
  afterEach(() => {
    vi.useRealTimers();
    window.history.pushState({}, "", "/");
  });
  it("forces a normal page load to the map if the in-page navigation did not happen (frozen page after the Google Maps app)", async () => {
    render(<CafeDetails cafe={cafe} comments={[]} glimpse={glimpse} />);
    await userEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(nav.push).toHaveBeenCalledWith("/");
    expect(hard.go).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(2000);
    expect(hard.go).toHaveBeenCalledWith("/");
  });
  it("does not reload the site when the visitor tapped Back and then opened a cafe again straight away (it replayed the splash)", async () => {
    nav.push.mockImplementationOnce(() => window.history.pushState({}, "", "/")); // Back worked: we are on the map
    const { unmount } = render(<CafeDetails cafe={cafe} comments={[]} glimpse={glimpse} />);
    await userEvent.click(screen.getByRole("button", { name: "Back" }));
    unmount(); // the cafe page went away
    window.history.pushState({}, "", "/cafe/sanfo-coffee"); // and a cafe card was tapped within a second or two
    await vi.advanceTimersByTimeAsync(2000);
    expect(hard.go).not.toHaveBeenCalled();
  });
  it("does not force a reload if the visitor has meanwhile gone to a different page", async () => {
    render(<CafeDetails cafe={cafe} comments={[]} glimpse={glimpse} />);
    await userEvent.click(screen.getByRole("button", { name: "Back" })); // the in-page navigation is slow...
    window.history.pushState({}, "", "/cafe/another-cafe"); // ...and meanwhile another page opens
    await vi.advanceTimersByTimeAsync(2000);
    expect(hard.go).not.toHaveBeenCalled();
  });
  it("does not force anything when the in-page navigation worked", async () => {
    nav.push.mockImplementationOnce(() => window.history.pushState({}, "", "/"));
    render(<CafeDetails cafe={cafe} comments={[]} glimpse={glimpse} />);
    await userEvent.click(screen.getByRole("button", { name: "Back" }));
    await vi.advanceTimersByTimeAsync(2000);
    expect(hard.go).not.toHaveBeenCalled();
  });
});

describe("CafeDetails comment flow", () => {
  it("opens the nickname pop-up after Send, with Skip, Submit and an X", async () => {
    render(<CafeDetails cafe={cafe} comments={[]} glimpse={glimpse} />);
    await typeAndSend("Great place!");
    const dialog = screen.getByRole("dialog", { name: "Before you post!" });
    expect(within(dialog).getByText(NICK_PROMPT)).toBeInTheDocument();
    expect(within(dialog).getByPlaceholderText("Anonymous")).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Skip" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Submit" })).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Cancel" })).not.toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Close" })).toBeInTheDocument();
  });
  it("the X closes the pop-up without posting and keeps the draft", async () => {
    render(<CafeDetails cafe={cafe} comments={[]} glimpse={glimpse} />);
    await typeAndSend("Great place!");
    await userEvent.click(within(screen.getByRole("dialog", { name: "Before you post!" })).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByRole("textbox", { name: "Add a comment" })).toHaveValue("Great place!");
  });
  it("Skip posts the comment as Anonymous, even if a nickname was typed", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ status: "pending" }), { status: 201 }));
    render(<CafeDetails cafe={cafe} comments={[]} glimpse={glimpse} />);
    await typeAndSend("Great place!");
    await userEvent.type(screen.getByPlaceholderText("Anonymous"), "Zoë");
    await userEvent.click(screen.getByRole("button", { name: "Skip" }));
    await waitFor(() => expect(screen.getByRole("dialog", { name: "Comment Received!" })).toBeInTheDocument());
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ nickname: "Anonymous", body: "Great place!" });
  });
  it("Submit with the nickname left blank also posts as Anonymous", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ status: "pending" }), { status: 201 }));
    render(<CafeDetails cafe={cafe} comments={[]} glimpse={glimpse} />);
    await typeAndSend("Great place!");
    await userEvent.click(screen.getByRole("button", { name: "Submit" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ nickname: "Anonymous" });
  });
  it("still asks for a valid nickname when one is typed but too short", async () => {
    render(<CafeDetails cafe={cafe} comments={[]} glimpse={glimpse} />);
    await typeAndSend("Great place!");
    await userEvent.type(screen.getByPlaceholderText("Anonymous"), "Z");
    await userEvent.click(screen.getByRole("button", { name: "Submit" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/nickname/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("the collapsed preview line uses the same Body text size as the open description, so nothing seems to resize", () => {
    render(<CafeDetails cafe={cafe} comments={[]} glimpse={glimpse} />);
    const preview = screen.getByText(glimpse);
    expect(preview).toHaveClass("text-body");
    expect(preview).not.toHaveClass("text-body-small");
    const open = screen.getByText("Still in soft opening.").closest("div.text-body");
    expect(open).not.toBeNull();
  });
  it("posts the comment, clears the field and shows the waiting-for-approval confirmation", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ status: "pending" }), { status: 201 }));
    render(<CafeDetails cafe={cafe} comments={[]} glimpse={glimpse} />);
    await typeAndSend("Great place!");
    await userEvent.type(screen.getByPlaceholderText("Anonymous"), "Zoë");
    await userEvent.click(screen.getByRole("button", { name: "Submit" }));
    await waitFor(() => expect(screen.getByRole("dialog", { name: "Comment Received!" })).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/comments");
    expect(JSON.parse(init.body)).toEqual({ cafeId: "cafe-1", nickname: "Zoë", body: "Great place!", turnstileToken: "" });
    expect(screen.getByText("Thanks! Your comment will be posted once reviewed.")).toHaveClass("text-center");
    const dialog = screen.getByRole("dialog", { name: "Comment Received!" });
    const icon = dialog.querySelector("img")!;
    expect(icon).toHaveAttribute("src", "/icons/success.png");
    expect(icon).toHaveAttribute("width", "80");
    expect(icon).toHaveClass("size-20");
    expect(within(dialog).getByRole("heading")).toHaveClass("text-green-500", "text-center");
    await userEvent.click(screen.getByRole("button", { name: "Got It" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Add a comment" })).toHaveValue("");
  });
  it("asks the visitor to wait when rate limited and keeps the pop-up open", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 429 }));
    render(<CafeDetails cafe={cafe} comments={[]} glimpse={glimpse} />);
    await typeAndSend("Again!");
    await userEvent.type(screen.getByPlaceholderText("Anonymous"), "Zoë");
    await userEvent.click(screen.getByRole("button", { name: "Submit" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/wait/i);
    expect(screen.getByRole("dialog", { name: "Before you post!" })).toBeInTheDocument();
  });
  it("shows a friendly error when the network fails", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));
    render(<CafeDetails cafe={cafe} comments={[]} glimpse={glimpse} />);
    await typeAndSend("Hello");
    await userEvent.type(screen.getByPlaceholderText("Anonymous"), "Zoë");
    await userEvent.click(screen.getByRole("button", { name: "Submit" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/try again/i);
  });
  it("does not double-submit on a fast second click", async () => {
    let resolve!: (r: Response) => void;
    fetchMock.mockReturnValue(new Promise<Response>((r) => (resolve = r)));
    render(<CafeDetails cafe={cafe} comments={[]} glimpse={glimpse} />);
    await typeAndSend("Once only");
    await userEvent.type(screen.getByPlaceholderText("Anonymous"), "Zoë");
    const submit = screen.getByRole("button", { name: "Submit" });
    await userEvent.click(submit);
    await userEvent.click(submit);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    resolve(new Response("{}", { status: 201 }));
  });
});

describe("CafeDetails good-to-know tags", () => {
  const MANY = ["wifi", "sockets", "work-friendly", "quiet", "open-24h", "open-late", "air-conditioned", "pet-friendly"];
  it("does not show the price on the cafe page", () => {
    render(<CafeDetails cafe={makeCafe({ priceMin: 300, priceMax: 500, tags: ["pet-friendly", "wifi"] })} comments={[]} glimpse="" />);
    expect(screen.queryByText(/per person/)).toBeNull();
    expect(screen.queryByText("₱300 – ₱500")).toBeNull();
  });
  it("shows a few tags in list order with no toggle", () => {
    render(<CafeDetails cafe={makeCafe({ tags: ["pet-friendly", "wifi"] })} comments={[]} glimpse="" />);
    expect(within(screen.getByRole("list", { name: "Good to know" })).getAllByRole("listitem").map((l) => l.textContent)).toEqual(["Free Wi-Fi", "Pet-friendly"]);
    expect(screen.queryByRole("button", { name: /Good to know/ })).toBeNull();
  });
  it("shows six tags first, and all of them once opened", async () => {
    render(<CafeDetails cafe={makeCafe({ tags: MANY })} comments={[]} glimpse="" />);
    const toggle = screen.getByRole("button", { name: /Good to know/ });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(within(screen.getByRole("list", { name: "Good to know" })).getAllByRole("listitem")).toHaveLength(6);
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(within(screen.getByRole("list", { name: "Good to know" })).getAllByRole("listitem")).toHaveLength(8);
    await userEvent.click(toggle);
    expect(within(screen.getByRole("list", { name: "Good to know" })).getAllByRole("listitem")).toHaveLength(6);
  });
  it("opens from anywhere on the grey frame, not only the heading", async () => {
    render(<CafeDetails cafe={makeCafe({ tags: MANY })} comments={[]} glimpse="" />);
    const toggle = screen.getByRole("button", { name: /Good to know/ });
    await userEvent.click(screen.getByText("Quiet")); // a tag inside the frame
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(screen.getByTestId("good-to-know")); // the frame itself
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });
  it("shows nothing when the cafe has no tags", () => {
    render(<CafeDetails cafe={makeCafe()} comments={[]} glimpse="" />);
    expect(screen.queryByRole("list", { name: "Good to know" })).toBeNull();
  });
});

describe("CafeDetails price and tags when filters are switched off", () => {
  it("hides them on the real site", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://x.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "k");
    render(<CafeDetails cafe={makeCafe({ priceMin: 300, priceMax: 500, tags: ["wifi"] })} comments={[]} glimpse="" />);
    expect(screen.queryByText(/per person/)).toBeNull();
    expect(screen.queryByRole("list", { name: "Good to know" })).toBeNull();
    vi.unstubAllEnvs();
  });
});
