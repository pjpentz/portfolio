/** A tab's horizontal extent, in page pixels. */
export type Span = { x: number; width: number };

const easeInOutCubic = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

/**
 * Where a tab's underline sits as it slides to the next tab: one line whose
 * position and width ease together, the way tab indicators move in shipped
 * products, rather than one line shrinking while another grows.
 */
export function slide(from: Span, to: Span, progress: number): Span {
  const e = easeInOutCubic(Math.min(1, Math.max(0, progress)));
  return { x: from.x + (to.x - from.x) * e, width: from.width + (to.width - from.width) * e };
}
