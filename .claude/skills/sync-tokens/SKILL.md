---
name: sync-tokens
description: Pull Patrick's portfolio design tokens (Figma variables, text styles and effect styles) from Figma into packages/tokens, regenerating tokens.css and tokens.ts. Use when Patrick says they changed colors, type, spacing, layout or shadows in Figma, asks to sync, pull or update tokens or the design system, or when code and Figma disagree on a token value.
---

# Sync tokens from Figma

Figma is the only place token values are edited. Code gets them through this pull; nobody edits `packages/tokens/figma.json`, `src/tokens.css` or `src/tokens.ts` by hand.

```
Figma variables + styles ──figma-export.js──▶ figma.json ──tools/tokens.ts──▶ tokens.css + tokens.ts ──▶ site, studio System page
```

The file is `iipnETDrCJcyuCbHCO3yN9` ("My design portfolio").

## Steps

1. **Export.** Read `packages/tokens/figma-export.js` and pass its full text, unchanged, as `code` to the Figma MCP `use_figma` tool with that file key. It only reads. It returns one JSON string.
2. **Save.** Write the returned string, exactly as returned, to the scratchpad as `figma-export.json`. If the result was cut off (it ends mid-JSON), stop and say so; don't patch it by hand. The export is about 17 KB of a 20 KB limit, so a large Figma change can hit this. In that case, split the script's return into variables and styles across two calls and merge them.
3. **Generate.** Run `node tools/tokens.ts <scratchpad>/figma-export.json`. It compares the export with the previous `packages/tokens/figma.json`, records the differences in `packages/tokens/last-sync.json` (the studio's design system view marks them with a dot), saves the new snapshot and regenerates `src/tokens.css` and `src/tokens.ts`. It prints the changes.
4. **Check.** Run `pnpm typecheck`. A token that was renamed or deleted in Figma breaks the code that used it. That's intended: fix the code, or ask Patrick if the rename was deliberate.
5. **Report.** Use the changes the generator printed (and `git diff packages/tokens/figma.json` if you need more), then tell Patrick in plain words what changed ("text/muted is now gray/500 in Dark", "added layout/width/media"). Pass on any generator warnings, such as a variable missing WEB code syntax. Point Patrick to `pnpm studio` → Design system (`?view=system`) to see the result.

Don't commit unless asked.

## When the generator needs a change

`tools/tokens.ts` holds only what Figma can't express:

| Figma side | Code side, in `tools/tokens.ts` |
|---|---|
| A new variable collection, or a new mode | `MODES`: which `data-*` attribute and media query the mode maps to. The first listed mode is the `:root` default. |
| A new font family | `FALLBACKS`: the web font name and system fallbacks. Add the `@fontsource-variable/*` package to `packages/tokens` and import it in `src/fonts.css`. When Fontsource has no package, put the font file and its license in `packages/tokens/fonts` and declare it in `src/fonts.css`, as Inter Display and Geist Serif are. |
| A new breakpoint | `MODES.Layout` media queries and `BREAKPOINTS`. |

The generator warns about each of these instead of guessing silently.

## Naming

Every Figma variable should have WEB code syntax `var(--path-as-kebab)`, for example `color/text/primary` → `var(--color-text-primary)`, so Figma inspect and code show the same name. The generator falls back to the kebab path and warns when code syntax is missing or doesn't match the path. Motion is not in Figma; it lives in code.
