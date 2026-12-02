import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'DisplayControl',
  figma: { node: '18:344' },
  purpose: 'A 64 × 40 button that changes one display setting, with an icon, a drawn icon or short text. It takes the shared outline hover, like Button.',
  use: ['Inside DisplayControls, for the theme and the typeface'],
  avoid: ['Ordinary actions or links: use Button or IconButton', 'Showing which value is selected; the label announces it'],
  behaviors: ['pressable', 'useTooltip'],
  uses: ['Icon', 'Tooltip'],
};
