import { spring, type Script } from '@portfolio/demo-engine';
import { DEFAULT_APPEARANCE, type AccountMenuProps, type Appearance, type Mode } from '@portfolio/ui-simplepractice-redesign';
import { COLOR_STEPS, OPENING_NAV, STEPS } from './script.ts';

const easeOut = spring(4);

/** The opening look: Sun with the White nav, in the site's own mode. */
export const opening = (mode: Mode): Appearance => ({ ...DEFAULT_APPEARANCE, nav: OPENING_NAV, mode });

/** Each appearance change in order: the click that makes it and what it sets. */
const CHANGES: { id: string; set: Partial<Appearance> }[] = [
  ...STEPS.map(nav => ({ id: `nav:${nav}`, set: { nav } })),
  ...COLOR_STEPS.map(color => ({ id: `color:${color}`, set: { color } })),
];

const TARGETS = ['avatar', 'account-appearance', ...STEPS.map(n => `nav-${n}`), ...COLOR_STEPS.map(c => `color-${c}`)];

type Interaction = { hovered: (target: string) => boolean; pressed: (target: string) => boolean };

/**
 * The client list at time t, in the site's mode: the video never switches it.
 * The avatar opens its menu, Appearance drills into the panel, and each choice
 * repaints the app with a short crossfade from the look before it.
 */
export function productState(s: Script, t: number, mode: Mode, { hovered, pressed }: Interaction) {
  const done = (id: string) => s.done(id, t);
  let appearance = opening(mode);
  let fade: { from: Appearance; progress: number } | undefined;
  for (const change of CHANGES) {
    if (!done(change.id)) break;
    const before = appearance;
    appearance = { ...appearance, ...change.set };
    const span = `fade:${change.id}`;
    if (s.active(span, t)) fade = { from: before, progress: s.progress(span, t) };
  }

  const open = done('openMenu') && !done('menuOut');
  const appear = done('closeMenu') ? 1 - s.progress('menuOut', t) : done('openMenu') ? easeOut(s.progress('menuIn', t)) : 0;
  const hover = TARGETS.find(hovered);
  const menu: AccountMenuProps | undefined = appear > 0
    ? { appearance, panel: s.progress('drill', t), appear, hover, pressed: TARGETS.find(pressed) }
    : undefined;

  return {
    appearance,
    fade,
    shell: { hover, pressed: TARGETS.find(pressed), open: open ? ('avatar' as const) : undefined },
    menu,
    reset: s.progress('reset', t),
  };
}
