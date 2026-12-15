import type { CSSProperties } from "react";

/* Layered 3D scene: a still base picture, each head cut out so it can nod on its own,
   and soft wisps of steam over the mugs. Positions are % of the 1398x736 source render.
   Every animation is wrapped in `motion-safe:` so reduced-motion visitors get a still picture. */

type Head = { src: string; style: CSSProperties; anim: string };
const HEADS: Head[] = [
  {
    src: "/illustrations/contact-man-head.webp",
    anim: "motion-safe:animate-nod-a",
    style: { left: "24.32%", top: "10.05%", width: "22.75%", transformOrigin: "64.47% 96.24%" },
  },
  {
    src: "/illustrations/contact-woman-head.webp",
    anim: "motion-safe:animate-nod-b",
    style: { left: "57.22%", top: "12.5%", width: "22.96%", transformOrigin: "38.94% 98.94%" },
  },
];

const MUGS = [
  { left: "41.9%", top: "34.3%" }, // man's mug
  { left: "53.15%", top: "31.6%" }, // woman's mug
];
// Negative delays start each wisp mid-way through its rise, so steam is already flowing on first paint.
// Set inline: the `animate-*` shorthand would otherwise reset a delay class.
const WISP_DELAYS = ["0s", "-1.5s", "-3s"];

function Wisp({ left, top, delay, still }: { left: string; top: string; delay: string; still: boolean }) {
  return (
    <svg
      data-steam
      aria-hidden="true"
      viewBox="0 0 24 60"
      style={{ left, top, animationDelay: delay }}
      className={`pointer-events-none absolute h-[20%] w-[6%] overflow-visible blur-[0.6px] motion-safe:animate-steam ${
        still ? "opacity-60" : "hidden motion-safe:block"
      }`}
    >
      <path d="M12 58 C 3 46, 21 36, 12 26 S 3 8, 12 1" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.75" />
    </svg>
  );
}

export function ContactScene() {
  return (
    <div className="relative overflow-hidden">
      <div data-scene className="relative origin-center motion-safe:animate-drift">
        {/* eslint-disable @next/next/no-img-element */}
        <img src="/illustrations/contact.webp" alt="" width={358} height={188} className="block h-auto w-full" />
        {HEADS.map((h) => (
          <img key={h.src} data-head src={h.src} alt="" style={h.style} className={`pointer-events-none absolute h-auto ${h.anim}`} />
        ))}
        {/* eslint-enable @next/next/no-img-element */}
        {MUGS.flatMap((m, mi) =>
          WISP_DELAYS.map((d, wi) => <Wisp key={`${mi}-${wi}`} left={m.left} top={m.top} delay={d} still={wi === 0} />),
        )}
      </div>
    </div>
  );
}
