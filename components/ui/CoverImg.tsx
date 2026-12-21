"use client";

import { useEffect, useRef, type ImgHTMLAttributes } from "react";

/**
 * A cover shown from its small copy (`thumb`). Photos uploaded before small copies existed have none, so if it fails
 * to load the full photo (`full`) is used instead, once. The effect also catches a failure that happened before the
 * page finished loading in the browser.
 */
export function CoverImg({ thumb, full, alt, ...rest }: { thumb: string; full: string; alt: string } & Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "alt">) {
  const ref = useRef<HTMLImageElement>(null);
  const fallBack = () => {
    const img = ref.current;
    if (img && thumb !== full && img.getAttribute("src") === thumb) img.setAttribute("src", full);
  };
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) fallBack();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={ref} src={thumb} alt={alt} onError={fallBack} {...rest} />;
}
