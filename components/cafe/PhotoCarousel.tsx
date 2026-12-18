"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import type { CafeImage } from "@/lib/types";

const arrow =
  "absolute top-1/2 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-neutral-800 shadow md:flex";

export function PhotoCarousel({ images, cafeName }: { images: CafeImage[]; cafeName: string }) {
  const [index, setIndex] = useState(0);
  // The furthest photo reached: it and the one after it load right away, so the next swipe is already waiting.
  const [reached, setReached] = useState(0);
  const show = (i: number) => {
    setIndex(i);
    setReached((r) => Math.max(r, i));
  };
  const scroller = useRef<HTMLDivElement>(null);
  const total = images.length;

  function goTo(i: number) {
    const next = Math.min(total - 1, Math.max(0, i));
    show(next);
    const el = scroller.current;
    el?.scrollTo?.({ left: next * el.clientWidth, behavior: "smooth" });
  }

  function onScroll() {
    const el = scroller.current;
    if (el && el.clientWidth > 0) show(Math.round(el.scrollLeft / el.clientWidth));
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      goTo(index + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      goTo(index - 1);
    }
  }

  return (
    <div
      role="group"
      aria-roledescription="carousel"
      aria-label={`${cafeName} photos`}
      className="relative size-full bg-neutral-900"
    >
      <div
        ref={scroller}
        onScroll={onScroll}
        role="region"
        tabIndex={0}
        onKeyDown={onKeyDown}
        aria-label={`${cafeName} photos: use the left and right arrow keys to change photo`}
        className="flex size-full outline-offset-[-3px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-500 snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {images.map((image, i) => (
          <div
            key={image.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${total}`}
            className="relative size-full shrink-0 snap-center"
          >
            {/* A quiet shimmer shows until the photo paints over it. */}
            <div data-photo-placeholder aria-hidden="true" className="absolute inset-0 bg-neutral-800 motion-safe:animate-pulse" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={image.url}
              alt={`${cafeName} photo ${i + 1} of ${total}`}
              width={image.width}
              height={image.height}
              draggable={false}
              loading={i <= reached + 1 ? "eager" : "lazy"}
              fetchPriority={i === 0 ? "high" : "low"}
              decoding={i === 0 ? "sync" : "async"}
              className="relative size-full object-cover"
            />
          </div>
        ))}
      </div>
      {total > 1 && (
        <>
          <p
            aria-live="polite"
            className="absolute left-1/2 top-[76px] -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-body-small text-white md:top-4"
          >
            {index + 1} / {total}
          </p>
          <button type="button" aria-label="Previous photo" onClick={() => goTo(index - 1)} disabled={index === 0} className={`${arrow} left-3 disabled:opacity-40`}>
            <IconChevronLeft size={20} aria-hidden="true" />
          </button>
          <button type="button" aria-label="Next photo" onClick={() => goTo(index + 1)} disabled={index === total - 1} className={`${arrow} right-3 disabled:opacity-40`}>
            <IconChevronRight size={20} aria-hidden="true" />
          </button>
        </>
      )}
    </div>
  );
}
