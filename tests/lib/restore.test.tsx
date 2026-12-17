import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useReloadWhenRestored } from "@/lib/useReloadWhenRestored";

function pageshow(persisted: boolean) {
  const e = new Event("pageshow");
  Object.defineProperty(e, "persisted", { value: persisted });
  window.dispatchEvent(e);
}

describe("useReloadWhenRestored", () => {
  it("reloads when Safari restores the page from its frozen back/forward cache (e.g. after returning from the Google Maps app)", () => {
    const reload = vi.fn();
    renderHook(() => useReloadWhenRestored(reload));
    pageshow(true);
    expect(reload).toHaveBeenCalledTimes(1);
  });
  it("does nothing on a normal page load", () => {
    const reload = vi.fn();
    renderHook(() => useReloadWhenRestored(reload));
    pageshow(false);
    expect(reload).not.toHaveBeenCalled();
  });
  it("stops listening when the page unmounts", () => {
    const reload = vi.fn();
    const { unmount } = renderHook(() => useReloadWhenRestored(reload));
    unmount();
    pageshow(true);
    expect(reload).not.toHaveBeenCalled();
  });
});
