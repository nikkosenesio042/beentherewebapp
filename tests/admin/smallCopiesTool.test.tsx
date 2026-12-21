import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const upload = vi.fn<(...args: unknown[]) => Promise<{ error: null }>>(async () => ({ error: null }));
vi.mock("@/lib/supabase/browser", () => ({ createBrowserClient: () => ({ storage: { from: () => ({ upload }) } }) }));
vi.mock("@/lib/images-browser", () => ({ resizeToWebp: async () => ({ blob: new Blob(["small"]), width: 300, height: 400 }) }));
import { SmallCopiesTool } from "@/components/admin/SmallCopiesTool";

beforeEach(() => {
  upload.mockClear();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://x.supabase.co");
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: { method?: string }) => {
    if (init?.method === "HEAD") return { ok: url.includes("b.thumb") || !url.includes("thumb"), headers: { get: () => (url.includes("c.webp") ? "3000000" : "50000") } } as unknown as Response;
    return { ok: true, blob: async () => new Blob(["full"]) } as Response;
  }));
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("SmallCopiesTool", () => {
  it("makes only the missing small copies and says what it did", async () => {
    render(<SmallCopiesTool covers={["a.webp", "b.webp"]} photos={["a.webp", "b.webp"]} />);
    await userEvent.click(screen.getByRole("button", { name: "Create small copies" }));
    await waitFor(() => expect(screen.getByText(/Done\. Photos made lighter: 0\. Small copies created: 1, already fine: 1/)).toBeInTheDocument());
    expect(upload).toHaveBeenCalledTimes(1);
    expect(upload.mock.calls[0][0]).toBe("a.thumb.webp");
    expect(upload.mock.calls[0][2]).toMatchObject({ contentType: "image/webp", upsert: false });
  });
  it("re-saves a photo that is far too heavy under the same name, and says so", async () => {
    render(<SmallCopiesTool covers={["b.webp"]} photos={["b.webp", "c.webp"]} />);
    await userEvent.click(screen.getByRole("button", { name: "Create small copies" }));
    await waitFor(() => expect(screen.getByText(/Photos made lighter: 1/)).toBeInTheDocument());
    const [path, , opts] = upload.mock.calls[0] as [string, Blob, { upsert: boolean }];
    expect(path).toBe("c.webp");
    expect(opts.upsert).toBe(true);
  });
  it("is disabled when there are no covers", () => {
    render(<SmallCopiesTool covers={[]} photos={[]} />);
    expect(screen.getByRole("button", { name: "Create small copies" })).toBeDisabled();
  });
});
