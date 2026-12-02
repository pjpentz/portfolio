import type { ComponentMeta } from '../meta.ts';

/**
 * Not in manifest.ts: Patrick keeps Music out of the design system docs for now
 * (October 21, 2026), so the viewer doesn't list it.
 */
export const meta: ComponentMeta = {
  name: 'MusicControl',
  figma: null,
  purpose: "Music, the third display control: one button with a note that plays and pauses the site's playlist of recorded songs. While music plays, the pause sits in a sun that rises on a horizon and moves with the music, in the colour of the project in view.",
  use: ['In DisplayControls (place "hero"), DisplayRail and the site menu (place "rail")', 'With the playlist set on the music engine as Lo-fi (music.setLibrary); without one, it plays the Lo-fi synth'],
  avoid: ['Starting music from anything but its button', "Two on screen at once, except while the hero's sun hands off to the rail: the rail waits while the hero's controls are in view"],
  behaviors: ['useTooltip'],
  uses: ['Icon', 'Tooltip'],
};
