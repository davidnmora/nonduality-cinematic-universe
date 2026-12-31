/**
 * Bring a point of a drawing or table into view, when it is outside its sideways scroller, under the search bar or behind the
 * open panel. Does nothing when it can be seen already. `x` and `y` are in px on the screen; `inset` is what covers the scroller's left.
 */
export function reveal(scroller: Element, x: number, y: number | null, inset = 0) {
  const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  const EDGE = 40;
  const box = scroller.getBoundingClientRect();
  if (x < box.left + inset + EDGE || x > box.right - EDGE * 2) {
    scroller.scrollBy({ left: x - (box.left + inset + box.right) / 2, behavior });
  }
  if (y === null) return;
  const panel = document.querySelector('aside.open');
  const top = (document.querySelector('.find')?.clientHeight ?? 0) + EDGE;
  const bottom = (panel && getComputedStyle(panel).position === 'fixed' ? panel.getBoundingClientRect().top : innerHeight) - EDGE;
  if (y < top || y > bottom) window.scrollBy({ top: y - (top + bottom) / 2, behavior });
}
