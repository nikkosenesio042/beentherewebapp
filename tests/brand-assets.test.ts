import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const brand = (f: string) => join(process.cwd(), "public", "brand", f);
const sha = (f: string) =>
  createHash("sha256").update(readFileSync(brand(f))).digest("hex");

// Hashes of the files exactly as the owners supplied them. Never edit the assets.
const SUPPLIED: Record<string, string> = {
  "favicon.svg": "25f1f7d19779525f0defda2abaa745e95e0af72e2797fbf9d1eaebfd0d548ce8",
  "logo-horizontal.svg": "22940c2d67ddd6cea25c91b0c06d1c50c61bcbe8e127d840f0305709dd5dfea4",
  "avatar.png": "a778aed7507e89dbb64745f167d720f280ce578321ce2fc9d77e8a650086f920",
  "share-preview.png": "73f988c637480533acb22f5c25fa575ede41f836d132093a1acaffaa0d88f93d",
};

describe("brand assets", () => {
  for (const [file, hash] of Object.entries(SUPPLIED)) {
    it(`${file} is byte-identical to the supplied file`, () => {
      expect(sha(file)).toBe(hash);
    });
  }
  it("favicon.svg uses the brand green #036147", () => {
    expect(readFileSync(brand("favicon.svg"), "utf8")).toContain("#036147");
  });
  it("logo-horizontal.svg is 89 x 20", () => {
    expect(readFileSync(brand("logo-horizontal.svg"), "utf8")).toContain('viewBox="0 0 89 20"');
  });
  it("share-preview.png is 1200 x 630", () => {
    const buf = readFileSync(brand("share-preview.png"));
    expect(buf.readUInt32BE(16)).toBe(1200);
    expect(buf.readUInt32BE(20)).toBe(630);
  });
});
