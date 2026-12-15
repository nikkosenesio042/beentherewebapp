import Link from "next/link";
import type { Cafe } from "@/lib/types";

// The row icons are emoji, as drawn in the supplied Components Guide.
function Row({ icon, children }: { icon: string; children: string }) {
  return (
    <p className="flex items-center gap-1.5 text-body-small text-neutral-800">
      <span aria-hidden="true" className="w-4 shrink-0 text-center text-[12px] leading-none">{icon}</span>
      <span className="truncate">{children}</span>
    </p>
  );
}

export function CafeCard({ cafe, href, className = "" }: { cafe: Cafe; href: string; className?: string }) {
  return (
    <Link href={href} className={`flex items-center gap-3 rounded-2xl bg-neutral-50 p-3 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={cafe.coverImageUrl}
        alt={`${cafe.name} cover photo`}
        width={80}
        height={80}
        className="size-20 shrink-0 rounded-xl object-cover"
      />
      <div className="min-w-0 flex-1">
        <h2 className="truncate text-h1 text-brand-green">{cafe.name}</h2>
        <Row icon="📍">{cafe.address}</Row>
        <Row icon="🕒">{cafe.openingHours}</Row>
        <Row icon="📸">{cafe.instagramHandle}</Row>
      </div>
    </Link>
  );
}
