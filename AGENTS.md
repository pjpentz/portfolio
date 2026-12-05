# AGENTS.md

## Project

Patrick Pentz's new portfolio. The site is a craft object: code, layout, performance, theming and motion should be as considered as the work it shows. It is quiet at rest and comes alive on interaction. The repo also shows the design system behind it, from Figma into code, built so agents can work inside it. It holds the token pipeline, the portfolio components, the site, the coded product-demo system and the studio; see `docs/architecture.md`.

## Commands

| Task | Command |
|---|---|
| Install | `pnpm install` |
| Site | `pnpm site` (http://127.0.0.1:5190) |
| Studio | `pnpm studio` (http://127.0.0.1:5180) |
| Type check | `pnpm typecheck` (also fails on stale generated tokens and on literal values in portfolio UI) |
| Literal-value check alone | `pnpm check:css` |
| Sync tokens from Figma | The `sync-tokens` skill (`.claude/skills/sync-tokens/`) |
| Regenerate tokens | `pnpm tokens` |
| Build | `pnpm build` |
| Serve the build like a static host | `pnpm serve` (http://127.0.0.1:5191; add `--host` to open it on a phone) |
| Codex review against the rubric | `pnpm review --dir <worktree> --brief <file>` (the `review-loop` skill has the loop) |
| A second opinion from Neon 4, through Antigravity | `agy -p "$(cat <prompt>)" --model gemini-4-neon-high --sandbox --print-timeout 0`; the `review-loop` skill has the steps |
| Import FocuSee logs | `node tools/focusee-import.ts <project.focusee> <out.json>` |
| Frame sheets | `node tools/frames.ts <video> <outDir> [reference.json]` |
| Capture what a page shows until its demos' code loads: the heroes' image stills, and the coded stills' canvases and fonts | `node tools/demo-stills.ts` with `pnpm studio` running; again whenever a demo's opening frame or text changes, or a page gains or loses a demo |
| Update the loading pills' times when the build says a scene's length, start or controls corner changed | `pnpm demo-timing` |
| Measure page loads on throttled connections | `node tools/perf-check.ts` after `pnpm build`; its header lists the options |
| Make the Archive list's thumbnails, again whenever a project's lead image or `thumbnail` changes | `node tools/archive-thumbs.ts` |
| Export a scene's screenshots as AVIF | `node tools/images.ts <manifest.json>`, for example `scenes/gummygrab-board/images.json` |
| Sync Saywave's overlay and visualizer code into `products/saywave` | `node tools/saywave-sync.ts <saywave repo>` (see `products/saywave/README.md`) |
| Ship the music: trim, encode and list each channel's tracks | `node tools/music-ship.ts` (its `SHIP` list says which takes) |
| Read positions and icon strokes from a recording | `node tools/ink.ts <video> --t <seconds> spans …` or `runs …` (see the file's header) |

## Where to look

| Task | Read first |
|---|---|
| What's next and what Patrick decided | `docs/progress.md` |
| What's planned, Patrick's checkpoints, the definition of done | `docs/roadmap.md` |
| Source material outside the repo: Figma files, canvases, side-project repos, photos | `docs/context/references.md` |
| Who does the work, and on which model | "How the work runs" in `docs/roadmap.md`, and `builder` in `.claude/agents/` |
| Any words a visitor reads: page copy, highlight labels, demo sample copy, alt text | `docs/context/copy-guide.md`, which builds on Patrick's voice guide. |
| Site work, a new package or dependency, anything site-wide | `docs/architecture.md`, including its open decisions |
| Routes, page layout, prerendering | `apps/site` |
| Theme | `packages/ui/src/settings` |
| Music, the third display control | `packages/ui/src/MusicControl`, the engine in `packages/ui/src/music`, the studio's `?view=music` |
| Page copy, project data, the portrait | `content/` (start at its README) |
| A demo on a site page | `apps/site/app/demos.ts`, then `packages/ui/src/demo` |
| A demo's coded still, loading pill or breathing frame, or what to rerun after changing a demo | "On the site" in the `coded-product-demo` skill, then "Slow connections" in `docs/architecture.md` |
| New or revised demo scene | The `coded-product-demo` skill (`.claude/skills/coded-product-demo/`), then `scenes/gummygrab-capture` as the reference scene |
| A product's UI: components, icons, colors | `products/<product>`, for example `products/gummygrab` |
| Portfolio colors, type, spacing, layout, shadows | `packages/tokens` (generated from Figma); see them at `pnpm studio` → Design system (`?view=system`). Patrick's guide: `docs/studio-and-design-system.md` |
| Engine behavior | `packages/demo-engine/src/core/*` |
| A scene's intent and timing | `scenes/<id>/spec.md` |
| Audience, positioning, page behavior, project content | `docs/context/` (start at its README). `docs/archive/` is history, not direction. |

## Rules

| Area | Rule |
|---|---|
| Scenes | Real size: one world pixel is one UI pixel. Camera shots set framing; `scale: 1` is 100% UI. One 4:3 card and one set of shots at every size, phone to full screen. On large cards UI stops at true size; only close shots with their own `scale` go past it. |
| Motion in demos | Every scene state derives from time. No timers, CSS transitions, Motion or event chains inside a World. |
| Motion on the site | CSS transitions for simple state changes. Motion for springs, pointer-following and gestures: import from `motion/react`, never `framer-motion`. Animate transform, opacity and filter only. Every animation has a reduced-motion version. Durations, easings and springs come from `packages/tokens/src/motion.ts`: `--motion-*` variables in CSS, `motionTokens`, `seconds()` and `spring()` in code. |
| Product components | Product UI lives in `products/<product>` and is props-only: no timeline, `useDemo` or state inside. Scenes derive its props in `state.ts`. Keep `target()` names stable; scripts aim at them. |
| Portfolio components | Live in `packages/ui`, named exactly like the Figma component. One folder each: `Name.tsx`, `name.css`, `name.meta.ts`. Repeated interaction effects are shared behaviors, not copied code. |
| Clicks | Focus changes on mouse down, actions on mouse up. Every click must show "on <target>" in the studio. |
| Evidence | Prefer recorder logs over frame reading. Record observed timing and deliberate changes separately in `spec.md`. |
| Product repos | GummyGrab, Saywave and other product sources are read-only. |
| Portability | The engine, products, scenes and `light-field` must not import a web framework or Motion. React is their only runtime dependency. |
| TypeScript | Strict. No `any`. |
| Tokens | Figma is the source of portfolio token values. Never edit `packages/tokens/figma.json`, `src/tokens.css` or `src/tokens.ts` by hand; change Figma and run `sync-tokens`. Motion tokens are the exception: edit `src/motion.ts`, then `pnpm tokens`. Portfolio UI uses the tokens' CSS variables and `.type-*` classes, not literal values; `pnpm check:css` names the token to use. |
| Spacing | Portfolio UI uses the spacing scale 2, 4, 8, 12, 16, 24, 32, 48, 64, 96, 128 (12 only inside small components: button padding, control gaps, card radius). Product replicas keep the product's own values. |
| Accessibility | Stages expose one image label; worlds are aria-hidden and contain no focusable elements. Keep keyboard controls, visible focus and reduced-motion fallbacks. Custom cursors never hide focus or run on touch. Every hover effect has a touch version or deliberately none. |
| Reviews | Work passes a Codex review against `docs/review-rubric.md` before it merges and before each checkpoint. Patrick's direction wins over a finding that contradicts it. |
| QA reports | Give Patrick a short, plain-language summary in chat explaining each issue and what matters first. Keep severity, file locations, reproduction steps, suggested fixes and acceptance tests in a temporary Markdown report for the fixing agent. Distinguish confirmed defects from changed requirements and unfinished content. |
| Writing | Run docs, specs and skill prose through the `unslop` skill, including edits to existing docs. |
