import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'Breadcrumbs',
  figma: { node: '20:178' },
  purpose: 'The trail at the top of a page: each page above it, from Home down, as a link, then the current page.',
  use: ['Inside ProjectIntro and PageIntro, above the title', 'Home / Archive / project on an Archive project, so a visitor can get home in one step'],
  avoid: ['Trails deeper than Home and one section; the Archive is the site\'s only second level'],
  behaviors: ['Action'],
};
