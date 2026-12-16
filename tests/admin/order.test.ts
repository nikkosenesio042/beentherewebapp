import { beforeEach, describe, expect, it, vi } from "vitest";
import { revalidatePath, revalidateTag } from "next/cache";

const requireAdmin = vi.fn();
vi.mock("@/lib/admin", () => ({ requireAdmin: () => requireAdmin() }));

const cafes: { id: string; sort_order: number | null }[] = [];
let writes = 0;
vi.mock("@/lib/supabase/server", () => ({
  createServerClient: async () => ({
    from: () => ({
      update: (p: { sort_order: number }) => ({
        eq: (_c: string, id: string) => {
          writes++;
          const row = cafes.find((r) => r.id === id);
          if (row) row.sort_order = p.sort_order;
          return Promise.resolve({ error: null });
        },
      }),
    }),
  }),
}));

import { saveCafeOrder } from "@/app/admin/(protected)/cafes/order/actions";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const C = "33333333-3333-4333-8333-333333333333";

beforeEach(() => {
  writes = 0;
  cafes.length = 0;
  cafes.push({ id: A, sort_order: null }, { id: B, sort_order: null }, { id: C, sort_order: null });
  requireAdmin.mockReset().mockResolvedValue({ id: "a", email: "a@x.com" });
  vi.mocked(revalidateTag).mockClear();
  vi.mocked(revalidatePath).mockClear();
});

describe("saveCafeOrder", () => {
  it("does nothing when the caller is not an admin", async () => {
    requireAdmin.mockRejectedValue(new Error("REDIRECT"));
    await expect(saveCafeOrder([A, B])).rejects.toThrow();
    expect(writes).toBe(0);
  });
  it("stores positions 0..n in the order given and refreshes the site", async () => {
    await saveCafeOrder([C, A, B]);
    expect(Object.fromEntries(cafes.map((c) => [c.id, c.sort_order]))).toEqual({ [C]: 0, [A]: 1, [B]: 2 });
    expect(revalidateTag).toHaveBeenCalledWith("cafes", "max");
    expect(revalidatePath).toHaveBeenCalledWith("/");
  });
  it("rejects an empty list, duplicates and ids that are not ids", async () => {
    await expect(saveCafeOrder([])).rejects.toThrow();
    await expect(saveCafeOrder([A, A])).rejects.toThrow();
    await expect(saveCafeOrder([A, "not-an-id"])).rejects.toThrow();
    expect(writes).toBe(0);
  });
});
