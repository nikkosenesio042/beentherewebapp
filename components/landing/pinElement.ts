import { tokens } from "@/lib/tokens";
import type { Cafe } from "@/lib/types";

export type PinBorder = "orange" | "green";

export const pinBorderColor = (border: PinBorder) => (border === "orange" ? tokens.orange[500] : tokens.brandGreen);

/** The DOM element Google Maps shows for a cafe: cover thumbnail with a decorative colored border. */
export function createPinElement(cafe: Cafe, border: PinBorder): HTMLElement {
  const el = document.createElement("div");
  Object.assign(el.style, {
    width: "44px", height: "44px", borderRadius: "12px", overflow: "hidden", background: "#fff",
    borderWidth: "3px", borderStyle: "solid", borderColor: pinBorderColor(border),
    boxShadow: "0 2px 8px rgba(0,0,0,0.3)", cursor: "pointer",
  });
  const img = document.createElement("img");
  img.src = cafe.coverImageUrl;
  img.alt = cafe.name;
  Object.assign(img.style, { width: "100%", height: "100%", objectFit: "cover", display: "block" });
  el.appendChild(img);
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
