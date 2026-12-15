// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hashIp, verifyTurnstile } from "@/lib/security";

beforeEach(() => vi.stubEnv("IP_HASH_SALT", "salt-one"));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("hashIp", () => {
  it("is a stable 64-character hex digest", () => {
    const h = hashIp("203.0.113.7");
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    expect(h).toBe(hashIp("203.0.113.7"));
  });
  it("differs per address and per salt", () => {
    const a = hashIp("203.0.113.7");
    expect(hashIp("203.0.113.8")).not.toBe(a);
    vi.stubEnv("IP_HASH_SALT", "salt-two");
    expect(hashIp("203.0.113.7")).not.toBe(a);
  });
  it("refuses to run without a salt (an unsalted hash of an IPv4 address is easy to reverse)", () => {
    vi.stubEnv("IP_HASH_SALT", "");
    expect(() => hashIp("203.0.113.7")).toThrow(/IP_HASH_SALT/);
  });
});

describe("verifyTurnstile", () => {
  const ok = (success: boolean) => new Response(JSON.stringify({ success }), { status: 200 });
  it("asks Cloudflare and accepts a passing challenge", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");
    const fetchMock = vi.fn().mockResolvedValue(ok(true));
    vi.stubGlobal("fetch", fetchMock);
    expect(await verifyTurnstile("tok", "203.0.113.7")).toBe(true);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
    const sent = new URLSearchParams(init.body as string);
    expect(Object.fromEntries(sent)).toEqual({ secret: "secret", response: "tok", remoteip: "203.0.113.7" });
  });
  it("rejects a failed challenge, an empty token, a bad reply and a network failure", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(ok(false)));
    expect(await verifyTurnstile("tok", "1.1.1.1")).toBe(false);
    expect(await verifyTurnstile("", "1.1.1.1")).toBe(false);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("nope", { status: 500 })));
    expect(await verifyTurnstile("tok", "1.1.1.1")).toBe(false);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    expect(await verifyTurnstile("tok", "1.1.1.1")).toBe(false);
  });
  it("without a secret key: open in development, closed in production", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("NODE_ENV", "development");
    expect(await verifyTurnstile("", "1.1.1.1")).toBe(true);
    vi.stubEnv("NODE_ENV", "production");
    expect(await verifyTurnstile("tok", "1.1.1.1")).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
