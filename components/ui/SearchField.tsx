import { IconSearch } from "@tabler/icons-react";

export function SearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="flex h-12 items-center gap-2 rounded-full bg-neutral-50 px-4">
      <IconSearch size={16} className="shrink-0 text-orange-500" aria-hidden="true" />
      <input
        type="search"
        role="searchbox"
        aria-label="Search cafes"
        placeholder="Search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-w-0 flex-1 bg-transparent text-field text-neutral-800 placeholder:text-neutral-500 outline-none"
      />
    </div>
  );
}
