import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'DisplayControls',
  figma: { node: '18:349' },
  purpose: "The theme, typeface and music controls under the home headline. Theme and typeface are wired to the display settings; Music plays four channels of recorded music and opens into a small player while it plays. Figma's third control, Mood, waits in the lab.",
  use: ['Once per page, in HomeHero', 'Inside a DisplaySettingsProvider'],
  avoid: ['More than one instance on a page; the typeface status message would repeat', 'Anywhere but the home hero: DisplayRail offers the same settings on every page'],
  behaviors: ['DisplaySettings'],
  uses: ['DisplayControl', 'MusicControl'],
};
