import { readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/font/google", () => ({ Outfit: () => ({ variable: "x" }) }));
import { metadata } from "@/app/layout";


const same = (a: string, b: string) =>
  readFileSync(join(process.cwd(), a)).equals(readFileSync(join(process.cwd(), b)));

describe("icons and share preview", () => {
  it("app/icon.svg is the supplied favicon, untouched", () => {
    expect(same("app/icon.svg", "public/brand/favicon.svg")).toBe(true);
  });
  it("app/opengraph-image.png is the supplied share preview, untouched", () => {
    expect(same("app/opengraph-image.png", "public/brand/share-preview.png")).toBe(true);
  });
  it("app/apple-icon.png is a 180px square PNG", async () => {
    const m = await sharp(join(process.cwd(), "app/apple-icon.png")).metadata();
    expect([m.format, m.width, m.height]).toEqual(["png", 180, 180]);
  });
});

describe("layout metadata", () => {
  it("has metadataBase, openGraph and a large twitter card", () => {
    expect(metadata.metadataBase).toBeInstanceOf(URL);
    expect(metadata.openGraph).toMatchObject({ siteName: "been there by nik & zel", type: "website" });
    expect(metadata.twitter).toMatchObject({ card: "summary_large_image" });
  });
});
