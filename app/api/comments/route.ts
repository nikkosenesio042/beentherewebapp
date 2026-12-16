import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { hashIp, verifyTurnstile } from "@/lib/security";
import { isRateLimited, validateComment } from "@/lib/validation";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const WINDOW_MS = 10 * 60 * 1000;

function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return fwd || req.headers.get("x-real-ip")?.trim() || "unknown";
}

/** Turns a Supabase error into a log-safe Error: code, message, details and hint only (no keys, no visitor text). */
function describe(err: { message?: string; code?: string; details?: string; hint?: string }, step = "query"): Error {
  const parts = [`step=${step}`, `code=${err.code ?? "none"}`, `message=${err.message || "(empty)"}`];
  if (err.details) parts.push(`details=${err.details}`);
  if (err.hint) parts.push(`hint=${err.hint}`);
  return new Error(parts.join(" | "));
}

export async function POST(req: Request) {
  let data: { cafeId?: unknown; nickname?: unknown; body?: unknown; turnstileToken?: unknown };
  try {
    data = await req.json();
  } catch {
    return Response.json({ errors: { body: "Invalid request." } }, { status: 400 });
  }
  if (typeof data !== "object" || data === null || typeof data.nickname !== "string" || typeof data.body !== "string" || typeof data.cafeId !== "string" || !data.cafeId) {
    return Response.json({ errors: { body: "Invalid request." } }, { status: 400 });
  }
  const result = validateComment({ nickname: data.nickname, body: data.body });
  if (!result.ok) return Response.json({ errors: result.errors }, { status: 400 });

  // Sample mode (no database configured): acknowledge, store nothing. Never on the production site, which would
  // tell a real visitor their comment was received when it was thrown away.
  if (!isSupabaseConfigured()) {
    if (process.env.VERCEL_ENV === "production") return Response.json({ error: "Comments are unavailable right now." }, { status: 503 });
    return Response.json({ status: "pending" }, { status: 201 });
  }

  if (!UUID.test(data.cafeId)) return Response.json({ errors: { body: "Invalid request." } }, { status: 400 });

  const ip = clientIp(req);
  const token = typeof data.turnstileToken === "string" ? data.turnstileToken : "";
  if (!(await verifyTurnstile(token, ip))) {
    return Response.json({ errors: { body: "Could not verify you are human. Please try again." } }, { status: 403 });
  }

  try {
    const db = createAdminClient();
    const ipHash = hashIp(ip);
    const since = new Date(Date.now() - WINDOW_MS).toISOString();
    const { count, error: countError } = await db.from("comments").select("id", { count: "exact" }).eq("ip_hash", ipHash).gte("created_at", since).limit(3);
    if (countError) throw describe(countError, "count recent comments");
    if (isRateLimited(count ?? 0)) {
      return Response.json({ errors: { body: "You're commenting too fast. Please try again in a few minutes." } }, { status: 429 });
    }
    const { data: cafe, error: cafeError } = await db.from("cafes").select("id").eq("id", data.cafeId).eq("status", "published").maybeSingle();
    if (cafeError) throw describe(cafeError, "find cafe");
    if (!cafe) return Response.json({ errors: { body: "Cafe not found." } }, { status: 404 });
    const { error } = await db.from("comments").insert({ cafe_id: cafe.id, nickname: result.value.nickname, body: result.value.body, status: "pending", ip_hash: ipHash });
    if (error) throw describe(error, "insert comment");
    return Response.json({ status: "pending" }, { status: 201 });
  } catch (e) {
    // Shown in Vercel's runtime logs so the owners can see why (never includes keys or visitor text).
    console.error("comments: could not save a comment:", e instanceof Error && e.message ? e.message : "no message");
    return Response.json({ errors: { body: "Something went wrong. Please try again." } }, { status: 500 });
  }
}
