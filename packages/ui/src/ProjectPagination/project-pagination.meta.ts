import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'ProjectPagination',
  figma: { node: '24:293' },
  purpose: 'The end of a project page: a divider, then the previous and next project links.',
  use: ['Last in the Story column of every project page'],
  avoid: ['More than two links'],
  behaviors: [],
  uses: ['ProjectNavigationLink'],
};
