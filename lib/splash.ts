/**
 * The splash screen plays once per visit to the site. A full page load starts afresh (the flag lives on `window`),
 * but moving to another page and back to the map inside the app does not replay it.
 */
const KEY = "__beenThereSplashSeen";

export const splashSeen = () => typeof window !== "undefined" && (window as unknown as Record<string, unknown>)[KEY] === true;
export const markSplashSeen = () => {
  (window as unknown as Record<string, unknown>)[KEY] = true;
};
