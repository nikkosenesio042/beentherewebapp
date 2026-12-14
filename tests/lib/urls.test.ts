import { describe, expect, it } from "vitest";
import { directionsUrl, instagramUrl } from "@/lib/urls";

describe("directionsUrl", () => {
  it("builds a Google Maps directions link to the coordinates", () => {
    expect(directionsUrl(14.6, 121.0)).toBe("https://www.google.com/maps/dir/?api=1&destination=14.6,121");
  });
});

describe("instagramUrl", () => {
  it("strips a leading @ and builds the profile link", () => {
    expect(instagramUrl("@sanfokafe")).toBe("https://www.instagram.com/sanfokafe/");
    expect(instagramUrl("sanfokafe")).toBe("https://www.instagram.com/sanfokafe/");
  });
  it("trims whitespace", () => {
    expect(instagramUrl("  @foam.coffee ")).toBe("https://www.instagram.com/foam.coffee/");
  });
});
