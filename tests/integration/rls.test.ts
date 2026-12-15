// Row-level security against a REAL Supabase project (use a throwaway/dev project, never production data).
// Skips itself unless NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY are set.
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ready = Boolean(url && anonKey && serviceKey);

const TAG = `rlstest-${Date.now()}`;
const noSession = { auth: { persistSession: false, autoRefreshToken: false } };

describe.skipIf(!ready)("row-level security (real Supabase)", () => {
  const anon = createClient(url ?? "http://localhost", anonKey ?? "x", noSession);
  const admin = createClient(url ?? "http://localhost", serviceKey ?? "x", noSession);
  let liveId = "";
  let draftId = "";

  beforeAll(async () => {
    const cafe = (slug: string, status: "published" | "draft") => ({
      slug: `${TAG}-${slug}`, name: slug, address: "1 Test St", city: "Makati", lat: 14.55, lng: 121.02, status,
    });
    const { data, error } = await admin.from("cafes").insert([cafe("live", "published"), cafe("draft", "draft")]).select("id, slug");
    if (error) throw error;
    liveId = data!.find((c) => c.slug.endsWith("-live"))!.id;
    draftId = data!.find((c) => c.slug.endsWith("-draft"))!.id;
    await admin.from("cafe_images").insert([
      { cafe_id: liveId, path: `${TAG}/live.webp`, position: 0, is_cover: true },
      { cafe_id: draftId, path: `${TAG}/draft.webp`, position: 0, is_cover: true },
    ]);
    // The server inserts every comment as pending (a trigger forces it); approve/reject afterwards as an admin would.
    const { data: cs, error: ce } = await admin.from("comments").insert([
      { cafe_id: liveId, nickname: "Zoë", body: "approved one" },
      { cafe_id: liveId, nickname: "Pending", body: "pending one" },
      { cafe_id: liveId, nickname: "Rejected", body: "rejected one" },
    ]).select("id, nickname");
    if (ce) throw ce;
    await admin.from("comments").update({ status: "approved" }).eq("id", cs!.find((c) => c.nickname === "Zoë")!.id);
    await admin.from("comments").update({ status: "rejected" }).eq("id", cs!.find((c) => c.nickname === "Rejected")!.id);
  });

  afterAll(async () => {
    await admin.from("cafes").delete().like("slug", `${TAG}-%`); // images and comments cascade
  });

  it("anon sees only the published cafe and its image", async () => {
    const cafes = await anon.from("cafes").select("slug").like("slug", `${TAG}-%`);
    expect(cafes.data?.map((c) => c.slug)).toEqual([`${TAG}-live`]);
    const images = await anon.from("cafe_images").select("path").like("path", `${TAG}/%`);
    expect(images.data?.map((i) => i.path)).toEqual([`${TAG}/live.webp`]);
  });

  it("anon sees only approved comments", async () => {
    const { data } = await anon.from("comments").select("nickname").in("cafe_id", [liveId, draftId]);
    expect(data?.map((c) => c.nickname)).toEqual(["Zoë"]);
  });

  it("anon cannot write anything, or read the admin list", async () => {
    expect((await anon.from("comments").insert({ cafe_id: liveId, nickname: "Direct", body: "bypass" })).error).not.toBeNull();
    expect((await anon.from("cafes").insert({ slug: `${TAG}-x`, name: "x", address: "x", city: "x", lat: 0, lng: 0 })).error).not.toBeNull();
    expect((await anon.from("admins").select("email")).error).not.toBeNull();
    const upd = await anon.from("comments").update({ status: "approved" }).eq("cafe_id", liveId).select();
    expect(upd.data ?? []).toEqual([]);
  });

  it("a new comment is always stored as pending, even when approved is requested", async () => {
    const { data, error } = await admin.from("comments").insert({ cafe_id: liveId, nickname: "Maya", body: "sneaky", status: "approved" }).select("status").single();
    expect(error).toBeNull();
    expect(data?.status).toBe("pending");
  });
});
