import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'HomeHero',
  figma: { node: '24:273' },
  purpose: 'The home headline, a primary statement and a muted one, followed by the display controls. Its type can be plucked: the pointer presses each line aside and it rings back, tight with music off. With music on the last words become "play with", a light in the music\'s colour sweeps across once, each line sounds a note, and palms drawn in small crosses sway behind it with the music.',
  use: ['Once, at the top of the home page'],
  avoid: ['Project pages: use ProjectIntro', 'More than one per page: the pluck and its sounds belong to the home headline'],
  behaviors: [],
  uses: ['DisplayControls'],
};
