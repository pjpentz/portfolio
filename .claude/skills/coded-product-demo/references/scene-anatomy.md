# Scene anatomy

Copy the shape of `scenes/gummygrab-capture`, and of `products/gummygrab` for the product UI it shows.

```
scenes/<id>/
  package.json        @portfolio/scene-<id>; exports "." and "./reference/*"
  tsconfig.json       extends ../../tsconfig.base.json
  spec.md
  reference/          reference.mp4, reference.json, reference.ts (recording modes only)
  src/
    index.ts          SceneDefinition; imports look.css and scene.css
    script.ts         world layout constants, timeline, shots
    state.ts          productState(script, t), including each product component's props
    World.tsx         composes product components and scene-only UI
    layout.ts         where every target sits, written by the studio's Save layout; never edit by hand
    scene.css         scene-only styles, both themes
    icons.tsx         scene-only inline SVG icons (currentColor)

products/<product>/
  package.json        @portfolio/ui-<product>; exports "."
  tsconfig.json       extends ../../tsconfig.base.json
  src/
    index.ts          exports components and icons; imports the product's fonts, look.css and CSS
    <Component>.tsx   one file per component, props-only
    icons.tsx         the product's icons (currentColor)
    colors.css        product colors, light and dark
    <component>.css   one file per component
```

Register the scene and its reference in `apps/studio/src/scenes.ts`, add it to the studio's `package.json` dependencies, add any product packages it uses to the scene's own dependencies, then run `pnpm install`.

## Timeline (`script.ts`)

```ts
export const script = timeline()
  .wait(0.12)
  .move('addSection', { duration: 0.42, anchor: { x: 0.63, y: 0.88 } })
  .wait(0.4)
  .click('addSection', { id: 'addSection' })          // down at 0.94, up 0.07s later
  .type('newSection', 'Home', { id: 'typeHome', keys: [0, 0.12, 0.195, 0.315] })
  .key('Enter', { id: 'commitHome' })
  .move('visible', { duration: 1.2 })
  .camera('wide', { at: '>+0.13', duration: 1.1 })    // runs alongside; doesn't advance the sequence
  .span('narrow', 0.1)                                // named interval for scene-specific motion
  .span('pulse', 0.26, { at: 'restore.end+0.22' })
  .build();
```

- Steps without `at` run in sequence. Steps with `at` run alongside and leave the sequence where it was.
- `at` accepts seconds, `'label'`, `'stepId'`, `'stepId.end'`, `'<'` (previous step's start) or `'>'` (its end), each with an optional offset such as `'>+0.13'`.
- Give clicks and typing ids that describe the product action (`checkUrl`, `pick1440`). State reads them by name.
- Move options: `duration`, `anchor` (0..1 inside the target), `arc`, `ease`.
- A drag is a long press with a move inside it, such as `.click('file', { id: 'grab', press: 1.2 }).move('drop', { at: 'grab+0.08', duration: 1.07 })`. The mouse goes up when the click ends. `scenes/gummygrab-board` has one.

## Product state (`state.ts`)

A pure function of time, using the script:

| Query | Meaning |
|---|---|
| `s.started(id, t)` | Mouse down or step start. Use for focus. |
| `s.done(id, t)` | Mouse up or step end. Use for actions. |
| `s.progress(id, t, ease)` | 0..1 through a step, for animated values |
| `s.text(id, t)`, `s.lastKey(id, t)` | Typed text so far; time of the last key, for `caretVisible()` |
| `s.pressed(target, t)` | Button held |

Loop resets belong here too: something like `const fresh = done('reopen') || !started('firstClick')`.

Build each product component's props here, typed with the component's own props type (for example `const popup: PopupProps = { ... }`), so the scene's whole reading of the timeline sits in one file.

## World (`World.tsx`)

- Read `useDemo()`: `t`, `script`, `hovered(name)`, `hoverAmount(name)`, `pressed(name)`, `probing`, `cursor`, `cursorAt(t)`, `rectOf(name)`. `cursor` is the cursor's world point, for UI that follows it, such as a drag image or a marquee. It's null while probing.
- `hoverAmount(name, fadeIn?, fadeOut?)` is 0..1, for hover the product fades rather than switches, such as a chart legend. `cursorAt(t)` gives the cursor at any time, for UI that reacts to where the pointer has been: `mbc-progress` passes its last 0.15 s to the chart, so the tooltip glides between check-ins and fades as the pointer leaves. Both are pure functions of time. `rectOf(name)` is where a target sits now, from the measured layout, for motion between elements sized by their text: the MBC scenes slide a tab underline between measured tabs.
- `hoverTracker(script).at(target, t)` gives hover from the script's moves instead of the measured layout, as `{ on, since }`, for a product whose fades start at the change. A control lights `HOVER_LEAD`, 0.1 s, before a move lands and lets go `HOVER_LAG`, 0.04 s, after the next one starts. `toggleAt(windows, t)` reads a list of windows a scene sets by hand. The Saywave scenes use both.
- Render product components with their props from `state.ts`, and pass `hovered` and `pressed` through, for example `<Popup {...state.popup} hovered={hovered} pressed={pressed} style={{ left, top }} />`.
- `{...target('name', 'pointingHand' | 'iBeam')}` makes an element a cursor target and sets the cursor shape over it. Elements without a cursor show the arrow.
- Put `data-layer="1"` on popovers and `"2"` on menus above them. The topmost layer wins hit-testing and hover.
- Hover is intent-based: while the cursor travels, only the target it's leaving and the one it's heading for report `hovered`. Add `data-modal` to an open menu's target when the cursor may rest near it, so nothing beneath its layer takes hover.
- Use spans and divs, never buttons, inputs or links. The world is aria-hidden and must hold nothing focusable.
- No CSS transitions, animations or timers. Every visual value comes from time.
- Heavy UI with no targets, such as a mock web page, should render nothing while `probing` is true. To measure targets, the engine renders hidden copies of the world at each step. The studio always measures this way. Visitors get the saved `layout.ts`, so their browsers only measure when a scene has no saved layout.
- Place elements in world coordinates at real size. Keep layout constants (window position and width, popup offsets) in `script.ts` so shots and World agree.

## Product components (`products/<product>`)

`products/gummygrab` is the reference: `Popup.tsx`, fed by `scenes/gummygrab-capture/src/state.ts`.

- Components only draw. What they show comes in as props: values, selection, what's being edited, focus, caret phase, and `hovered` and `pressed` as `(target) => boolean`. They never call `useDemo()`, read a script or keep state, so a video, a split shot or a still thumbnail can pose them.
- The World rules above apply inside components too: spans and divs, `target()` on clickable parts, no transitions or timers.
- Target names are the component's API. Every script aims at them, so keep them stable and list them in the component's doc comment.
- A floating component sets its own `data-layer` (a popover is 1, a menu inside it 2). The scene places it through `style` (`left`, `top`).
- Colors are `--<prefix>-*` variables on `.demo-stage` and `.demo-stage[data-theme='dark']` in `colors.css`, so the stage's theme picks the set. Styles use the product's class prefix (GummyGrab's is `.gg-*`) and set `box-sizing` on the component root rather than relying on a scene's reset.
- `index.ts` imports the product's fonts, `look.css` and its CSS, so importing a component is enough.
- Add a state or variant when a video needs it, and check it against the product. Don't draw states no scene shows yet.

## Shots

```ts
const close = { rect, scale: 1.4, align: { x: 1, y: 0 } };   // region that must show, preferred zoom
const wide = { rect: browserRect, pad: 40 };                   // fit the region, up to 100%
export const shots: Shots = { close, wide };                   // one set for every card size
```

One set of shots serves every card size; `shots` may be a function of the stage size, but don't use it for phone-only compositions. A shot's `scale` is the most it zooms. Without one, it fits the region but stops at 100%, so on large cards the UI stays at true size and the card shows more around it. The camera zooms about the point both shots share, so pullbacks read as rising, not panning. At rest it snaps to whole device pixels to keep text sharp.

## Styles (`scene.css`)

- Scope everything under the scene class (for example `.gg-capture`). Theme with `[data-theme='dark']` on that element.
- Define the scene's own colors as variables at the top: browser frame, page. Product UI colors come from the product package.
- Import `@portfolio/demo-engine/look.css` in `index.ts` and use its variables for the card, windows and floating panels. For any other shadow on a zoomed object, `calc(28 * var(--demo-u))` keeps it the same size on screen.
- Product replicas keep the product's own spacing values. Anything that is portfolio UI uses the 8px grid.
- Draw underlines and other hairline indicators as a thin bar (a positioned `::after` or element), not as an offset `box-shadow`. When the camera zooms, a shadow's side edges leave hairlines along the element.

## Assets

- Icons: inline SVG paths from the product repo, filled with `currentColor`, in the product package's `icons.tsx`. Icons for scene-only UI (browser, page) stay in the scene's `icons.tsx`. Icons traced from a recording, such as Figma's, keep their markup in the scene's `iconPaths.ts` so they can be checked against it ([tracing-ui.md](tracing-ui.md)).
- Fonts: `@fontsource/*`, imported by the `index.ts` of the package whose UI uses them: the product's, or the scene's for scene-only UI.
- Cursors: `macCursors` from the engine, unless a scene sets `cursors`. They're the real macOS cursors, captured from a FocuSee recording. Patrick chose to publish them, the way screen recordings show the real pointer.
- Raster images, such as screenshots inside a scene, are AVIF files in the scene's `src/assets/`. Export them from the originals with `node tools/images.ts <manifest.json>` at twice the largest size any shot shows them; the manifest can set width, quality and chroma per image, for one the camera zooms into. Reference each with a literal `new URL('./assets/x.avif', import.meta.url).href`, so both the studio and the site bundle it. Load every image from the first frame, hidden until it's needed, so none pops in mid-loop, and skip them while `probing`. When a screenshot was captured in each theme, pick the set with `useDemo().theme` so visitors download one. `scenes/gummygrab-board` fits 12 screenshots in 52 KB; `scenes/gummygrab-split` keeps its zoomed proof near-lossless at about 255 KB a theme. Images that prove something stay the original files, only re-encoded.

## Reuse map

| Need | Where it lives | Notes |
|---|---|---|
| A product's components, icons and colors | `products/<product>` (`@portfolio/ui-<product>`) | Props-only; shared by that product's videos and thumbnails. |
| UI that belongs to no single product | `packages/demo-kit` | The Chrome window, a plain app window (`AppWindow`), the download bubble and the v0 page. Finder, the drag image, Quick actions and the Figma window are still drawn separately in `gummygrab-board` and `gummygrab-split`; merge them here next. |
| Timeline, cursor, camera, hover, easing | `packages/demo-engine/src/core` | Framework-free. Anything that works for any scene belongs here. |
| Stage, player, playback, `useDemo`, `target`, `cx` | `packages/demo-engine/src/react` | |
| Card, window and panel look | `packages/demo-engine/src/react/look.css` | Change the look of every demo here. |
| macOS cursors | `packages/demo-engine/src/cursors` | |
| Automated review checks | `packages/demo-engine/src/core/checks.ts` | Add new checks here so every scene gets them. |
| Studio features | `apps/studio/src` | Authoring only. Recording lookups go in `reference.ts`. |
| Recording format | `tools/reference-format.ts` | Written by the importer, read by the studio. |

To see what exists now, list `products/` and `packages/` and read each scene spec's Components table.

When a second scene needs a part that lives inside one scene, extract it: make the part take props instead of reading one scene's state, move its CSS, colors, icons and fonts with it, and import it from the original scene. Keep its target names and class names, so cursor paths and styles don't shift. Confirm the original scene's Checks panel values and step table are unchanged and that it looks the same in both themes and at every studio size, then update the Components table in both scenes' specs.

## SceneDefinition (`index.ts`)

`id`, `title`, `description` (the stage's accessible label; say what the demo shows), `size` (896 × 672, the 4:3 design size), `world`, `script`, `shots`, `initialShot`, `cursorStart`, `staticTime` (a readable reduced-motion pose), `className`, `World`, and `layout` from `./layout.ts` once the studio has saved one. Optional: `cursorSize` (1.4), `cursorZoomFollow` (0.5), `cursors`, and `Overlay`, a component for editorial UI pinned to the card instead of the world, such as a label in a corner. It draws above the camera and below the cursor, and `--demo-card-scale` sizes it down on small cards. Also optional, `cursorOpacity(t)`, 0 to 1, hides the cursor while the hand is off the mouse. It still moves and hovers while hidden. The engine's `cursorShown(windows, t)` builds it from the stretches the hand is on the mouse, with short fades. A stretch written `[on, off, 'key']` ends at a keystroke, and the cursor hides at `off` with no fade, as macOS's does. All four Saywave scenes use it. `scenes/spr-branding` writes its own `cursorOpacity` to hide the cursor through its intro.
