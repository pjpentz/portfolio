import { HOVER_LAG, HOVER_LEAD, smooth, timeline, type Script, type Shots } from '@portfolio/demo-engine';
import { ALL_ENTRIES, ENTER_SECONDS, MORE_MENU, moreMenuHeight, moreMenuRowTop, railY } from '@portfolio/ui-simplepractice-redesign';

// World units are real UI pixels: the redesign at 1440 × 900, as Patrick's
// Figma frames draw it, in a plain window. The app carries its own frame.
export const WORLD = { width: 1536, height: 996 };
export const WINDOW = { x: 48, y: 48, width: 1440, height: 900 };
/** The app's top-left in the world: frame coordinates add this. */
export const APP = { x: WINDOW.x, y: WINDOW.y };

/**
 * Where the cursor rests between clicks: the page's empty margin, clear of the
 * rail and the More menu. The video opens and ends with it here, so the
 * restart needs no pointer move.
 */
export const ASIDE = { x: APP.x + 410, y: APP.y + 430 };

/** The More menu opens upward from the More item's bottom edge, before anything is added. */
export const MENU_BOTTOM = railY('more') + 40;
const MENU_TOP = MENU_BOTTOM - moreMenuHeight(ALL_ENTRIES);
/** Tasks is dragged by its handle to just above Clients, under Calendar. */
const HANDLE_X = MORE_MENU.left + MORE_MENU.padding + 2 + 10;
export const GRAB = { x: APP.x + HANDLE_X, y: APP.y + MENU_TOP + moreMenuRowTop(ALL_ENTRIES, 'tasks') + MORE_MENU.row / 2 };
export const DROP = { x: GRAB.x, y: APP.y + MENU_TOP + moreMenuRowTop(ALL_ENTRIES, 'clients') + MORE_MENU.row / 2 };

/** Calendar to Inbox is a long move; the pill takes a little longer than a hop. */
const GLIDE = 0.55;

/**
 * Personalized two-tier navigation. Calendar to Inbox: the active background
 * glides down the rail, the Inbox sidebar and page rise in, and the rail's red
 * total goes quiet. Then More, which lists every section with a toggle, and a
 * handle on the row under the pointer: Tasks is switched on and slides into
 * the rail, then dragged by its handle up under Calendar, and the rail
 * reorders when it's dropped. A click on the page closes the menu. The loop
 * restarts with a crossfade back to the opening frame, so the rail never
 * visibly loses an icon.
 *
 * Camera: wide on the window like the other videos, in to the nav for the
 * More menu, and back out for the result.
 */
export const script = timeline()
  .wait(1.2)
  .move('rail-inbox', { id: 'toInbox', duration: 1.0, arc: 0.04, anchor: { x: 0.42, y: 0.58 } })
  .wait(0.3)
  .click('rail-inbox', { id: 'openInbox' })
  .span('pill', GLIDE, { at: 'openInbox.end' })
  .span('page', ENTER_SECONDS, { at: 'openInbox.end' })
  .span('quiet', 0.3, { at: 'pill.end-0.1' })
  // Off the rail so the quiet total and the sidebar's counts read clean.
  .wait(0.3)
  .move('aside', { id: 'toAside', duration: 0.7, arc: -0.04 })
  .wait(0.5)
  .move('rail-more', { id: 'toMore', duration: 1.0, arc: 0.03, anchor: { x: 0.45, y: 0.5 } })
  // In to the nav as the hand heads for More: the menu's toggles and handles need reading.
  .camera('nav', { at: 'toMore', duration: 1.2 })
  .wait(0.35)
  .click('rail-more', { id: 'openMore' })
  .span('menuIn', 0.18, { at: 'openMore.end' })
  .wait(0.4)
  // Show Tasks: its toggle slides on and the rail opens a slot for it.
  .move('toggle-tasks', { id: 'toToggle', duration: 0.65, arc: -0.03, anchor: { x: 0.5, y: 0.5 } })
  .wait(0.3)
  .click('toggle-tasks', { id: 'showTasks' })
  .span('toggleOn', 0.16, { at: 'showTasks.end' })
  .span('tasksIn', 0.5, { at: 'showTasks.end+0.04' })
  .wait(0.7)
  // Then move it: grab the handle and drag the row up under Calendar.
  .move('handle-tasks', { id: 'toHandle', duration: 0.5, arc: 0.02, anchor: { x: 0.5, y: 0.5 } })
  .wait(0.3)
  .click('handle-tasks', { id: 'grab', press: 1.5 })
  .move('drop', { id: 'drag', at: 'grab+0.12', duration: 1.1, ease: smooth, arc: 0, anchor: { x: 0.5, y: 0.5 } })
  // Dropped: the rail takes the new order.
  .span('reorder', 0.5, { at: 'grab.end+0.04' })
  .wait(0.8)
  // Closing the menu: a click on the page, as in the product.
  .move('aside', { id: 'toClose', duration: 0.7, ease: smooth, arc: 0.04 })
  .click('aside', { id: 'closeMore' })
  .span('menuOut', 0.15, { at: 'closeMore.end' })
  // Back out to the whole app for the result: Tasks in the rail under Calendar.
  .camera('wide', { at: 'closeMore.end+0.35', duration: 1.1 })
  .wait(2.8)
  // Loop: an editorial crossfade back to the opening frame. The real product keeps Tasks and its place.
  .span('reset', 0.7)
  .wait(0.6)
  .build();

/**
 * The window from Tasks' toggle to the moment the pointer leaves its row
 * after the drop: the Tasks row is under the pointer the whole time, so its
 * handle shows. It fades in and out with the engine's hover timing.
 */
export function tasksRowHover(s: Script): readonly [on: number, off: number] {
  return [s.get('toToggle').end - HOVER_LEAD, s.time('toClose') + HOVER_LAG];
}

export const shots: Shots = {
  // The whole window, as the other videos open.
  wide: { rect: { x: WINDOW.x, y: WINDOW.y, width: WINDOW.width, height: WINDOW.height }, pad: 32 },
  // The whole second tier from its title, the rail down past More and its
  // menu, and a strip of the page: about true size on the 896 card. Extra room
  // on larger cards goes to the page.
  nav: { rect: { x: APP.x, y: APP.y, width: 920, height: 690 }, align: { x: 0, y: 0 } },
};
