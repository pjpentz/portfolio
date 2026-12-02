import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'Icon',
  figma: { node: '15:16' },
  purpose: 'The Figma icons, drawn in currentColor so the parent sets the icon color token.',
  use: ['Inside a Button, IconButton or DisplayControl', 'Beside a label, colored with a color/icon/* token on the parent'],
  avoid: ['As the only content of a link or button without an accessible name', 'Resized past 16px; the shapes are drawn for that box'],
  behaviors: [],
};
