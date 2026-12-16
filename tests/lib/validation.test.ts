import { describe, expect, it } from "vitest";
import { isRateLimited, validateComment } from "@/lib/validation";

describe("validateComment", () => {
  it("accepts a normal comment and trims it", () => {
    const r = validateComment({ nickname: "  Zel  ", body: " Great coffee " });
    expect(r).toEqual({ ok: true, value: { nickname: "Zel", body: "Great coffee" } });
  });
  it("rejects a whitespace-only body", () => {
    const r = validateComment({ nickname: "Zel", body: "   " });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.body).toBeTruthy();
  });
  it("posts a blank or whitespace-only nickname as Anonymous (the nickname is optional)", () => {
    for (const nickname of ["", "   ", "\n\t"]) {
      expect(validateComment({ nickname, body: "Nice" })).toEqual({ ok: true, value: { nickname: "Anonymous", body: "Nice" } });
    }
  });
  it("still rejects a typed nickname that is too short", () => {
    const r = validateComment({ nickname: " A ", body: "Nice" });
    expect(r.ok).toBe(false);
  });
  it("counts accented letters and emoji as single characters", () => {
    expect(validateComment({ nickname: "Zoë", body: "🙂" }).ok).toBe(true);
    expect(validateComment({ nickname: "Ñ".repeat(20), body: "ok" }).ok).toBe(true);
  });
  it("enforces nickname 2-20 characters", () => {
    expect(validateComment({ nickname: "A", body: "ok" }).ok).toBe(false);
    expect(validateComment({ nickname: "A".repeat(21), body: "ok" }).ok).toBe(false);
  });
  it("enforces body 1-500 characters", () => {
    expect(validateComment({ nickname: "Zel", body: "a".repeat(500) }).ok).toBe(true);
    expect(validateComment({ nickname: "Zel", body: "a".repeat(501) }).ok).toBe(false);
  });
  it("keeps HTML as literal text (no stripping)", () => {
    const r = validateComment({ nickname: "Zel", body: "<b>hi</b>" });
    expect(r.ok && r.value.body).toBe("<b>hi</b>");
  });
});

describe("isRateLimited", () => {
  it("blocks once the recent count reaches the max (default 3)", () => {
    expect(isRateLimited(2)).toBe(false);
    expect(isRateLimited(3)).toBe(true);
    expect(isRateLimited(1, 1)).toBe(true);
  });
});
