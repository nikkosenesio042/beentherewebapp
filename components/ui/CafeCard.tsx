import Link from "next/link";
import { CoverImg } from "./CoverImg";
import type { Cafe } from "@/lib/types";

// Row icons are the owners' supplied 3D icons (public/icons).
function Row({ icon, children }: { icon: string; children: string }) {
  return (
    <p className="flex items-center gap-1.5 text-body-small text-neutral-800">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={icon} alt="" width={16} height={16} className="size-4 shrink-0" />
      <span className="truncate">{children}</span>
    </p>
  );
}

export function CafeCard({ cafe, href, className = "" }: { cafe: Cafe; href: string; className?: string }) {
  return (
    <Link
      href={href}
      data-reveal-card
      className={`flex items-center gap-3 rounded-2xl bg-neutral-50 p-3 outline-2 -outline-offset-2 outline-transparent transition-[scale,outline-color] duration-150 hover:outline-orange-500 focus-visible:outline-orange-500 active:scale-[0.98] motion-reduce:transition-none ${className}`}
    >
      <CoverImg
        thumb={cafe.coverThumbUrl}
        full={cafe.coverImageUrl}
        alt={`${cafe.name} cover photo`}
        width={80}
        height={107}
        className="aspect-[3/4] w-20 shrink-0 rounded-xl object-cover"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <h2 className="truncate text-h1 text-brand-green">{cafe.name}</h2>
        <Row icon="/icons/location.webp">{cafe.address}</Row>
        <Row icon="/icons/clock.webp">{cafe.openingHours}</Row>
        <Row icon="/icons/social.webp">{cafe.instagramHandle}</Row>
      </div>
    </Link>
  );
}
