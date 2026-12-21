import { tokens } from "@/lib/tokens";
import type { Cafe } from "@/lib/types";

export type PinBorder = "orange" | "green";

export const pinBorderColor = (border: PinBorder) => (border === "orange" ? tokens.orange[500] : tokens.brandGreen);

/** Pins start with the nav and drawer, with only a slight ripple between them so they never feel late. */
export const pinDelayMs = (index: number) => 20 * Math.min(index, 10);

/** Plays the arrival animation once: the class goes when it ends, so a pin Google Maps re-adds on zoom stays still. */
function easeIn(el: HTMLElement, index: number) {
  el.classList.add("pin-enter");
  el.style.setProperty("--pin-delay", `${pinDelayMs(index)}ms`);
  el.addEventListener("animationend", () => el.classList.remove("pin-enter"), { once: true });
}

/**
 * The DOM element Google Maps shows for a cafe: cover thumbnail with a decorative colored border.
 * Pass `enter` (the pin's position in the list) for the first pins a visitor sees, to ease them in.
 */
export function createPinElement(cafe: Cafe, border: PinBorder, opts: { enter?: number } = {}): HTMLElement {
  const el = document.createElement("div");
  Object.assign(el.style, {
    width: "42px", height: "56px", borderRadius: "12px", overflow: "hidden", background: "#fff",
    borderWidth: "3px", borderStyle: "solid", borderColor: pinBorderColor(border),
    boxShadow: "0 2px 8px rgba(0,0,0,0.3)", cursor: "pointer",
  });
  const img = document.createElement("img");
  img.src = cafe.coverThumbUrl;
  // Older photos have no small copy: use the full photo instead (once).
  img.addEventListener("error", () => { if (img.getAttribute("src") !== cafe.coverImageUrl) img.src = cafe.coverImageUrl; });
  img.alt = cafe.name;
  Object.assign(img.style, { width: "100%", height: "100%", objectFit: "cover", display: "block" });
  el.appendChild(img);
  if (opts.enter !== undefined) easeIn(el, opts.enter);
  return el;
}

export function createClusterElement(count: number): HTMLElement {
  const el = document.createElement("div");
  el.textContent = String(count);
  Object.assign(el.style, {
    width: "40px", height: "40px", borderRadius: "50%", background: tokens.brandGreen, color: "#fff",
    border: "3px solid #fff", display: "flex", alignItems: "center", justifyContent: "center",
    fontFamily: "var(--font-outfit), sans-serif", fontWeight: "600", fontSize: "14px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
  });
  return el;
}
