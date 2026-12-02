import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'DisplayRail',
  figma: { node: '403:2178' },
  purpose: "Theme, Typeface and Music from anywhere on the site from 1024 px: three icon buttons stacked in the bottom left corner, tooltips to the right; narrower, the site menu holds them. It waits while the home hero's controls are on screen, and on narrower pages also at the top of the page; once the visitor scrolls down it stays while they read.",
  use: ['Once, in the root layout, after the header', 'Inside a DisplaySettingsProvider'],
  avoid: ['A second set beside the home hero; it hides itself there'],
  behaviors: ['DisplaySettings', 'useChrome', 'useTooltip'],
  uses: ['IconButton', 'MusicControl'],
};
