import { describe, expect, it } from "vitest";
import { reorder, targetSize, thumbPath, THUMB_MAX_EDGE } from "@/lib/images";

describe("targetSize", () => {
  it("never upscales", () => {
    expect(targetSize(800, 1200)).toEqual({ width: 800, height: 1200 });
    expect(targetSize(1000, 500)).toEqual({ width: 1000, height: 500 });
  });
  it("scales the long edge down to 1440 keeping ratio", () => {
    expect(targetSize(3000, 4000)).toEqual({ width: 1080, height: 1440 });
    expect(targetSize(4000, 3000)).toEqual({ width: 1440, height: 1080 });
  });
  it("accepts a custom max edge", () => {
    expect(targetSize(2000, 1000, 1000)).toEqual({ width: 1000, height: 500 });
  });
});

describe("reorder", () => {
  it("moves an item and does not mutate the input", () => {
    const input = [1, 2, 3];
    expect(reorder(input, 0, 2)).toEqual([2, 3, 1]);
    expect(input).toEqual([1, 2, 3]);
  });
  it("returns an unchanged copy for out-of-range indexes", () => {
    expect(reorder([1, 2, 3], 5, 0)).toEqual([1, 2, 3]);
    expect(reorder([1, 2, 3], 0, -1)).toEqual([1, 2, 3]);
  });
});

describe("thumbPath", () => {
  it("puts .thumb before the extension, also inside folders", () => {
    expect(thumbPath("abc.webp")).toBe("abc.thumb.webp");
    expect(thumbPath("sanfo/a.webp")).toBe("sanfo/a.thumb.webp");
  });
  it("small copies have a short long edge", () => {
    expect(THUMB_MAX_EDGE).toBeLessThanOrEqual(480);
    expect(targetSize(810, 1440, THUMB_MAX_EDGE).height).toBe(THUMB_MAX_EDGE);
  });
});
