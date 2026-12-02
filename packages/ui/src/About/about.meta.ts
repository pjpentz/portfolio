import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'About',
  figma: { node: '24:505' },
  purpose: "The home bio: portrait, three short lines, and the Resume and LinkedIn links, each on a bio line's baseline. Hovering the portrait pulls the next of a few personal photos into focus, an Easter egg; at night the portrait is a darker edit.",
  use: ['Once on the home page, after Select work'],
  avoid: ['Long-form biography; that belongs in the resume and the Markdown profile'],
  behaviors: [],
  uses: ['SectionHeading', 'Link'],
};
