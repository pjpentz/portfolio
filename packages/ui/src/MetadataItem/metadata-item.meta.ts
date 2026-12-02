import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'MetadataItem',
  figma: { node: '18:51' },
  purpose: 'A muted label over a mono value, for facts such as role and year.',
  use: ['In the ProjectIntro details, inside a <dl>'],
  avoid: ['Sentences; values are a few words'],
  behaviors: [],
};
