import { TagIcon } from "./TagIcon";

/** A filter tag: green when picked, white with an orange icon when not (same 32px height everywhere). */
export function TagChip({ label, icon, selected, onClick }: { label: string; icon: string; selected: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-body-small ${
        selected ? "border-brand-green bg-brand-green text-white" : "border-neutral-500 bg-white text-neutral-800"
      }`}
    >
      <TagIcon name={icon} size={16} className={selected ? "text-white" : "text-orange-500"} />
      {label}
    </button>
  );
}
