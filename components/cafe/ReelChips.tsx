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

const CHIP =
  "inline-flex h-[26px] items-center justify-center gap-2 rounded-full border border-white bg-black/30 px-3 text-body-small text-white backdrop-blur-sm max-md:min-w-0 max-md:gap-1.5 max-md:px-2";

const WRAP = {
  phone: "absolute inset-x-0 bottom-full flex gap-2 px-4 pb-4 transition-opacity duration-150 motion-reduce:transition-none md:hidden",
  desktop: "absolute bottom-4 left-4 flex gap-2 max-md:hidden",
  none: "flex gap-2",
} as const;

/** "Watch it on Tiktok / Instagram" chips over a cafe's photos. Only safe platform links are shown. */
export function ReelChips({ tiktokUrl, instagramUrl, placement, faded = false }: Props) {
  const tiktok = reelLink(tiktokUrl, "tiktok");
  const instagram = reelLink(instagramUrl, "instagram");
  if (!tiktok && !instagram) return null;
  const share = placement === "phone" ? "max-md:flex-1" : "";
  return (
    <div
      data-reel-chips={placement}
      className={`${WRAP[placement ?? "none"]} ${placement === "phone" && faded ? "pointer-events-none opacity-0" : ""}`}
    >
      {tiktok && (
        <a href={tiktok} target="_blank" rel="noopener noreferrer" className={`${CHIP} ${share}`}>
          <IconBrandTiktok size={16} aria-hidden />
          <span className="truncate">Watch it on Tiktok</span>
        </a>
      )}
      {instagram && (
        <a href={instagram} target="_blank" rel="noopener noreferrer" className={`${CHIP} ${share}`}>
          <IconBrandInstagram size={16} aria-hidden />
          <span className="truncate">Watch it on Instagram</span>
        </a>
      )}
    </div>
  );
}
