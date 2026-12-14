// STUB (Phase A): validates and acknowledges, stores nothing. Replaced by Task 3.
import { validateMessage } from "@/lib/validation";

export async function POST(req: Request) {
  let data: { topic?: unknown; body?: unknown };
  try {
    data = await req.json();
  } catch {
    return Response.json({ errors: { body: "Invalid request." } }, { status: 400 });
  }
  const result = validateMessage({ topic: String(data.topic ?? ""), body: String(data.body ?? "") });
  if (!result.ok) return Response.json({ errors: result.errors }, { status: 400 });
  return Response.json({ status: "pending" }, { status: 201 });
}
