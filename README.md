# Patrick Pentz's portfolio

I'm Patrick Pentz, a senior product designer. This is the code behind my portfolio site.

I designed and built it with AI coding agents, in Figma and in code. The design system runs from Figma into code, so the two stay in step. The demos on the case study pages aren't videos. They're React recreations of each product's UI, played by a small engine with a scripted cursor and camera.

## What's here

| Path | What |
|---|---|
| `apps/site` | The site. React Router, with every page prerendered to static HTML. |
| `packages/tokens` | Design tokens generated from Figma: CSS variables, `.type-*` classes and fonts. Motion tokens are written in code, in `src/motion.ts`. |
| `packages/ui` | The site's components, named like their Figma components, with the display settings and shared behaviors. |
| `packages/demo-engine` | The demo engine: a timeline, cursor and camera with no framework, plus a thin React layer. |
| `products/*` | One package per product with its UI, icons and colors, shared by that product's demos. |
| `scenes/*` | One package per demo: its timeline, camera and the UI only it uses. |
| `apps/studio` | The tool I use to build and check the demos, with the design system viewer. It isn't part of the site. |
| `tools` | Scripts for the token pipeline, the literal-value check, a static server for the build and demo recording work. |
| `content` | Page copy, project data and media, kept apart from the components. |
| `.claude` | The agents' skills and rules. AGENTS.md is where the agents start. |

Project notes and source material aren't included.

## Run it

Needs Node 22.22 or later, which React Router 8 requires, and pnpm 10. On an older Node, `pnpm install` stops and names the version it wants.

```sh
pnpm install
pnpm site        # http://127.0.0.1:5190
pnpm studio      # http://127.0.0.1:5180
pnpm test
pnpm typecheck
pnpm build
pnpm serve       # the built site, served like a static host, http://127.0.0.1:5191
pnpm serve --host  # the same, also on your network, to open on a phone
```

## Docs

| Doc | For |
|---|---|
| [Studio and design system](docs/studio-and-design-system.md) | Opening the studio, reading the design system viewer, changing a token in Figma |
| [Design system audit](docs/design-system-audit.md) and [implementation](docs/design-system-implementation.md) | The review of the Figma file before the components were built, and what was built from it |
| [Coded product demos](docs/coded-product-demos.md) | How the demos are made, and the skill that makes them |

## Using a scene in a site

Any React host works. Packages export TypeScript source, so a Vite app imports them directly. Next.js would need them listed in `transpilePackages`.

```tsx
import { DemoPlayer } from '@portfolio/demo-engine/react';
import '@portfolio/demo-engine/player.css';
import { gummygrabCapture } from '@portfolio/scene-gummygrab-capture';

<DemoPlayer scene={gummygrabCapture} theme={theme} />
```

The scene and the product packages it uses import their own CSS, fonts and the shared look from `look.css`. Override `--demo-card` on `.demo-stage` to use the host's card background.

## Rights

The code is here to read and learn from. The case studies, images, writing and product recreations aren't licensed for reuse.
