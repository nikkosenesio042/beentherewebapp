export function TopNav({ onContact }: { onContact: () => void }) {
  return (
    <nav
      aria-label="Main"
      className="flex h-12 items-center justify-between rounded-full bg-white pl-4 pr-2 shadow-[0_2px_12px_rgba(0,0,0,0.14)]"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo-horizontal.svg" alt="been there" width={89} height={20} />
      <button
        type="button"
        onClick={onContact}
        className="inline-flex h-8 items-center gap-1.5 rounded-full bg-orange-500 px-3 text-h3 text-white"
      >
        <span aria-hidden="true">👋</span>
        Contact Us
      </button>
    </nav>
  );
}
