export function PageIndicator({ title }: { title: string }) {
  return (
    <div className="flex h-12 min-w-0 flex-1 items-center justify-center rounded-full bg-white px-4 shadow-[0_2px_12px_rgba(0,0,0,0.14)]">
      <span className="truncate text-h1 text-brand-green">{title}</span>
    </div>
  );
}
