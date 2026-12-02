import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'ExperienceRow',
  figma: { node: '47:346' },
  purpose: 'One job as a disclosure: company, role and dates, opening to a few lines of outcomes.',
  use: ['The Experience list on the home page; chevrons always visible', 'Rows that open independently'],
  avoid: ['Links or buttons inside the row heading; the whole heading is the trigger', 'Long case-study text; link to a project page'],
  behaviors: ['disclosure'],
  uses: ['_ExperienceIndicator'],
};
