import { beforeEach, describe, expect, it, vi } from "vitest";
import { revalidatePath, revalidateTag } from "next/cache";

const requireAdmin = vi.fn();
vi.mock("@/lib/admin", () => ({ requireAdmin: () => requireAdmin() }));

type Row = Record<string, unknown>;
const db = { comments: [] as Row[], cafes: [] as Row[], writes: 0 };
function table(name: "comments" | "cafes") {
  let filter: [string, unknown] | null = null;
  let op: "select" | "update" | "delete" = "select";
  let payload: Row = {};
  const run = () => {
    const match = (r: Row) => !filter || r[filter[0]] === filter[1];
    if (op === "update") { db.writes++; db[name].filter(match).forEach((r) => Object.assign(r, payload)); return { data: null, error: null }; }
    if (op === "delete") { db.writes++; db[name] = db[name].filter((r) => !match(r)); return { data: null, error: null }; }
    return { data: db[name].filter(match), error: null };
  };
  const q: Record<string, unknown> = {
    select: () => q, update: (p: Row) => { op = "update"; payload = p; return q; }, delete: () => { op = "delete"; return q; },
    eq: (c: string, v: unknown) => { filter = [c, v]; return q; },
    then: (res: (v: unknown) => unknown) => Promise.resolve(run()).then(res),
  };
  return q;
}
vi.mock("@/lib/supabase/server", () => ({ createServerClient: async () => ({ from: (n: "comments" | "cafes") => table(n) }) }));

import { deleteComment, setCommentStatus } from "@/app/admin/(protected)/comments/actions";

beforeEach(() => {
  db.writes = 0;
  db.cafes = [{ id: "c1", slug: "foam" }];
  db.comments = [{ id: "m1", cafe_id: "c1", status: "pending" }];
  requireAdmin.mockReset().mockResolvedValue({ id: "a", email: "a@x.com" });
  vi.mocked(revalidateTag).mockClear();
  vi.mocked(revalidatePath).mockClear();
});

describe("comment moderation", () => {
  it("does nothing when the caller is not an admin", async () => {
    requireAdmin.mockRejectedValue(new Error("REDIRECT"));
    await expect(setCommentStatus("m1", "approved")).rejects.toThrow();
    await expect(deleteComment("m1")).rejects.toThrow();
    expect(db.writes).toBe(0);
    expect(db.comments[0].status).toBe("pending");
  });
  it("approves, then un-approves, and refreshes the cafe page and comment lists", async () => {
    await setCommentStatus("m1", "approved");
    expect(db.comments[0].status).toBe("approved");
    expect(revalidateTag).toHaveBeenCalledWith("comments-c1", "max");
    expect(revalidatePath).toHaveBeenCalledWith("/cafe/foam");
    await setCommentStatus("m1", "rejected");
    expect(db.comments[0].status).toBe("rejected");
  });
  it("rejects a status that is not approved or rejected", async () => {
    // @ts-expect-error invalid on purpose
    await expect(setCommentStatus("m1", "pending")).rejects.toThrow();
    expect(db.writes).toBe(0);
  });
  it("deletes a comment", async () => {
    await deleteComment("m1");
    expect(db.comments).toHaveLength(0);
    expect(revalidateTag).toHaveBeenCalledWith("comments-c1", "max");
  });
});
