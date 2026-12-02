import { clamp01, smooth, timeline, type Script, type Shots } from '@portfolio/demo-engine';
import { ENTER_SECONDS } from '@portfolio/ui-simplepractice-redesign';

// World units are real UI pixels: the redesign at 1440 × 900 in a plain
// window, as in the other SimplePractice videos. The app carries its own frame.
export const WORLD = { width: 1536, height: 996 };
export const WINDOW = { x: 48, y: 48, width: 1440, height: 900 };
export const APP = { x: WINDOW.x, y: WINDOW.y, width: 1440, height: 900 };

/** Where the pointer appears on Mason's profile: low on the page, clear of links. */
export const REST = { x: APP.x + 700, y: APP.y + 700 };
/** Where it steps off the rail once Inbox is open, so the quiet counts read clean. */
export const ASIDE = { x: APP.x + 410, y: APP.y + 430 };

/**
 * The 2024 rebrand (someone else's marketing work) shows its touchpoints on
 * rounded fields of color: Sun yellow, sky blue and deep teal, with the
 * product cropped off their edges. The video opens on the same kind of
 * collage: the butterfly on Sun, the redesigned app's shell cropped into a sky
 * field, and the client list's yellow New button on teal. The butterfly flies
 * onto the app's rail and becomes its logo, the sky field opens out to the
 * whole window, and Mason's profile arrives, its chart drawing as one beat of
 * it. Then the brand is used: back out to the client list, then Inbox.
 */
export const script = timeline()
  // The intro is the one marketing moment, so it moves quicker than the product.
  // The butterfly takes off, beats its wings twice and glides onto the logo.
  .wait(0.25)
  .span('land', 1.05)
  .wait(0.15)
  // A touch slower than the flight, per Patrick on October 7.
  .span('open', 0.95)
  // Once the window has settled, Mason's profile arrives the way the app routes:
  // its blocks rise in one after another, and the chart's lines draw through
  // its points once they're in.
  .span('arrive', ENTER_SECONDS, { at: 'open.end+0.1' })
  .span('chart', 1.0, { at: 'arrive+0.3' })
  .wait(2.0)
  // The hand reaches for the mouse: back out to the client list.
  .move('profile-parent', { id: 'toList', duration: 1.1, arc: 0.04, anchor: { x: 0.4, y: 0.6 } })
  .wait(0.3)
  .click('profile-parent', { id: 'openList' })
  .span('list', ENTER_SECONDS, { at: 'openList.end' })
  .wait(1.3)
  // Then Inbox: the active background glides down the rail.
  .move('rail-inbox', { id: 'toInbox', duration: 0.85, arc: -0.04, anchor: { x: 0.42, y: 0.58 } })
  .wait(0.3)
  .click('rail-inbox', { id: 'openInbox' })
  .span('pill', 0.5, { at: 'openInbox.end' })
  .span('inbox', ENTER_SECONDS, { at: 'openInbox.end' })
  .span('quiet', 0.3, { at: 'pill.end-0.1' })
  .wait(0.3)
  .move('aside', { id: 'toAside', duration: 0.7, ease: smooth, arc: 0.04 })
  .wait(1.8)
  // Loop: the window folds back into its sky field, the app returns to where
  // it opened, and the butterfly lifts back to the Sun field. The hidden
  // pointer goes back to where it starts.
  .span('fold', 0.95)
  // The lift ends just after the window settles in its field, as before the fold slowed down.
  .span('lift', 0.55, { at: 'fold+0.5' })
  .move('rest', { at: 'fold', duration: 0.85, ease: smooth, arc: 0 })
  .wait(0.35)
  .build();

/**
 * The pointer shows only while the hand is on the mouse: it fades in as it
 * sets out for the crumb and out once it has stepped off the rail.
 */
export function cursorOpacity(s: Script, t: number) {
  const fadeIn = clamp01((t - s.time('toList')) / 0.15);
  const fadeOut = clamp01((t - s.time('toAside') - 0.9) / 0.3);
  return fadeIn * (1 - fadeOut);
}

export const shots: Shots = {
  wide: { rect: { x: WINDOW.x, y: WINDOW.y, width: WINDOW.width, height: WINDOW.height }, pad: 32 },
};
