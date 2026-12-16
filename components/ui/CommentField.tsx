import { IconSend } from "@tabler/icons-react";

type Props = { value: string; onChange: (value: string) => void; onSend: () => void };

export function CommentField({ value, onChange, onSend }: Props) {
  const active = value.trim().length > 0;
  return (
    <form
      className="flex h-12 items-center gap-2 rounded-full bg-neutral-50 pl-4 pr-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (active) onSend();
      }}
    >
      <input
        type="text"
        aria-label="Add a comment"
        placeholder="Add a comment......."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`min-w-0 flex-1 bg-transparent text-body outline-none placeholder:text-neutral-500 ${active ? "text-neutral-800" : "text-neutral-500"}`}
      />
      <button
        type="submit"
        aria-label="Send comment"
        disabled={!active}
        className={`relative inline-flex size-8 shrink-0 items-center justify-center rounded-full text-white after:absolute after:-inset-2 after:content-[''] ${active ? "bg-orange-500" : "bg-neutral-300"}`}
      >
        <IconSend size={16} aria-hidden="true" />
      </button>
    </form>
  );
}
