import type { ReactNode } from 'react';
import { mix, overlayEase } from './motion.ts';
import { getAppearanceMenuSize, getMoreMenuSize, getRefinementMenuSize, MENU, MOTION, PILL, type OverlayLayout } from './vendor/common/overlayGeometry.ts';

/** The overlay's menus (common/types/overlayUiState.ts), without the closed state. */
export type OverlayMenu = 'more' | 'refinement' | 'appearance';

export const sizeForMenu = (menu: OverlayMenu, layout: OverlayLayout, promptCount: number, transformsAvailable: boolean): { width: number; height: number } => {
  if (menu === 'more') return getMoreMenuSize(layout, transformsAvailable);
  return menu === 'refinement' ? getRefinementMenuSize(promptCount) : getAppearanceMenuSize();
};

export type MenuPopoverProps = {
  menu: OverlayMenu;
  layout: OverlayLayout;
  /** The menu this one replaced, if the panel was already open: it resizes from that menu's size. */
  previous: OverlayMenu | null;
  /** Seconds since `menu` became the open menu. */
  age: number;
  promptCount: number;
  transformsAvailable: boolean;
  /** The pill sits low on the screen, so the product opens its menus above it. */
  placement?: 'above' | 'below';
  children: ReactNode;
};

/**
 * Saywave's MenuPopover (TranscriptionWindowV2/MenuPopover.tsx), props-only.
 * The panel resizes between menus over MOTION.base and each menu's content
 * rises in over MOTION.fast (index.css's overlay-menu-content-in), both from `age`.
 * A pointer down outside the panel closes it; the scene decides when.
 */
export function MenuPopover({ menu, layout, previous, age, promptCount, transformsAvailable, placement = 'above', children }: MenuPopoverProps) {
  const size = sizeForMenu(menu, layout, promptCount, transformsAvailable);
  const from = previous ? sizeForMenu(previous, layout, promptCount, transformsAvailable) : size;
  const resize = overlayEase(Math.min(1, (age * 1000) / MOTION.base));
  const content = overlayEase(Math.min(1, (age * 1000) / MOTION.fast));
  const pillHalfHeight = PILL[layout].height / 2;
  return (
    <div
      data-layer="2"
      data-overlay-menu={menu}
      data-overlay-placement={placement}
      className="no-drag absolute left-1/2 z-40 -translate-x-1/2 overflow-hidden rounded-2xl bg-container-1"
      style={{
        width: mix(from.width, size.width, resize),
        height: mix(from.height, size.height, resize),
        top: placement === 'below' ? `calc(50% + ${pillHalfHeight}px + ${MENU.gap}px)` : undefined,
        bottom: placement === 'above' ? `calc(50% + ${pillHalfHeight}px + ${MENU.gap}px)` : undefined,
        filter: 'drop-shadow(0 12px 12px rgba(0,0,0,0.08))',
      }}
    >
      <div key={menu} className="overlay-menu-content h-full w-full" style={{ opacity: content, transform: `translateY(${mix(2, 0, content)}px)` }}>
        {children}
      </div>
    </div>
  );
}
