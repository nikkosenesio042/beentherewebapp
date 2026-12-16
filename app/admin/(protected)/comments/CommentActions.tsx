"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { deleteComment, setCommentStatus } from "./actions";

export function CommentActions({ id, status }: { id: string; status: "pending" | "approved" | "rejected" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setFailed(false);
    try {
      await fn();
      router.refresh();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      {status !== "approved" ? <Button variant="primary" disabled={busy} onClick={() => run(() => setCommentStatus(id, "approved"))}>Approve</Button> : null}
      {status !== "rejected" ? <Button variant="secondary" disabled={busy} onClick={() => run(() => setCommentStatus(id, "rejected"))}>{status === "approved" ? "Un-approve" : "Reject"}</Button> : null}
      <Button variant="secondary" disabled={busy} onClick={() => { if (window.confirm("Delete this comment for good?")) void run(() => deleteComment(id)); }}>Delete</Button>
      {failed ? <span role="alert" className="text-body-small text-[#B3261E]">Could not update. Try again.</span> : null}
    </div>
  );
}
