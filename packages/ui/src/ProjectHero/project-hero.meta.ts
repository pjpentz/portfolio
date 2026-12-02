import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'ProjectHero',
  figma: { node: '24:308' },
  purpose: 'The project intro above a large 4:3 media frame, centered. Project pages use the wide width, so the media\'s edges line up with the title and metadata.',
  use: ['Once, at the top of a project page'],
  avoid: ['Links or controls in the hero media; it is not clickable'],
  behaviors: [],
  uses: ['ProjectIntro', 'MediaFrame'],
};
