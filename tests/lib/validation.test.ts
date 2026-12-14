import { describe, expect, it } from "vitest";
import { isRateLimited, validateComment, validateMessage } from "@/lib/validation";

describe("validateComment", () => {
  it("accepts a normal comment and trims it", () => {
    const r = validateComment({ nickname: "  Zel  ", body: " Great coffee " });
    expect(r).toEqual({ ok: true, value: { nickname: "Zel", body: "Great coffee" } });
  });
  it("rejects a whitespace-only nickname or body", () => {
    const r = validateComment({ nickname: "   ", body: "   " });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.nickname).toBeTruthy();
      expect(r.errors.body).toBeTruthy();
    }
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

describe("validateMessage", () => {
  it("accepts the three topics", () => {
    for (const topic of ["invite", "recommend", "feedback"]) {
      expect(validateMessage({ topic, body: "hello" }).ok).toBe(true);
    }
  });
  it("rejects an unknown topic and an empty body", () => {
    expect(validateMessage({ topic: "other", body: "hello" }).ok).toBe(false);
    expect(validateMessage({ topic: "feedback", body: "  " }).ok).toBe(false);
  });
  it("enforces body up to 1000 characters", () => {
    expect(validateMessage({ topic: "feedback", body: "a".repeat(1000) }).ok).toBe(true);
    expect(validateMessage({ topic: "feedback", body: "a".repeat(1001) }).ok).toBe(false);
  });
});

describe("isRateLimited", () => {
  it("blocks once the recent count reaches the max (default 3)", () => {
    expect(isRateLimited(2)).toBe(false);
    expect(isRateLimited(3)).toBe(true);
    expect(isRateLimited(1, 1)).toBe(true);
  });
});
