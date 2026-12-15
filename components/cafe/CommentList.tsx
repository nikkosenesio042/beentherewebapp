import type { Comment } from "@/lib/types";

const initials = (nickname: string) => Array.from(nickname).filter((c) => c.trim() !== "").slice(0, 2).join("").toUpperCase();

export function CommentList({ comments }: { comments: Comment[] }) {
  if (comments.length === 0) {
    return <p className="py-4 text-center text-body-small text-neutral-500">Be the first to comment.</p>;
  }
  return (
    <ul className="divide-y divide-neutral-100">
      {comments.map((c) => (
        <li key={c.id} className="flex gap-2 py-3">
          <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-neutral-200 text-h3 text-neutral-700">
            {initials(c.nickname)}
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-h2 text-neutral-900">{c.nickname}</p>
            <p className="whitespace-pre-wrap break-words text-body text-neutral-800">{c.body}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
