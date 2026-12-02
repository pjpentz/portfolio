import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'Highlight',
  figma: { node: '24:251' },
  purpose: 'One project highlight: a title over its 4:3 media, usually a coded demo with player controls.',
  use: ['Under the Highlights heading, one per outcome'],
  avoid: ['Media without a title; the title says what the demo shows'],
  behaviors: [],
  uses: ['MediaFrame', 'PlayerControls'],
};
