/**
 * Where SelectionToolbar puts its popover (components/functional/editor/SelectionToolbar.tsx,
 * updateToolbar), line for line. `rect` is the selection's bounding box in window
 * coordinates, which are viewport coordinates in the app: its Review window draws the
 * 38 px header inside the web content. Returns null when the selection has no width,
 * where the app hides the toolbar.
 */
export type SelectionRect = { left: number; top: number; width: number; height: number };

/** The app's own approximations: the real toolbar is narrower than 280 px, so it sits left of the selection's center. */
const TOOLBAR_WIDTH = 280;
const TOOLBAR_HEIGHT = 40;
/** EditorWindow's header band, which the toolbar must not overlap. */
const HEADER_HEIGHT = 38;
const HEADER_SAFE_MARGIN = 4;
const SAFE_TOP = HEADER_HEIGHT + HEADER_SAFE_MARGIN;
const VERTICAL_OFFSET = 10;

export function placeSelectionToolbar(rect: SelectionRect, viewportHeight: number): { x: number; y: number } | null {
  if (!(rect.width > 0)) return null;
  const x = Math.max(10, rect.left + rect.width / 2 - TOOLBAR_WIDTH / 2);
  const positionAbove = rect.top - TOOLBAR_HEIGHT - VERTICAL_OFFSET;
  let y: number;
  if (positionAbove >= SAFE_TOP) {
    y = positionAbove;
  } else {
    const positionBelow = rect.top + rect.height + VERTICAL_OFFSET;
    const toolbarBottomIfBelow = positionBelow + TOOLBAR_HEIGHT;
    y = toolbarBottomIfBelow <= viewportHeight ? positionBelow : Math.max(SAFE_TOP, positionAbove);
  }
  return { x, y };
}
