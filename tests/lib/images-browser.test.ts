import { afterEach, describe, expect, it, vi } from "vitest";
import { resizeToWebp } from "@/lib/images-browser";

afterEach(() => vi.unstubAllGlobals());

describe("resizeToWebp", () => {
  it("scales the long edge down to 1440 and returns a webp blob", async () => {
    const drawImage = vi.fn();
    const toBlob = vi.fn((cb: (b: Blob | null) => void, type: string, quality?: number) => {
      void quality;
      cb(new Blob(["x"], { type }));
    });
    const canvas = { width: 0, height: 0, getContext: () => ({ drawImage }), toBlob };
    vi.stubGlobal("createImageBitmap", async () => ({ width: 3200, height: 1800, close: vi.fn() }));
    vi.spyOn(document, "createElement").mockReturnValue(canvas as unknown as HTMLElement);
    const r = await resizeToWebp(new File(["a"], "a.jpg", { type: "image/jpeg" }));
    expect(r.width).toBe(1440);
    expect(r.height).toBe(810);
    expect(canvas.width).toBe(1440);
    expect(r.blob.type).toBe("image/webp");
    expect((toBlob.mock.calls[0] as unknown[])[2]).toBe(0.75);
  });
  it("rejects when the browser cannot encode", async () => {
    const canvas = { width: 0, height: 0, getContext: () => ({ drawImage: vi.fn() }), toBlob: (cb: (b: Blob | null) => void) => cb(null) };
    vi.stubGlobal("createImageBitmap", async () => ({ width: 10, height: 10, close: vi.fn() }));
    vi.spyOn(document, "createElement").mockReturnValue(canvas as unknown as HTMLElement);
    await expect(resizeToWebp(new File(["a"], "a.png"))).rejects.toThrow();
  });
});
