import { describe, expect, it, vi } from "vitest";
import { makeHeavyPhotosLighter, makeMissingSmallCopies, type SmallCopyDeps } from "@/lib/smallCopies";

function deps(over: Partial<SmallCopyDeps> & { have?: string[] } = {}): SmallCopyDeps & { uploaded: string[] } {
  const have = new Set(over.have ?? []);
  const uploaded: string[] = [];
  return {
    uploaded,
    exists: over.exists ?? (async (p) => have.has(p)),
    download: over.download ?? (async (p) => new Blob([p])),
    shrink: over.shrink ?? (async (b) => b),
    isHeavy: over.isHeavy ?? (async () => false),
    upload: over.upload ?? (async (p) => { uploaded.push(p); }),
  };
}

describe("makeMissingSmallCopies", () => {
  it("also redoes a small copy that is too heavy (made as a PNG), replacing it", async () => {
    const replaced: string[] = [];
    const d = deps({ exists: async () => true, isHeavy: async (p) => p === "a.thumb.webp", upload: async (p, _b, replace) => { if (replace) replaced.push(p); } });
    const r = await makeMissingSmallCopies(["a.webp", "b.webp"], d);
    expect(replaced).toEqual(["a.thumb.webp"]);
    expect(r).toEqual({ total: 2, created: 1, skipped: 1, failed: [] });
  });
  it("makes a small copy only for covers that have none, named .thumb.webp", async () => {
    const d = deps({ have: ["b.thumb.webp"] });
    const r = await makeMissingSmallCopies(["a.webp", "b.webp", "c/d.webp"], d);
    expect(d.uploaded).toEqual(["a.thumb.webp", "c/d.thumb.webp"]);
    expect(r).toEqual({ total: 3, created: 2, skipped: 1, failed: [] });
  });
  it("ignores repeated paths and paths that are already small copies", async () => {
    const d = deps();
    const r = await makeMissingSmallCopies(["a.webp", "a.webp", "x.thumb.webp"], d);
    expect(d.uploaded).toEqual(["a.thumb.webp"]);
    expect(r.total).toBe(1);
  });
  it("keeps going when one photo fails, and lists the failures", async () => {
    const d = deps({ download: async (p) => { if (p === "b.webp") throw new Error("nope"); return new Blob(["x"]); } });
    const r = await makeMissingSmallCopies(["a.webp", "b.webp", "c.webp"], d);
    expect(d.uploaded).toEqual(["a.thumb.webp", "c.thumb.webp"]);
    expect(r).toEqual({ total: 3, created: 2, skipped: 0, failed: ["b.webp"] });
  });
  it("reports progress after each photo, and can be run again safely", async () => {
    const seen: number[] = [];
    const d = deps();
    await makeMissingSmallCopies(["a.webp", "b.webp"], d, (done) => seen.push(done));
    expect(seen).toEqual([1, 2]);
    const again = deps({ have: ["a.thumb.webp", "b.thumb.webp"] });
    const r = await makeMissingSmallCopies(["a.webp", "b.webp"], again);
    expect(again.uploaded).toEqual([]);
    expect(r.created).toBe(0);
    expect(r.skipped).toBe(2);
  });
  it("stops quietly when asked to", async () => {
    const d = deps();
    const ctl = { stop: false };
    const r = await makeMissingSmallCopies(["a.webp", "b.webp", "c.webp"], d, (n) => { if (n === 1) ctl.stop = true; }, () => ctl.stop);
    expect(d.uploaded).toEqual(["a.thumb.webp"]);
    expect(r.created).toBe(1);
  });
  it("calls nothing when there is nothing to do", async () => {
    const upload = vi.fn();
    const r = await makeMissingSmallCopies([], deps({ upload }));
    expect(upload).not.toHaveBeenCalled();
    expect(r).toEqual({ total: 0, created: 0, skipped: 0, failed: [] });
  });
});

describe("makeHeavyPhotosLighter", () => {
  it("re-saves only photos that are too heavy, over the same name, and skips the rest", async () => {
    const saved: string[] = [];
    const r = await makeHeavyPhotosLighter(["a.webp", "b.webp", "c.thumb.webp"], {
      isHeavy: async (p) => p === "a.webp",
      download: async () => new Blob(["x"]),
      shrink: async (b) => b,
      replace: async (p) => { saved.push(p); },
    });
    expect(saved).toEqual(["a.webp"]);
    expect(r).toEqual({ total: 2, created: 1, skipped: 1, failed: [] });
  });
  it("lists failures and carries on", async () => {
    const r = await makeHeavyPhotosLighter(["a.webp", "b.webp"], {
      isHeavy: async () => true,
      download: async (p) => { if (p === "a.webp") throw new Error("x"); return new Blob(["x"]); },
      shrink: async (b) => b,
      replace: async () => {},
    });
    expect(r).toEqual({ total: 2, created: 1, skipped: 0, failed: ["a.webp"] });
  });
});
