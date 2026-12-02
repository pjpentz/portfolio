import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'ProjectIntro',
  figma: { node: '24:213' },
  purpose: 'The top of a project page: breadcrumbs, the h1 title, the summary, facts and links to the live product.',
  use: ['Once per project page, inside ProjectHero', 'One or two outline links to outside pages; each stretches to show the external-link icon on hover and focus, and they wrap when space runs out'],
  avoid: ['Links that go nowhere yet; leave them out until they have an address'],
  behaviors: ['useStretch'],
  uses: ['Breadcrumbs', 'MetadataItem', 'Button'],
};
