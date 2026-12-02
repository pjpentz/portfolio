import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'AfterHoursRoom',
  // Designed on the Side Rooms canvas and in code on October 8, 2026; drawn in Figma on December 1, 2026.
  figma: { node: '405:2331' },
  purpose: 'The dark room below the footer, revealed as the page lifts away: line-drawn objects on a shelf that lead to the After hours rooms. Each has three small hover scenes and plays the next one each time: the archive box gathers a cobweb with a small red spider, the slot machine pays out a coin, flickers its sign on or hits a jackpot, and the camera closes its aperture, catches a glint or turns its focus ring. On a room’s own page that room is selected.',
  use: ['Once, after SiteFooter, on the home page, the last project and each room’s page, with `current` set on a room’s page'],
  avoid: ['Inside page content; it closes the page'],
  behaviors: ['Action'],
  uses: [],
};
