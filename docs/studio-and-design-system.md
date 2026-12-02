# Studio and design system

A quick reference for reopening the studio, viewing the design system and getting Figma changes into code.

For component contracts and the checked Figma examples, read the [design system implementation record](design-system-implementation.md).

## Open it

**In the Claude app:** ask Claude to "open the studio". It starts the app and shows it in the browser pane next to the chat. If the pane is hidden, use the browser toggle in the app's toolbar.

**In your own browser:** in a terminal, in this project folder:

```bash
pnpm studio
```

Then go to <http://127.0.0.1:5180>. The app runs only while that command is running; press Ctrl+C to stop it.

## What's in it

The left-hand navigation has a part for each tool.

| Part | What it's for | Link |
|---|---|---|
| **Demo studio** | Scrubbing, timing and checking each coded product demo frame by frame, next to the original recording. Each scene is listed under it. | `?scene=gummygrab-capture` |
| **Design system** | Every Figma variable, text style and effect style as it exists in code, the motion tokens, then the portfolio components, live. Links jump to each foundation, each component group and Primitives; the one you're reading is highlighted. | `?view=system` |
| **Music** | The site's Music control live, and every state of it side by side. | `?view=music` |

### Reading the design system

It shows as little as possible until you ask for more:

1. **Look.** Each section shows what the tokens look like in the selected theme. Foundations run Color, Typography, Spacing, Layout, Shape, Elevation and Motion. The inspector compares colors and shadows in Light and Dark side by side.
2. **Hover** (or Tab to) anything for its Figma name, CSS name and current value.
3. **Click** it for the full story in a panel on the right: every mode's value, what it points to, which variables and styles use it, and its CSS, TypeScript and Figma names to copy. It docks beside the page on wide screens and opens as a modal on narrower screens. Escape closes it and returns focus to the token.
4. **Table view** swaps the visuals for full tables when you want to scan everything. Components and icons stay as tiles.

In the studio, a dot marks anything the last `/sync-tokens` changed, and the line under the title names those changes. The site's page shows only the date of the last sync.

Motion has no Figma variables, so its section reads `packages/tokens/src/motion.ts`. It leaves out tokens marked "Lab" and the headline's string tuning. Durations with a `timing`, the gaps in a stagger, sit in their own group under the duration scale. Springs show once one ships; After hours' pointer light uses `roomFollow`, and the rest are the lab's.

### Components

Components shows only what pages reuse, drawn as tiles like the tokens: States (the shared hover, pressed and focus treatment, and the stretch), Controls (Tooltip among them), Navigation and Icons. Each tile is the real component in one variant or state. The states are drawn at rest by `data-state` in `pressable.css`, with the same rules a pointer triggers. Hover a tile for the code that draws it. Click it to open the inspector: a live preview in light and dark, what the component is for, when to use it and when not to, what it's built on, and its import. Site patterns, content blocks and internal pieces stay off the page; the site shows them (Patrick, October 10, 2026). Which tiles show is set in `packages/system-viewer/src/system/components.tsx`. The words come from each component's meta file.

### View controls

The design system is a page of its own: its navigation lists only its sections, with no link into the demo studio, so it can be shared later. The **pj.pentz** logo takes you back to the studio home. The view controls are the row of icons under the logo; hover one for its name. The two switches show what they switch to.

| Icon | Does |
|---|---|
| **Moon / sun** | Switches to Dark or Light. |
| **Aa** | Typeface: Functional, Technical or Editorial. |
| **Table / cards** | Switches between tiles and full tables. |

On phones the navigation is a bar that stays at the top, and the section links open from the menu button at its right end.

Handy links:

| Link | Opens |
|---|---|
| `?view=system&table=1` | Design system as full tables |
| `?view=player&scene=gummygrab-capture` | A demo exactly as visitors will see it |
| `?scene=gummygrab-capture&t=12.5&theme=dark` | A demo paused at 12.5 seconds, in Dark |

## Change a color, font size, spacing value or shadow

1. Change the variable or style in Figma (file: *My design portfolio*).
2. In Claude, type `/sync-tokens` (or say "sync tokens").
3. Refresh the studio. The design system page and the demos now use the new value, and the page marks what changed with a dot.

Claude also tells you what changed. You never edit the code copies by hand.

**What syncs:** variables (Primitives, Color, Typeface, Layout), text styles and effect styles. Every mode syncs, so the Typeface collection's Functional, Technical and Editorial each become a `data-typeface` value the site's Typeface button steps through.
**What doesn't:** frames, components and page templates. Those are designs; they get built in code separately.
**Motion** (durations, easing) lives only in code, not in Figma.

## Where things live

| Thing | Path |
|---|---|
| Snapshot of the Figma variables | `packages/tokens/figma.json` |
| What the last sync changed | `packages/tokens/last-sync.json` |
| Generated CSS variables and `.type-*` classes | `packages/tokens/src/tokens.css` |
| Generated TypeScript tokens | `packages/tokens/src/tokens.ts` |
| Motion tokens, written in code | `packages/tokens/src/motion.ts` |
| Portfolio components, one folder each | `packages/ui/src/<Name>` |
| The component tiles the viewer shows | `packages/system-viewer/src/system/components.tsx` |
| What each component says about itself | its `name.meta.ts`, listed in `packages/ui/src/manifest.ts` |
| Web fonts (Inter, Inter Display, JetBrains Mono, Geist, Geist Mono, Geist Serif) | `packages/tokens/src/fonts.css`, with Inter Display's and Geist Serif's files in `packages/tokens/fonts` |
| The script Claude runs inside Figma | `packages/tokens/figma-export.js` |
| The generator, including which modes map to which breakpoints | `tools/tokens.ts` |
| The sync instructions Claude follows | `.claude/skills/sync-tokens/SKILL.md` |
| The design system viewer, shared by the site's `/design-system` page and the studio | `packages/system-viewer` (`src/System.tsx` and `src/system/`) |
| The studio app | `apps/studio`, which mounts the viewer for its Design system view |
| Shared demo look (card and shadows, colors from tokens) | `packages/demo-engine/src/react/look.css` |

## Naming

A Figma variable `color/text/primary` is `var(--color-text-primary)` in code, and Figma's inspect panel shows that same name. A text style `heading/1` is the class `.type-heading-1`. Effect styles become variables: `shadow/window` is `var(--shadow-window)`.

When you add a variable in Figma, give it WEB code syntax in that form. The sync still works without it but warns.

## If something's off

| Problem | Fix |
|---|---|
| `pnpm studio` says the port is in use | The studio is already running; open the link. Or stop the other one with Ctrl+C in its terminal. |
| `pnpm typecheck` says tokens are out of date | Someone edited a generated file. Run `pnpm tokens` to regenerate from the snapshot, or `/sync-tokens` to pull from Figma. |
| A sync reports an invalid value, duplicate name or circular alias | Fix the named variable or style in Figma and sync again. The generator validates the export before replacing the existing token files. |
| After a sync, typecheck fails elsewhere | A variable was renamed or deleted in Figma and code still uses the old name. Ask Claude to fix the references. |
| A new Figma mode or font doesn't show up | `tools/tokens.ts` needs to know which breakpoint, attribute or font file it maps to. The sync warns about this; ask Claude to add it. |

For code changes, run `pnpm test`, `pnpm typecheck` and `pnpm build`. The tests protect token generation, including invalid exports, alias errors, device mappings and tracking units. Check viewer interactions in the browser too: keyboard menus, inspector focus and dismissal, and the card and table views at phone and desktop widths.
