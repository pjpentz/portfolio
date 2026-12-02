import type { ComponentMeta } from '../meta.ts';

export const meta: ComponentMeta = {
  name: 'SiteMenu',
  figma: { node: '400:2094' },
  purpose: "The header's menu below 1024 px: a button with three lines that opens a side sheet with the resume, LinkedIn, Theme, Typeface and Music, and Music's button beside it once music has played.",
  use: ["In SiteHeader's menu slot"],
  avoid: ['From 1024 up, where the header has Resume and LinkedIn and the display rail sits in the corner'],
  behaviors: ['useSurface', 'useTooltip'],
  uses: ['IconButton', 'SidePanel', 'DisplayOptions', 'MusicControl', 'Icon'],
};
