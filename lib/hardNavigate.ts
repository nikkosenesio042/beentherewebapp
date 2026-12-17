/** A full page load (not an in-page navigation). Kept in its own file so tests can replace it. */
export function hardNavigate(url: string): void {
  window.location.assign(url);
}
