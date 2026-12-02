import { timeline, type Shots } from '@portfolio/demo-engine';
import { COLORS, NAV_STYLES, type NavStyle, type ThemeColor } from '@portfolio/ui-simplepractice-redesign';

/*
 The theming video's second cut: the system rather than the setting. One
 screen pulls back into every color and nav style at once, the whole grid
 turns dark in one sweep, and the camera returns to the screen it left.
 Each tile is the real client list at 1440 × 900; the camera does the
 scaling, so nothing is a picture of the product.
*/

export const TILE = { width: 1440, height: 900 };
export const GAP = 200;
export const MARGIN = 240;
/** Rows are colors, columns nav styles, in the Appearance panel's order. */
export const GRID = { rows: COLORS, columns: NAV_STYLES };

export const WORLD = {
  width: MARGIN * 2 + GRID.columns.length * TILE.width + (GRID.columns.length - 1) * GAP,
  height: MARGIN * 2 + GRID.rows.length * TILE.height + (GRID.rows.length - 1) * GAP,
};

export const tileRect = (color: ThemeColor, nav: NavStyle) => ({
  x: MARGIN + GRID.columns.indexOf(nav) * (TILE.width + GAP),
  y: MARGIN + GRID.rows.indexOf(color) * (TILE.height + GAP),
  ...TILE,
});

/** The screen the video opens and ends on: Sun with the Light gray nav, Figma's frame. */
export const HOME = tileRect('sun', 'light-gray');

export const script = timeline()
  .wait(1.3)
  .camera('grid', { duration: 2.2 })
  .wait(0.7)
  // The sweep runs corner to corner; each tile switches as it passes.
  .span('dark', 1.4)
  .wait(1.1)
  .camera('home', { duration: 1.9 })
  .wait(1.4)
  // Loop: the screen goes back to light mode with the same crossfade the app uses.
  .span('light', 0.35)
  .wait(0.5)
  .build();

export const shots: Shots = {
  home: { rect: HOME, pad: 32 },
  grid: { rect: { x: MARGIN, y: MARGIN, width: WORLD.width - MARGIN * 2, height: WORLD.height - MARGIN * 2 }, pad: 24 },
};
