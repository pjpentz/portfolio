import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'Button',
  figma: { node: '18:34' },
  purpose: 'A text action with an optional leading icon, as a link (href) or a button.',
  use: [
    'Ghost/Compact for quiet actions in a row of controls',
    'Outline/Regular for standalone actions such as Get Extension or the resume page\'s Download PDF',
    'href for destinations; onClick without href for commands',
    'trailingIcon when a button should say where it leads on hover, such as an external-link arrow: the button stretches to take it',
  ],
  avoid: [
    'Icon-only actions: use IconButton, which owns an accessible name and a Tooltip',
    'Display settings: use DisplayControl',
    'Destinations that need no frame, such as Resume and LinkedIn in the header and About: use Link',
    'A second link inside a ProjectCard; the card is already the link',
  ],
  behaviors: ['Action', 'pressable', 'useStretch'],
  uses: ['Icon'],
};
