// @vitest-environment node
import { describe, expect, it } from "vitest";
import { POST as postComment } from "@/app/api/comments/route";

const req = (body: unknown) =>
  new Request("http://localhost/api", { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" } });

describe("stub POST /api/comments", () => {
  it("returns 201 pending for valid input", async () => {
    const res = await postComment(req({ cafeId: "c1", nickname: "Zoë", body: "Nice!" }));
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ status: "pending" });
  });
  it("returns 400 with errors for a whitespace nickname", async () => {
    const res = await postComment(req({ cafeId: "c1", nickname: "   ", body: "Nice!" }));
    expect(res.status).toBe(400);
    expect((await res.json()).errors.nickname).toBeTruthy();
  });
  it("returns 400 for malformed JSON", async () => {
    const res = await postComment(new Request("http://localhost/api", { method: "POST", body: "{not json" }));
    expect(res.status).toBe(400);
  });
});
