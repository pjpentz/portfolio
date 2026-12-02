import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'Tooltip',
  figma: { node: '97:2862' },
  purpose: 'A supplemental label for an icon action, shown on mouse hover and keyboard focus.',
  use: ['Inside IconButton and DisplayControl, driven by useTooltip()', 'Short labels that repeat the control’s accessible name'],
  avoid: [
    'Information that exists only in the tooltip; touch has no tooltip',
    'Interactive content; a tooltip never takes focus',
  ],
  behaviors: ['useTooltip'],
};
