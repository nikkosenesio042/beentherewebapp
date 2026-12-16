import { describe, expect, it } from "vitest";
import { reelLink } from "@/lib/urls";

describe("reelLink (only real TikTok / Instagram links are ever shown)", () => {
  it("accepts TikTok links, including short and www forms", () => {
    expect(reelLink("https://www.tiktok.com/@been.there.nz/video/7300000000000000000", "tiktok")).toBe("https://www.tiktok.com/@been.there.nz/video/7300000000000000000");
    expect(reelLink("https://vm.tiktok.com/ZSabc123/", "tiktok")).toBe("https://vm.tiktok.com/ZSabc123/");
    expect(reelLink("https://tiktok.com/@been.there.nz", "tiktok")).toBe("https://tiktok.com/@been.there.nz");
  });
  it("accepts Instagram links, including the short domain", () => {
    expect(reelLink("https://www.instagram.com/reel/Cabc123/", "instagram")).toBe("https://www.instagram.com/reel/Cabc123/");
    expect(reelLink("https://instagr.am/reel/Cabc123/", "instagram")).toBe("https://instagr.am/reel/Cabc123/");
  });
  it("trims surrounding spaces", () => {
    expect(reelLink("  https://www.instagram.com/reel/Cabc123/ ", "instagram")).toBe("https://www.instagram.com/reel/Cabc123/");
  });
  it("returns null for nothing", () => {
    for (const v of [null, undefined, "", "   "]) expect(reelLink(v, "tiktok")).toBeNull();
  });
  it("rejects scripts, plain http and other schemes", () => {
    for (const v of ["javascript:alert(1)", "data:text/html,hi", "http://www.tiktok.com/@x", "ftp://tiktok.com/x", "//tiktok.com/x", "tiktok.com/@x"]) {
      expect(reelLink(v, "tiktok")).toBeNull();
    }
  });
  it("rejects look-alike addresses", () => {
    for (const v of ["https://tiktok.com.evil.com/@x", "https://evil.com/tiktok.com", "https://nottiktok.com/@x", "https://tiktok.com@evil.com/", "https://evil.com/?u=https://www.tiktok.com/@x"]) {
      expect(reelLink(v, "tiktok")).toBeNull();
    }
    expect(reelLink("https://instagram.com.evil.com/reel/x", "instagram")).toBeNull();
  });
  it("rejects a link for the wrong platform", () => {
    expect(reelLink("https://www.instagram.com/reel/Cabc123/", "tiktok")).toBeNull();
    expect(reelLink("https://www.tiktok.com/@x", "instagram")).toBeNull();
  });
});
