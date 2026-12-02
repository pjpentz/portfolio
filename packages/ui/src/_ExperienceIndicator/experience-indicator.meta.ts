import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: '_ExperienceIndicator',
  figma: { node: '97:2892' },
  purpose: 'Private to ExperienceRow: the decorative chevron that follows the row’s expanded state.',
  use: ['Only inside ExperienceRow'],
  avoid: ['Its own click handler or focus stop; the row’s trigger owns both'],
  behaviors: [],
  uses: ['Icon'],
};
