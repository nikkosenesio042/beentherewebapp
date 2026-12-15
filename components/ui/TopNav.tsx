export function TopNav({ onContact }: { onContact: () => void }) {
  return (
    <nav
      aria-label="Main"
      className="flex h-14 items-center justify-between rounded-full bg-white pl-4 pr-1 shadow-[0_2px_12px_rgba(0,0,0,0.14)]"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo-horizontal.svg" alt="been there" width={89} height={20} />
      <button
        type="button"
        onClick={onContact}
        className="inline-flex h-12 items-center gap-2 rounded-full bg-orange-500 px-4 text-[16px] font-semibold leading-6 text-white"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/icons/wave.webp"
          alt=""
          width={24}
          height={24}
          style={{ transformOrigin: "70% 90%" }}
          className="size-6 motion-safe:animate-wave"
        />
        Contact Us
      </button>
    </nav>
  );
}
