import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeCafe } from "../helpers";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn() }) }));

import { CafeDetails } from "@/components/cafe/CafeDetails";
import { NicknameModal } from "@/components/cafe/NicknameModal";

type Opts = { sitekey: string; appearance?: string; callback: (t: string) => void; "expired-callback": () => void };
const widgets: Opts[] = [];
const render_ = vi.fn((_el: HTMLElement, o: Opts) => (widgets.push(o), `w${widgets.length}`));
const remove = vi.fn();
const fetchMock = vi.fn();
const cafe = makeCafe({ id: "cafe-1", name: "Sanfo Coffee", slug: "sanfo-coffee" });

beforeEach(() => {
  widgets.length = 0;
  vi.clearAllMocks();
  fetchMock.mockResolvedValue(new Response(JSON.stringify({ status: "pending" }), { status: 201 }));
  vi.stubGlobal("fetch", fetchMock);
  (window as unknown as { turnstile: unknown }).turnstile = { render: render_, remove };
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  delete (window as unknown as { turnstile?: unknown }).turnstile;
});

const last = () => widgets[widgets.length - 1];
async function typeAndSend() {
  await userEvent.type(screen.getByRole("textbox", { name: "Add a comment" }), "nice ambiance");
  await userEvent.click(screen.getByRole("button", { name: "Send comment" }));
}

describe("bot check runs before the nickname pop-up", () => {
  it("does nothing special when no site key is configured: the pop-up opens straight away", async () => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "");
    render(<CafeDetails cafe={cafe} comments={[]} glimpse="g" />);
    await typeAndSend();
    expect(render_).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog", { name: "Before you post!" })).toBeInTheDocument();
  });

  it("starts the check quietly as soon as the cafe opens (shown only if the visitor must interact)", async () => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "site-key");
    render(<CafeDetails cafe={cafe} comments={[]} glimpse="g" />);
    await waitFor(() => expect(render_).toHaveBeenCalledTimes(1));
    expect(last().sitekey).toBe("site-key");
    expect(last().appearance).toBe("interaction-only");
  });

  it("opens the pop-up only after the check passes, with no widget inside it", async () => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "site-key");
    render(<CafeDetails cafe={cafe} comments={[]} glimpse="g" />);
    await waitFor(() => expect(widgets).toHaveLength(1));
    await typeAndSend();
    expect(screen.queryByRole("dialog", { name: "Before you post!" })).not.toBeInTheDocument();
    expect(screen.getByText(/checking/i)).toBeInTheDocument();
    act(() => last().callback("tok-1"));
    const dialog = await screen.findByRole("dialog", { name: "Before you post!" });
    expect(dialog.querySelector("[data-turnstile]")).toBeNull();
    expect(render_).toHaveBeenCalledTimes(1);
  });

  it("opens the pop-up at once when the check has already passed, and posts with that token", async () => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "site-key");
    render(<CafeDetails cafe={cafe} comments={[]} glimpse="g" />);
    await waitFor(() => expect(widgets).toHaveLength(1));
    act(() => last().callback("tok-7"));
    await typeAndSend();
    expect(screen.getByRole("dialog", { name: "Before you post!" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Skip" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ turnstileToken: "tok-7" });
  });

  it("asks for a fresh check after a post (tokens work once)", async () => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "site-key");
    render(<CafeDetails cafe={cafe} comments={[]} glimpse="g" />);
    await waitFor(() => expect(widgets).toHaveLength(1));
    act(() => last().callback("tok-1"));
    await typeAndSend();
    await userEvent.click(screen.getByRole("button", { name: "Skip" }));
    await waitFor(() => expect(widgets).toHaveLength(2));
  });

  it("waits for a fresh check again when the token expires", async () => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "site-key");
    render(<CafeDetails cafe={cafe} comments={[]} glimpse="g" />);
    await waitFor(() => expect(widgets).toHaveLength(1));
    act(() => last().callback("tok-1"));
    act(() => last()["expired-callback"]());
    await typeAndSend();
    expect(screen.queryByRole("dialog", { name: "Before you post!" })).not.toBeInTheDocument();
  });
});

describe("NicknameModal", () => {
  it("never renders a Turnstile widget itself", () => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "site-key");
    render(<NicknameModal open error={null} submitting={false} onCancel={() => {}} onSubmit={() => {}} />);
    expect(render_).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Submit" })).toBeEnabled();
  });
});
