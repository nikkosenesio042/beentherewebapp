// STUB (Phase A): validates and acknowledges, stores nothing. Replaced by Task 3.
import { validateComment } from "@/lib/validation";

export async function POST(req: Request) {
  let data: { cafeId?: unknown; nickname?: unknown; body?: unknown };
  try {
    data = await req.json();
  } catch {
    return Response.json({ errors: { body: "Invalid request." } }, { status: 400 });
  }
  const result = validateComment({ nickname: String(data.nickname ?? ""), body: String(data.body ?? "") });
  if (!result.ok || typeof data.cafeId !== "string" || !data.cafeId) {
    return Response.json({ errors: result.ok ? { body: "Invalid request." } : result.errors }, { status: 400 });
  }
  return Response.json({ status: "pending" }, { status: 201 });
}
