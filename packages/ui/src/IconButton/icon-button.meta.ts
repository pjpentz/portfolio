import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'IconButton',
  figma: { node: '97:1201' },
  purpose: 'A 28px icon-only action, as a link or a button, with an accessible name and a Tooltip.',
  use: ['Compact rows of well-known destinations, such as the footer’s GitHub, Figma and design system links'],
  avoid: ['Actions whose icon alone is unclear: use Button with a label', 'Display settings: use DisplayControl'],
  behaviors: ['Action', 'pressable', 'useTooltip'],
  uses: ['Icon', 'Tooltip'],
};
