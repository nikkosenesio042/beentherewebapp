import { IconBrandInstagram, IconBrandTiktok } from "@tabler/icons-react";
import { reelLink } from "@/lib/urls";

type Props = {
  tiktokUrl: string | null;
  instagramUrl: string | null;
  /** phone: rides on top of the bottom sheet; desktop: bottom-left of the photo. */
  placement?: "phone" | "desktop";
  /** Phone only: fade out while the sheet is being opened. */
  faded?: boolean;
};

const CHIP = "inline-flex max-w-full items-center justify-center gap-2 whitespace-nowrap rounded-full border border-white bg-black/30 px-3 text-white backdrop-blur-sm";
// Phone: Body text (14px), 32px high, one row that stretches across the margins; stacks if it cannot fit.
// Desktop: small text (12px), 26px high, centred.
const SIZE = { phone: "h-8 text-body max-md:flex-auto", desktop: "h-[26px] text-body-small" } as const;

const WRAP = {
  phone: "absolute inset-x-0 bottom-full flex flex-wrap gap-2 px-4 pb-4 transition-opacity duration-150 motion-reduce:transition-none md:hidden",
  desktop: "absolute inset-x-4 bottom-4 flex flex-wrap justify-center gap-2 max-md:hidden",
  none: "flex flex-wrap justify-center gap-2",
} as const;

/** "Watch it on Tiktok / Instagram" chips over a cafe's photos. Only safe platform links are shown. */
export function ReelChips({ tiktokUrl, instagramUrl, placement, faded = false }: Props) {
  const tiktok = reelLink(tiktokUrl, "tiktok");
  const instagram = reelLink(instagramUrl, "instagram");
  if (!tiktok && !instagram) return null;
  const size = SIZE[placement === "phone" ? "phone" : "desktop"];
  return (
    <div
      data-reel-chips={placement}
      className={`${WRAP[placement ?? "none"]} ${placement === "phone" && faded ? "pointer-events-none opacity-0" : ""}`}
    >
      {tiktok && (
        <a href={tiktok} target="_blank" rel="noopener noreferrer" className={`${CHIP} ${size}`}>
          <IconBrandTiktok size={16} aria-hidden />
          <span className="truncate">Watch it on Tiktok</span>
        </a>
      )}
      {instagram && (
        <a href={instagram} target="_blank" rel="noopener noreferrer" className={`${CHIP} ${size}`}>
          <IconBrandInstagram size={16} aria-hidden />
          <span className="truncate">Watch it on Instagram</span>
        </a>
      )}
    </div>
  );
}
