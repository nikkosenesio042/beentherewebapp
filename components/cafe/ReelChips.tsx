import { IconBrandInstagram, IconBrandTiktok } from "@tabler/icons-react";
import { reelLink } from "@/lib/urls";

type Props = {
  tiktokUrl: string | null;
  instagramUrl: string | null;
  /** phone: rides on top of the bottom sheet; desktop: centred at the bottom of the photo, one row. */
  placement?: "phone" | "desktop";
  /** Phone only: fade out while the sheet is being opened. */
  faded?: boolean;
};

const CHIP = "inline-flex max-w-full items-center justify-center gap-2 whitespace-nowrap rounded-full border border-white bg-black/30 px-3 text-white backdrop-blur-sm";
// Phone: Body text (14px), 32px high, centred; stacks into two centred rows if one row cannot fit.
// Desktop: small text (12px), 26px high, centred.
const SIZE = { phone: "h-8 text-body", desktop: "h-[26px] text-body-small" } as const;

const WRAP = {
  phone: "absolute inset-x-0 bottom-full flex flex-wrap justify-center gap-2 px-4 pb-4 transition-opacity duration-150 motion-reduce:transition-none md:hidden",
  desktop: "@container absolute inset-x-3 bottom-4 flex flex-nowrap justify-center gap-2 max-md:hidden",
  none: "flex flex-wrap justify-center gap-2",
} as const;

/** "Watch it on Tiktok / Instagram" chips over a cafe's photos. Only safe platform links are shown. */
export function ReelChips({ tiktokUrl, instagramUrl, placement, faded = false }: Props) {
  const tiktok = reelLink(tiktokUrl, "tiktok");
  const instagram = reelLink(instagramUrl, "instagram");
  if (!tiktok && !instagram) return null;
  const size = SIZE[placement === "phone" ? "phone" : "desktop"];
  // Desktop: the photo can be narrow, so the chips stay in one row and drop "Watch it on" when both would not fit.
  const prefix = placement === "desktop" ? "hidden @min-[350px]:inline" : "";
  return (
    <div
      data-reel-chips={placement}
      className={`${WRAP[placement ?? "none"]} ${placement === "phone" && faded ? "pointer-events-none opacity-0" : ""}`}
    >
      {tiktok && (
        <a href={tiktok} target="_blank" rel="noopener noreferrer" aria-label="Watch it on Tiktok" className={`${CHIP} ${size}`}>
          <IconBrandTiktok size={16} aria-hidden />
          <span className="truncate">
            <span className={prefix}>Watch it on </span>Tiktok
          </span>
        </a>
      )}
      {instagram && (
        <a href={instagram} target="_blank" rel="noopener noreferrer" aria-label="Watch it on Instagram" className={`${CHIP} ${size}`}>
          <IconBrandInstagram size={16} aria-hidden />
          <span className="truncate">
            <span className={prefix}>Watch it on </span>Instagram
          </span>
        </a>
      )}
    </div>
  );
}
