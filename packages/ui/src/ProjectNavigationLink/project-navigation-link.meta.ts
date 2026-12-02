import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'ProjectNavigationLink',
  figma: { node: '20:446' },
  purpose: 'One side of the previous/next project navigation: a label over the destination’s name.',
  use: ['Inside ProjectPagination', 'At either end of the list, "Back to" over "All work" with an up arrow, so the way home never reads as another project'],
  avoid: ['Numbered pagination; this names the next destination', 'A name that wraps on a phone; give it a `shortTitle`'],
  behaviors: ['Action'],
};
