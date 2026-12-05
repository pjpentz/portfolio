import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'PageProgress',
  figma: null,
  purpose: 'A 2px bar along the top of the window while a page change is slow to arrive, so a click on a slow connection shows it landed. Nothing shows for the first 350 ms.',
  use: ['Once, at the root of the site, fed by the router: pending while a navigation is loading'],
  avoid: ['Loading inside a page, such as a demo or an image: each card has its own loading state', 'Announcing it: the new page\'s heading takes focus as it arrives'],
  behaviors: [],
};
