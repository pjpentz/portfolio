import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'SiteFooter',
  figma: { node: '24:267' },
  purpose: 'The page footer: a muted credit line and IconButtons to the code, the Figma file and the design system.',
  use: ['At the end of every page, after main'],
  avoid: ['Primary contact actions; LinkedIn lives in the header and About'],
  behaviors: [],
  uses: ['IconButton'],
};
