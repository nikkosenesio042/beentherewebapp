import { describe, expect, it } from "vitest";
import { sanitizeDescription } from "@/lib/sanitize";

describe("sanitizeDescription", () => {
  it("removes scripts, event handlers and javascript: links", () => {
    const out = sanitizeDescription('<p onclick="x()">a</p><script>1</script><a href="javascript:alert(1)">b</a>');
    expect(out).not.toContain("onclick");
    expect(out).not.toContain("script");
    expect(out).not.toContain("javascript:");
    expect(out).toContain("<p>a</p>");
  });
  it("removes images and data: links", () => {
    const out = sanitizeDescription('<img src=x onerror=alert(1)><a href="data:text/html,x">c</a>');
    expect(out).not.toContain("<img");
    expect(out).not.toContain("data:");
  });
  it("keeps basic formatting", () => {
    const html = "<p><strong>b</strong> <em>i</em></p><ul><li>one</li></ul><ol><li>two</li></ol>";
    expect(sanitizeDescription(html)).toBe(html);
  });
  it("forces safe attributes on allowed links", () => {
    const out = sanitizeDescription('<a href="https://instagram.com/p/abc">reel</a>');
    expect(out).toContain('href="https://instagram.com/p/abc"');
    expect(out).toContain('rel="noopener noreferrer"');
    expect(out).toContain('target="_blank"');
  });
  it("allows mailto links", () => {
    expect(sanitizeDescription('<a href="mailto:a@b.co">m</a>')).toContain('href="mailto:a@b.co"');
  });
});

import { htmlToText } from "@/lib/sanitize";

describe("htmlToText", () => {
  it("returns plain text with tags removed and paragraphs separated by a space", () => {
    expect(htmlToText("<p>A <strong>new</strong> spot ☕</p><p>Second line</p>")).toBe("A new spot ☕ Second line");
  });
  it("drops scripts entirely and decodes nothing dangerous into markup", () => {
    expect(htmlToText("<p>Hi</p><script>alert(1)</script>")).toBe("Hi");
  });
  it("returns an empty string for empty html", () => {
    expect(htmlToText("")).toBe("");
  });
});
