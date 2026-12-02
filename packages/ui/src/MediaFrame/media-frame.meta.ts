import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'MediaFrame',
  figma: { node: '18:130' },
  purpose: 'The card-colored frame that holds a still image or a coded demo at a fixed ratio, with a 1px inner border in the card color so zoomed or full-bleed media keeps an edge.',
  use: ['4:3 for every coded demo, at every size', '8:3 for wide stills and ordinary video'],
  avoid: ['Stretching a coded demo to 8:3; the engine frames 4:3'],
  behaviors: [],
};
