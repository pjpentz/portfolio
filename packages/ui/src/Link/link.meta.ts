import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'Link',
  figma: { node: '400:2083' },
  purpose: 'A text link with an optional leading icon: secondary at rest, darker and underlined on hover or a press.',
  use: [
    'Destinations that need no frame, such as Resume and LinkedIn in the header and About',
    'newTab for a link that leaves the site; screen readers hear it, with no trailing icon',
  ],
  avoid: [
    'Commands: use Button without href',
    'Links inside running text; Link sets its own type',
    'The trail at the top of a page: use Breadcrumbs',
  ],
  behaviors: ['Action', 'touch-target'],
  uses: ['Icon'],
};
