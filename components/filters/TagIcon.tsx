import {
  IconArmchair, IconCamera, IconClock, IconClock24, IconDeviceLaptop, IconHeart, IconMoon, IconParking, IconPaw,
  IconPlug, IconSmoking, IconSmokingNo, IconSnowflake, IconUsers, IconVolumeOff, IconWifi, type Icon,
} from "@tabler/icons-react";

// The icon names in lib/filters.ts, as Tabler icons.
const ICONS: Record<string, Icon> = {
  wifi: IconWifi, plug: IconPlug, "device-laptop": IconDeviceLaptop, "volume-off": IconVolumeOff, "clock-24": IconClock24,
  moon: IconMoon, snowflake: IconSnowflake, smoking: IconSmoking, "smoking-no": IconSmokingNo, paw: IconPaw,
  parking: IconParking, users: IconUsers, heart: IconHeart, camera: IconCamera, clock: IconClock, armchair: IconArmchair,
};

export function TagIcon({ name, size = 18, className }: { name: string; size?: number; className?: string }) {
  const Cmp = ICONS[name] ?? IconWifi;
  return <Cmp size={size} aria-hidden className={className} />;
}
