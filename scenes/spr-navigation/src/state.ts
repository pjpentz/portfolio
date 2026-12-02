import { clamp01, smooth, spring, type Script } from '@portfolio/demo-engine';
import {
  ALL_ENTRIES, glide, mixRail, moveEntry, pillAt, railLayout,
  type AppShellProps, type MoreMenuProps, type Page, type Pill, type RailEntry, type RailItem, type RailLayout,
} from '@portfolio/ui-simplepractice-redesign';
import { tasksRowHover } from './script.ts';

const easeOut = spring(4);
const easeInOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

/** Targets that show hover or press in this scene. */
const TARGETS = ['rail-inbox', 'rail-more', 'toggle-tasks', 'handle-tasks', 'rail-billing', 'rail-insights'];

export type Interaction = { hovered: (target: string) => boolean; pressed: (target: string) => boolean };
/** Nothing under the pointer: the opening frame as the restart fades it in. */
export const AT_REST: Interaction = { hovered: () => false, pressed: () => false };

/** Every section in the More menu's order, and after Tasks is dragged up under Calendar. */
const LIST_BEFORE: readonly RailEntry[] = ALL_ENTRIES;
const LIST_AFTER = moveEntry(ALL_ENTRIES, 'tasks', 'clients');
const OFF_RAIL: readonly RailItem[] = ['tasks', 'marketing', 'supervision'];

/** The rail shows the list's checked sections in the list's order. */
const onRail = (list: readonly RailEntry[], hidden: readonly RailItem[]) => list.filter(e => e === 'divider' || !hidden.includes(e));

/** A hover fade, the length of the product's other quick fades. */
const FADE = 0.12;

/**
 * The app at time t. Inbox glides the active background down, brings in its
 * sidebar and page and quiets the rail's total. More opens the list of every
 * section; switching Tasks on opens a slot for it in the rail, dragging it up
 * under Calendar reorders the list as it goes, and dropping it glides the
 * rail into the new order. A click on the page closes the menu. Once the
 * restart's crossfade is done, the app is back where it opened.
 */
export function productState(s: Script, time: number, { hovered, pressed }: Interaction) {
  // After the restart the app is where the video opens. Editorial: the product would keep Tasks.
  const t = s.done('reset', time) ? 0 : time;
  const done = (id: string) => s.done(id, t);
  const page: Page = done('openInbox') ? 'inbox' : 'calendar';

  // The menu's list and what the rail leaves out.
  const dropped = done('grab');
  const list = dropped ? LIST_AFTER : LIST_BEFORE;
  const hidden = done('showTasks') ? OFF_RAIL.filter(id => id !== 'tasks') : OFF_RAIL;

  // The rail: Tasks slides in under Inbox, then glides up under Calendar when dropped.
  let rail: RailLayout;
  if (!done('showTasks')) rail = railLayout(onRail(LIST_BEFORE, OFF_RAIL));
  else if (!dropped) rail = railLayout(onRail(LIST_BEFORE, hidden), { tasks: s.progress('tasksIn', t) });
  else rail = mixRail(railLayout(onRail(LIST_BEFORE, hidden)), railLayout(onRail(LIST_AFTER, hidden)), easeInOut(s.progress('reorder', t)));
  const yOf = (id: RailItem) => rail.rows.find(r => r.id === id)?.y ?? 0;

  const pill: Pill = s.active('pill', t) ? glide(yOf('calendar'), yOf('inbox'), s.progress('pill', t)) : pillAt(yOf(page === 'inbox' ? 'inbox' : 'calendar'));

  const menuIn = done('openMore') ? easeOut(s.progress('menuIn', t)) * (1 - s.progress('menuOut', t)) : 0;
  const hover = t === time ? TARGETS.find(hovered) : undefined;
  const press = t === time ? TARGETS.find(pressed) : undefined;

  // The rail's red total goes quiet on Inbox.
  const quiet = done('openInbox') ? easeOut(s.progress('quiet', t)) : 0;

  // Tasks' handle shows while the pointer is on its row, and stays on it through the drag.
  const [on, off] = tasksRowHover(s);
  const handleShown = t < on ? 0 : smooth(clamp01((t - on) / FADE)) * (1 - smooth(clamp01((t - off) / FADE)));

  const shell: Pick<AppShellProps, 'page' | 'pill' | 'rail' | 'hover' | 'pressed' | 'open' | 'inboxQuiet'> = {
    page,
    pill,
    rail,
    hover,
    pressed: press,
    open: menuIn > 0 && !done('closeMore') ? 'more' : undefined,
    inboxQuiet: quiet,
  };

  const more: Omit<MoreMenuProps, 'bottom' | 'drag'> | undefined = menuIn > 0
    ? {
        appear: menuIn,
        order: list,
        hidden,
        switching: s.active('toggleOn', t) ? { id: 'tasks', on: easeOut(s.progress('toggleOn', t)) } : undefined,
        handle: { id: 'tasks', shown: handleShown },
        hover,
        pressed: press,
      }
    : undefined;

  return {
    shell,
    more,
    /** Whether Tasks is held by its handle. World measures how far from the cursor. */
    dragging: s.active('grab', t) && t >= s.time('grab'),
    /** The drag surface takes over just after the press lands on the handle, so the press still counts as on it. */
    surface: s.active('grab', t) && t > s.time('grab') + 0.04,
    /** The arriving page and sidebar, 0..1 while they rise in. */
    enter: s.active('page', t) ? s.progress('page', t) : undefined,
    /** 0..1 through the restart's crossfade to the opening frame. */
    reset: s.active('reset', time) ? smooth(s.progress('reset', time)) : 0,
  };
}
