import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'PlayerControls',
  figma: { node: '18:85' },
  purpose: 'The pill over a playing demo, and its play and pause button. Hidden at rest; demo hover or keyboard focus shows the pause icon with the time left. Paused keeps Play showing, and a tap on a phone shows it for a few seconds.',
  use: ['Over a highlight demo or clip, through DemoPlayback and VideoPlayback'],
  avoid: ['Inside a ProjectCard; card demos are decorative and the card is one link'],
  behaviors: ['reveal on host hover', 'touch-target'],
};
