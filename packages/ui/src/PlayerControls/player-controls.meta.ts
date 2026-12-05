import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'PlayerControls',
  figma: { node: '18:85' },
  purpose: 'The pill over a playing demo, and its play and pause button. Hidden at rest; demo hover or keyboard focus shows the pause icon with the time left. Paused keeps Play showing, and a tap on a phone shows it for a few seconds. While the scene is on its way and the demo\'s still is showing, PlayerControlsLoading shows at rest after the loading delay: only the time the demo will open on (9s, as the playing pill writes it), with an arc going round the pill\'s outline. It is no button, and with reduced motion the outline holds the arc\'s colour.',
  use: ['Over a highlight demo or clip, through DemoPlayback and VideoPlayback', 'PlayerControlsLoading: over the still of a demo that is loading, through DemoPlayback'],
  avoid: ['Inside a ProjectCard; card demos are decorative and the card is one link'],
  behaviors: ['reveal on host hover', 'touch-target', 'loadingReveal', 'outlineArc'],
};
