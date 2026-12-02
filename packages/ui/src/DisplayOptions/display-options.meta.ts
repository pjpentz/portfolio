import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'DisplayOptions',
  figma: null,
  purpose: "Theme, Typeface and Music in the site menu, each choice named: Theme and Typeface as segmented controls, Light, Dark or System with icons and the typefaces in their own type, and Music as a Play or Pause button.",
  use: ['In the site menu, inside a DisplaySettingsProvider'],
  avoid: ['The home hero and the rail, which keep their single buttons'],
  behaviors: ['DisplaySettings'],
  uses: ['Button', 'Icon'],
};
