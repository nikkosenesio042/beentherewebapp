import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { tokens } from "@/lib/tokens";

describe("design tokens", () => {
  it("uses #FF6000 for orange 500 (never #FF6D24)", () => {
    expect(tokens.orange[500]).toBe("#FF6000");
  });
  it("keeps green 500 from the scale and brand green as a separate token", () => {
    expect(tokens.green[500]).toBe("#006445");
    expect(tokens.brandGreen).toBe("#036147");
  });
  it("has neutral 800 as #303030 and white", () => {
    expect(tokens.neutral[800]).toBe("#303030");
    expect(tokens.white).toBe("#FFFFFF");
  });
  it("has exactly 11 steps in every scale", () => {
    for (const scale of [tokens.orange, tokens.green, tokens.neutral]) {
      expect(Object.keys(scale)).toHaveLength(11);
    }
  });
  it("matches the full supplied orange and green scales", () => {
    expect(Object.values(tokens.orange)).toEqual([
      "#FFEEEE", "#FFE4E0", "#FFC5BA", "#FFA794", "#FF8767", "#FF6000",
      "#DF4600", "#A73300", "#722000", "#451000", "#2C0700",
    ]);
    expect(Object.values(tokens.green)).toEqual([
      "#8FFFDA", "#00FBB6", "#00D297", "#00AD7C", "#00885F", "#006445",
      "#005139", "#003E2A", "#002B1C", "#001B0F", "#001208",
    ]);
  });
});

describe("typography wiring", () => {
  const css = readFileSync("app/globals.css", "utf8");
  const layout = readFileSync("app/layout.tsx", "utf8");
  it("loads Outfit 400 and 600 and exposes it as --font-outfit", () => {
    expect(layout).toMatch(/Outfit\(/);
    expect(layout).toMatch(/variable:\s*"--font-outfit"/);
    expect(layout).toMatch(/weight:\s*\["400",\s*"600"\]/);
  });
  it("makes Outfit the site font (--font-sans) and applies it to the body", () => {
    expect(css).toMatch(/--font-sans:\s*var\(--font-outfit\)/);
    expect(css).toMatch(/font-family:\s*var\(--font-sans\)/);
  });
});
