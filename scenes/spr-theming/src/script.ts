import { smooth, timeline, type Shots } from '@portfolio/demo-engine';
import type { NavStyle, ThemeColor } from '@portfolio/ui-simplepractice-redesign';

// World units are real UI pixels: the redesign at 1440 × 900 in a plain
// window, as in the other SimplePractice videos. The app carries its own frame.
export const WORLD = { width: 1536, height: 996 };
export const WINDOW = { x: 48, y: 48, width: 1440, height: 900 };
export const APP = { x: WINDOW.x, y: WINDOW.y };

/** Where the cursor rests on the client list between loops: in the table, clear of links. */
export const REST = { x: APP.x + 880, y: APP.y + 610 };

/** The nav style the video opens on: White, the first and cleanest. */
export const OPENING_NAV: NavStyle = 'white';
/**
 * Patrick's order: from the first style all the way to the last, then back to
 * the middle, Light gray, and land there. Range first, then the pick.
 */
export const STEPS: NavStyle[] = ['full', 'light-gray'];
/** Then two of the best colors after Sun, ending on Lavender as before. */
export const COLOR_STEPS: ThemeColor[] = ['blue', 'lavender'];

const t = timeline()
  .wait(1.0)
  // In on the menu itself as the hand heads for the avatar.
  .move('avatar', { id: 'toAvatar', duration: 1.1, arc: -0.04, anchor: { x: 0.5, y: 0.45 } })
  .camera('menu', { at: 'toAvatar+0.05', duration: 1.2 })
  .wait(0.3)
  .click('avatar', { id: 'openMenu' })
  .span('menuIn', 0.18, { at: 'openMenu.end' })
  .wait(0.35)
  .move('account-appearance', { duration: 0.45, arc: 0.03, anchor: { x: 0.3, y: 0.55 } })
  .wait(0.25)
  .click('account-appearance', { id: 'openAppearance' })
  .span('drill', 0.3, { at: 'openAppearance.end' })
  .wait(0.45)
  // Onto Full color, then out to the whole app while the pointer rests on it,
  // so every change after this lands with the whole mockup in view.
  .move('nav-full', { id: 'toFull', duration: 0.6, arc: -0.03, anchor: { x: 0.5, y: 0.55 } })
  .camera('wide', { at: 'toFull.end+0.13', duration: 1.1 })
  .wait(1.3)
  .click('nav-full', { id: 'nav:full' })
  .span('fade:nav:full', 0.22, { at: 'nav:full.end' })
  .wait(0.7)
  // Back to Light gray, the middle one.
  .move('nav-light-gray', { duration: 0.45, arc: 0.02, anchor: { x: 0.5, y: 0.55 } })
  .wait(0.25)
  .click('nav-light-gray', { id: 'nav:light-gray' })
  .span('fade:nav:light-gray', 0.22, { at: 'nav:light-gray.end' })
  .wait(0.7);

// Then the colors, each recoloring the whole app.
COLOR_STEPS.forEach((color, i) => {
  t.move(`color-${color}`, { duration: i === 0 ? 0.6 : 0.5, arc: i === 0 ? 0.03 : -0.03, anchor: { x: 0.5, y: 0.5 } })
    .wait(0.25)
    .click(`color-${color}`, { id: `color:${color}` })
    .span(`fade:color:${color}`, 0.26, { at: `color:${color}.end` })
    .wait(0.8);
});

export const script = t
  // A click on the page closes the menu.
  .move('rest', { id: 'toRest', duration: 1.0, ease: smooth, arc: 0.04 })
  .click('rest', { id: 'closeMenu' })
  .span('menuOut', 0.15, { at: 'closeMenu.end' })
  .wait(2.3)
  // Loop: the app crossfades back to the look it opened with.
  .span('reset', 0.7)
  .wait(0.6)
  .build();

export const shots: Shots = {
  wide: { rect: { x: WINDOW.x, y: WINDOW.y, width: WINDOW.width, height: WINDOW.height }, pad: 32 },
  // The avatar and its menu, which grows into the Appearance panel: the
  // window's lower-left corner, up close.
  menu: { rect: { x: APP.x, y: APP.y + 572, width: 424, height: 328 }, scale: 1.4, align: { x: 0, y: 1 } },
};
