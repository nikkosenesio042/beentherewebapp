import {
  IconArmchair, IconCamera, IconClock, IconClock24, IconDeviceLaptop, IconHeart, IconMoon, IconParking, IconPaw,
  IconPlug, IconSmoking, IconConfetti, IconToolsKitchen2, IconCake, IconEggFried, IconLeaf, IconCoffee, IconGlassFull, IconWallet, IconCash, IconDeviceMobile, IconQrcode, IconCreditCard, IconSmokingNo, IconSnowflake, IconUsers, IconVolumeOff, IconWifi, type Icon,
} from "@tabler/icons-react";

// The icon names in lib/filters.ts, as Tabler icons.
const ICONS: Record<string, Icon> = {
  wifi: IconWifi, plug: IconPlug, "device-laptop": IconDeviceLaptop, "volume-off": IconVolumeOff, "clock-24": IconClock24,
  moon: IconMoon, snowflake: IconSnowflake, smoking: IconSmoking, "smoking-no": IconSmokingNo, paw: IconPaw,
  parking: IconParking, users: IconUsers, heart: IconHeart, camera: IconCamera, clock: IconClock, armchair: IconArmchair, confetti: IconConfetti, "tools-kitchen-2": IconToolsKitchen2,
  cake: IconCake, "egg-fried": IconEggFried, leaf: IconLeaf, coffee: IconCoffee, "glass-full": IconGlassFull, wallet: IconWallet,
  cash: IconCash, "device-mobile": IconDeviceMobile, qrcode: IconQrcode, "credit-card": IconCreditCard,
};

export const TAG_ICON_NAMES = Object.keys(ICONS);

export function TagIcon({ name, size = 18, className }: { name: string; size?: number; className?: string }) {
  const Cmp = ICONS[name] ?? IconWifi;
  return <Cmp size={size} aria-hidden className={className} />;
}
