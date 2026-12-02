import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'ProjectCard',
  figma: { node: '18:419' },
  purpose: "One project link around a 4:3 media card, holding the project's hero, with the project's name under it in body type and a short line of info in mono, such as the role and year, under that. Hover and keyboard focus lift the hero and bring in an up-right arrow beside the name; touch never shows the arrow. A press dips the card.",
  use: ['Select work on the home page', 'A name that identifies the project at rest, at every size'],
  avoid: ['Playback controls or other links inside the card; it is one link', 'Media that needs to be read; thumbnail motion is decorative'],
  behaviors: ['Action'],
  uses: ['MediaFrame', 'Icon'],
};
