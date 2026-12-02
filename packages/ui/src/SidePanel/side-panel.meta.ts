import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'SidePanel',
  figma: null,
  purpose: 'A side sheet: a panel that slides in from the right over the page, under a soft scrim, with its title and Close at the top. The site menu opens in one.',
  use: ['Opened from a header button, with that button as its trigger'],
  avoid: ['Anything a visitor needs while reading; the page is inert while it is open'],
  behaviors: ['useSurface', 'usePresence'],
  uses: ['IconButton'],
};
