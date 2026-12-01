/**
 * Layout position of `el` inside `ancestor`, ignoring CSS transforms (offset* skip them), so
 * FLIP-style animations can measure where things *will* be whatever their current transform.
 * `ancestor` must be positioned (relative/absolute) so it sits on the offsetParent chain.
 */
export function layoutBox(el: HTMLElement, ancestor: HTMLElement) {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = el;
  while (node && node !== ancestor) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}
