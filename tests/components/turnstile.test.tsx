import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NicknameModal } from "@/components/cafe/NicknameModal";

type Opts = { sitekey: string; callback: (t: string) => void; "expired-callback": () => void };
let opts: Opts | null;
const render_ = vi.fn((_el: HTMLElement, o: Opts) => ((opts = o), "w1"));
const remove = vi.fn();
const reset = vi.fn();

const setup = (onSubmit = vi.fn()) => {
  render(<NicknameModal open error={null} submitting={false} onCancel={() => {}} onSubmit={onSubmit} />);
  return onSubmit;
};

beforeEach(() => {
  opts = null;
  vi.clearAllMocks();
  (window as unknown as { turnstile: unknown }).turnstile = { render: render_, remove, reset };
});
afterEach(() => {
  vi.unstubAllEnvs();
  delete (window as unknown as { turnstile?: unknown }).turnstile;
});

describe("Turnstile in the nickname pop-up", () => {
  it("shows no widget and submits freely when no site key is configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "");
    const onSubmit = setup();
    await userEvent.type(screen.getByLabelText("Nickname"), "Zoë");
    await userEvent.click(screen.getByRole("button", { name: "Submit" }));
    expect(render_).not.toHaveBeenCalled();
    expect(onSubmit).toHaveBeenCalledWith("Zoë", "");
  });
  it("places the check below the Skip and Submit buttons, not between the nickname and the buttons", async () => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "site-key");
    setup();
    await waitFor(() => expect(render_).toHaveBeenCalled());
    const mount = render_.mock.calls[0][0] as HTMLElement;
    for (const name of ["Skip", "Submit"]) {
      const button = screen.getByRole("button", { name });
      expect(button.compareDocumentPosition(mount) & Node.DOCUMENT_POSITION_FOLLOWING, `${name} comes before the check`).toBeTruthy();
    }
    expect(screen.getByLabelText("Nickname").compareDocumentPosition(mount) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
  it("renders the widget with the site key and keeps Submit disabled until it passes", async () => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "site-key");
    const onSubmit = setup();
    await waitFor(() => expect(render_).toHaveBeenCalled());
    expect(opts?.sitekey).toBe("site-key");
    await userEvent.type(screen.getByLabelText("Nickname"), "Zoë");
    expect(screen.getByRole("button", { name: "Submit" })).toBeDisabled();
    opts!.callback("tok-123");
    await waitFor(() => expect(screen.getByRole("button", { name: "Submit" })).toBeEnabled());
    await userEvent.click(screen.getByRole("button", { name: "Submit" }));
    expect(onSubmit).toHaveBeenCalledWith("Zoë", "tok-123");
  });
  it("Skip also waits for the check, then posts with a blank nickname", async () => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "site-key");
    const onSubmit = setup();
    await waitFor(() => expect(opts).not.toBeNull());
    expect(screen.getByRole("button", { name: "Skip" })).toBeDisabled();
    opts!.callback("tok-9");
    await waitFor(() => expect(screen.getByRole("button", { name: "Skip" })).toBeEnabled());
    await userEvent.click(screen.getByRole("button", { name: "Skip" }));
    expect(onSubmit).toHaveBeenCalledWith("", "tok-9");
  });
  it("disables Submit again when the token expires", async () => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "site-key");
    setup();
    await waitFor(() => expect(opts).not.toBeNull());
    opts!.callback("tok");
    await waitFor(() => expect(screen.getByRole("button", { name: "Submit" })).toBeEnabled());
    opts!["expired-callback"]();
    await waitFor(() => expect(screen.getByRole("button", { name: "Submit" })).toBeDisabled());
  });
});

describe("single-use tokens", () => {
  it("asks for a fresh check after an attempt finishes", async () => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "site-key");
    const props = { open: true, error: null, onCancel: () => {}, onSubmit: () => {} };
    const { rerender } = render(<NicknameModal {...props} submitting={false} />);
    await waitFor(() => expect(opts).not.toBeNull());
    opts!.callback("tok");
    await waitFor(() => expect(screen.getByRole("button", { name: "Submit" })).toBeEnabled());
    rerender(<NicknameModal {...props} submitting />);
    rerender(<NicknameModal {...props} submitting={false} />);
    await waitFor(() => expect(render_).toHaveBeenCalledTimes(2));
    expect(screen.getByRole("button", { name: "Submit" })).toBeDisabled();
  });
});
