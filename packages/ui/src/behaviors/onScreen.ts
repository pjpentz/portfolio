/**
 * Whether at least `share` of an element's height is inside the viewport. A
 * shared-element page change only travels between frames that pass, so nothing
 * flies in from, or off to, somewhere the visitor can't see.
 */
export function onScreen(element: Element, share = 1 / 3): boolean {
  const { top, bottom, height } = element.getBoundingClientRect();
  if (height === 0) return false;
  return Math.min(bottom, window.innerHeight) - Math.max(top, 0) >= height * share;
}
