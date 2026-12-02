import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'SiteHeader',
  figma: { node: '400:2109' },
  purpose: 'The top bar of every page: the pj.pentz wordmark linking home, then the Resume and LinkedIn links, and below 1024 px the site menu in their place. Pure at the top of the page; it slides away while a visitor reads down and comes back, frosted, as they scroll up.',
  use: ['At the top of every page, full width'],
  avoid: ['Page-specific actions; put those in the page content'],
  behaviors: ['Action', 'useChrome'],
  uses: ['Link'],
};
