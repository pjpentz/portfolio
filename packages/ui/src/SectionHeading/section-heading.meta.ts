import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'SectionHeading',
  figma: { node: '18:48' },
  purpose: 'The title and divider that open a page section, with an optional count or duration.',
  use: ['Select work, About, Experience, Highlights and Story', 'Pass an id and point the section’s aria-labelledby at it'],
  avoid: ['Headings inside a section; use the type styles directly'],
  behaviors: [],
};
