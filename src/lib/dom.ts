/**
 * Next 16 keeps recently visited pages mounted but hidden (React <Activity>, display: none),
 * so an id can exist several times in the DOM, once per page. These helpers only return the
 * copy on the page you're looking at.
 */
const isShown = (el: Element) => el.getClientRects().length > 0;

export function visibleById(id: string): HTMLElement | null {
  const first = document.getElementById(id);
  if (first && isShown(first)) return first;
  const all = document.querySelectorAll<HTMLElement>(`[id="${CSS.escape(id)}"]`);
  return Array.from(all).find(isShown) ?? null;
}
