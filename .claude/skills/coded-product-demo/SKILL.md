---
name: coded-product-demo
description: Build or revise a coded product demo for Patrick's portfolio, a React recreation of real product UI with a scripted cursor, clicks, typing and camera zooms played by @portfolio/demo-engine. Use for any portfolio project video, highlight or animated thumbnail (GummyGrab, measurement-based care, Saywave and future projects), whether it recreates a screen recording, adds camera direction to a recording without it, or is directed from a product's source or Figma alone, and for fixing timing, cursor, hover or framing in an existing scene.
---

# Coded product demos

A scene is real product UI drawn at 100% size, a timeline of named steps, and camera shots. The engine derives every frame from time, so the scene scrubs, loops and switches theme without replaying anything. That is the reason for the rules below: anything driven by timers, transitions or event chains breaks scrubbing and looping.

Two scenes are the references. `scenes/gummygrab-capture` shows how product UI is packaged (with `products/gummygrab`) and how recorder logs become a timeline. `scenes/gummygrab-board` shows the camera, reveal and loop Patrick prefers, plus drags, real screenshots and app chrome traced from a recording. Read their `spec.md`, `script.ts`, `state.ts` and `World.tsx` before building another; copying their shape is faster than inventing one. Copy the shape, not the content: their windows, menus, logs and exact timings belong to their recordings.

## Patrick's brief comes first

Each video starts from Patrick's directions, and they can depart from the source on purpose: different screenshots from the ones in the recording, a shorter flow, a different ending. Read the brief before the sources. Where it differs from a recording or from the defaults in this skill, the brief wins. The recording is still the evidence for layout, timing and behavior wherever the brief doesn't change them.

List his directions in the spec as his, apart from your own changes, so a later pass doesn't "fix" them back to the recording. If a direction can be read in ways that would produce materially different videos, ask; otherwise make the call and note it.

When he asks what you understand, or for a plan, answer in plain language: a short overview of the video as you'd build it, your proposed changes, and a few questions with your recommendation. Then wait for his go. When he asks what you think of a design choice, recommend one option and say why in terms of how a design lead watching the portfolio would read it; name the alternative and what it would take. When he asks to see what "done" means first, list it the same way.

## Pick the mode

| Mode | Patrick provides | Timing comes from | Camera comes from | Read |
|---|---|---|---|---|
| Recreate | A recording, ideally with its FocuSee project | Recorder logs | The recording's zooms, adapted | [from-recording.md](references/from-recording.md) |
| Re-direct | A recording without zooms (MBC) | The recording, tightened where slow | You direct | [from-recording.md](references/from-recording.md), [directing-motion.md](references/directing-motion.md) |
| Direct | Product source, Figma or a description only; no recording (Saywave) | You direct | You direct | [directing-motion.md](references/directing-motion.md) |

In Re-direct and Direct you create the zoom-ins and pullbacks yourself. The model is the GummyGrab capture scene's camera: its shots and `camera()` steps in `scenes/gummygrab-capture/src/script.ts`, adapted from the FocuSee zoom tracks in its `reference/reference.json`. Watch it in the studio before directing a new one; [directing-motion.md](references/directing-motion.md) has the numbers.

Every mode builds with [scene-anatomy.md](references/scene-anatomy.md) and verifies with [review-checklist.md](references/review-checklist.md).

## Workflow

1. **Read the brief and inventory** the recording, recorder project, product repo, Figma frames, any images the scene must show, and the product's existing components in `products/<product>`. Product repos are read-only.
2. **Gather evidence.** For recordings, import the logs, make frame sheets and measure layout from the raw 1:1 recording. For source-only scenes, read the product's UI code for real labels, states, sizes and behavior; the scene should look like the product, not like a generic app.
3. **Write the spec** in `scenes/<id>/spec.md`: Patrick's directions, sources, a component inventory, a beat table (time, what happens, focus, hover and cursor notes), deliberate changes and known gaps. Keep what the source shows separate from what you chose, so Patrick can tell them apart when he reviews.
4. **Design pass.** Build or extend the components the beats need, in `products/<product>` unless only this scene will ever show them, and get every state right as a still in both themes. Icons, logos and app chrome that don't exist anywhere yet get traced and checked against the recording ([tracing-ui.md](references/tracing-ui.md)). Register the scene in the studio early: a first script of one `span` per state lets you scrub through the stills.
5. **Motion pass.** Replace that script with the real timeline, cursor and camera.
6. **Verify** against the checklist.
7. **Hand off.**

Post a one-line status when you start each step, so Patrick can follow along.

## Design first, then motion

Motion on top of unfinished UI hides design problems and gets redone, so the design pass comes first: every screen, menu and result the video shows, checked against the product's code, Figma or recording. Check it yourself and carry on to motion; it isn't a stop for Patrick's approval unless his brief asks to see stills.

The spec's component inventory says which components already exist (reused as they are), which need a new state or variant, and which are new. New components that another video or thumbnail could show go into the product's shared package, not into the scene.

## Component system

Product UI is a component system shared by every video and thumbnail of that product:

- `products/<product>` (`@portfolio/ui-<product>`): the product's components, icons and colors, for example the GummyGrab popup in `products/gummygrab`. Components only draw. They take plain props for what they show (values, selection, focus, hover, pressed) and know nothing about time, timelines or cursors. They mark clickable parts with `target()` so any scene can aim the cursor at them.
- `packages/demo-kit`: UI that belongs to no single product. It holds the simplified Chrome window, a plain app window for apps shown without a browser, Chrome's download bubble and the v0 page. Finder, the drag image, Quick actions and the Figma window are drawn separately in `gummygrab-board` and `gummygrab-split`; merge them into `demo-kit` before a third scene needs them. Other UI like this stays in the scene that first drew it until a second scene needs it, and that scene's spec says so.
- `scenes/<id>`: a video or thumbnail. It composes components, derives their props from its timeline in `state.ts`, and owns the camera and cursor. Scene-only UI that nothing else will show can stay here.

Where a product's real React code can be imported (Saywave), prefer it over a recreation, wrapped in the same props-only shape. Real product code usually breaks the World rules, so the wrapper has to restore them: nothing focusable (for example `inert` on the wrapper), no reaction to the visitor's real mouse (`pointer-events: none`, with hover driven by props), no CSS transitions or animations, and styles scoped so they can't leak into the site.

## Reuse before you write

Before writing a component, style or helper, check whether it already exists: in the engine, in `look.css`, in `products/`, or in another scene. The [reuse map](references/scene-anatomy.md#reuse-map) says where each kind of part lives, and each scene's spec lists the components it uses and where they live. When a second scene needs something that lives inside one scene, move it to a shared place and have both scenes import it; don't copy it. A copy drifts, and fixes then land in only one video. Keep things local while only one scene uses them; extracting on speculation guesses at an API the second use hasn't defined yet.

## Done means

- The studio's Checks panel shows every click landing, a seamless loop, no hover flashes and a saved layout that matches.
- Recording modes: every click and keystroke is within about 0.05s of the recording, except beats the spec lists as deliberate changes.
- Both themes look right at every studio size (Phone 360 × 270, 672 × 504, 896 × 672, Large 1344 × 1008) and at Fit window in the Visitor player, which fills the window the way an enlarged view would.
- Nothing is copied from another scene; shared parts were extracted and the scene they came from still passes its checks.
- Every direction in Patrick's brief is built, or the handoff says why not.
- `spec.md` matches the built timeline. `pnpm typecheck` and `pnpm build` pass.
- The site's stills and timings are current. See "On the site" below.
- The handoff tells Patrick what differs from the source, what to watch for, and what you could not verify. The agent preview browser can throttle animation to about one frame a second, so real-time playback is usually his to judge; say so.

## On the site: stills, timings and loading

A scene that plays on a site page also shows before its code arrives. Three things have to keep up with it.

**Coded stills.** Patrick calls them the painted stills. On the page a visitor lands on, each demo's opening frame is already in the prerendered HTML. The build draws it as markup from the scene's own World (`apps/site/app/still-markup`), so the work is there at first paint, in the visitor's theme, and the live scene takes over on the same frame. `apps/site/app/still-pages.ts` reads which demos each page opens with from `content/`, so a new hero or highlight gets one without being listed. The markup follows code changes by itself. Two things it can't draw come from `node tools/demo-stills.ts`, run with `pnpm studio` going: a picture of each `<canvas>` in the opening frame, and each product web font cut down to the characters the stills use. The same tool draws each project hero's image stills. Run it again whenever a demo's opening frame, framing or text changes, a canvas in it changes, or a page gains or loses a demo. The build still passes when one of these is out of date, so read its warnings. A missing canvas picture drops that coded still to its image still, or to none. A font subset missing a character shows that text in a fallback font until the full font loads. Either warning means running the tool again before handoff.

Coded stills help only the page a visitor lands on. After a link inside the site, the page's code draws the page, so heroes show their image stills and highlights breathe gray until their scene arrives.

**The 10 KB budget.** A coded still may add 10 KB to its page, compressed (`STILL_BUDGET` in `still-pages.ts`). Past that the build leaves the still out and says why. A hero then opens on its image still, and a highlight breathes gray until its scene arrives. Try to bring it under first, since a still that ships is the better first paint. If it can't come under, add the demo to `SKIPPED` with its measured size and the reason, so the build stays quiet. Nine demos are there now: whole apps, charts drawn as hundreds of SVG shapes, and screenshots the build would inline.

**Timings.** The loading pill shows the time the player will open on, from `apps/site/app/demo-timing.ts`. Change a scene's length, `startTime` or controls corner and `pnpm build` stops until you run `pnpm demo-timing`.

The loading states need no work per scene, and a scene shouldn't add its own. Nothing shows before the `loadingDelay` token, 350 ms, so a normal connection never sees them. After it:

- a demo with a still showing gets the loading pill in its controls' corner, holding only its time, with an arc going round the outline;
- a demo with nothing drawn breathes gray, with no pill, and so does a frozen figure, which has no time to show;
- a Home card never shows the pill, because it has no player once it plays. A card with nothing drawn breathes.

After `pnpm build`, `apps/site/head-order.ts` moves each page's stylesheets ahead of its script preloads, because first paint waits on the stylesheets. `tools/check-build.ts` fails a page that has a stylesheet after a script. A new page needs nothing from you.

To see a page on a slow connection, run `node tools/perf-check.ts --profiles slow3g --routes <path>` after `pnpm build`. It prints when the still shows and which kind it is, when the frame breathed or the pill showed, and when the live scene was ready.

## When to stop and ask

Stop only when evidence Patrick must supply is missing (original images for comparisons, a recording, repo access), when a direction in his brief is ambiguous in a way that changes the video, or when you would change, on your own initiative, how the product behaves or the flow it demonstrates. Everything else is your call: make it, record it in the spec, and keep going. Patrick prefers reviewing a built scene to approving a storyboard. When he asks for several scenes, take each through its handoff checks and continue to the next rather than pausing to summarize. Status notes are welcome alongside the work.

Don't polish in circles either. If a check still fails after two or three focused attempts, stop tuning, list it in the spec's known gaps and name it in the handoff; Patrick would rather decide than wait.

Images that serve as evidence, such as real captures and before-and-after comparisons, must be Patrick's original files. Recreating them would fake the result they exist to prove.

## Standing decisions

These are defaults for project highlight demos, the realistic product walkthroughs; Patrick's brief for a video overrides them. Thumbnails, homepage loops and marketing videos may depart from them on purpose, so follow his direction there rather than forcing these. The aim stays the same: as simple and as real as the piece allows. Replicate the source as closely as you can. The exceptions are cleanups that make a demo read as intended: the right cursor for each interaction, no accidental hovers, no cut jumps. Where it's unclear whether something is a flaw or the product's real behavior, ask Patrick.

- **Pace.** Faster than a real person, calmer than a trailer. Keep a recording's order, camera moves and key reveals, but tighten the interactions: brisk typing, short dwells before clicks, no hesitation over choices. The GummyGrab capture scene is the approved reference; [directing-motion.md](references/directing-motion.md) has its numbers.
- **Camera.** A recording's own zooms are Patrick's choices; keep them. When you direct the camera, use as few moves as the story needs, usually three: open wide, one close shot where the viewer must read a choice, then out to the result at true size and hold it. Don't zoom in on something the motion already explains, such as files being dragged, and don't push in again after the payoff. The board video's first cut had seven moves; Patrick kept three.
- **One motion at a time.** The camera, a scroll and the UI shouldn't move together; stacked moves read as a stutter even on the same curve. Land on the final framing in one move rather than pushing in and then panning. If a list has to scroll to reach the subject, prefer leaving out items so nothing scrolls. MBC dropped the signed documents for this. Only the cursor may travel during a camera move, and only toward where the camera is going, so the zoom never pushes it backwards.
- **Reveals.** The key result appears the way the product does it. If the app redraws at once, cut in one frame. A crossfade over an instant change reads as fake. Keep the camera and cursor still at the reveal, finish any pullback before it, and keep the product's own small delays, such as a menu that stays open 0.2 s after the click.
- **Prototype sources.** When the source is a Figma prototype rather than a recording of the real product, its instant swaps are the prototype's limits, not the product's. Patrick wants these demos to move like the shipped product: pages fade and rise 8 px over 0.3 s while the app frame stays put; drawers decelerate in over 0.3 s and accelerate out over 0.2 s; steps slide; a tab underline slides as one line; toasts rise into place; charts and gauges animate on load the way a real charting library does. MBC matched amCharts' `series.appear`. Start data animation as the camera lands, so the viewer is close when it moves. List every addition in the spec as a deliberate change.
- **Current product over old Figma.** When Patrick shares screenshots of the shipped product, they override older Figma frames for flows and components, such as a note flyout or a toast style. Match their colors from the product package rather than sampling the screenshot.
- **Loop.** The last frame equals the first. Hold the result about 2.5 s, then return in one slow camera move of about 1.6 s to the opening shot while the result clears and the opening state comes back, and open the loop on that same shot. Reset product state while it's hidden or fading, and call the reset editorial in the spec, since the real product keeps its data.
- **Product art.** Use what already exists before drawing anything: icons and components in the product repo or `products/<product>`, files Patrick provides, or an official kit. Logos come from his original artwork, as vectors in the product package. Trace only what's missing, from the recording, and check it against the recording. Screenshots are his real captures, exported as AVIF at twice the largest size the final shots show them; re-export once the camera is settled.
- **Card.** Always 4:3. Scenes are designed at 896 × 672, Patrick's thumbnail size. Phones show the same card smaller (about 360 × 270), and visitors on large screens may see it enlarged to fill their window, so a scene has to work from phone width up to a full desktop screen.
- **Scale.** Build UI at 100% so it reads as the real product. Close shots may zoom past 100% when small controls need it. Every size uses the same shots, so a phone tells the same story as the desktop card: the wide shot gets small there and the close shots carry what must be read. Don't make separate phone compositions; they cost a second set of shots per video and lose the story. On cards larger than 896 × 672, such as an enlarged view on a big monitor, UI grows only until it reaches true size and the card shows more around it; enlarging a mockup past its real size would misrepresent the product. The engine does this: a shot without `scale` stops at 100%, and a close shot's `scale` is the most it zooms.
- **Shared look.** Card color, window and panel outlines, radii and shadows come from `packages/demo-engine/src/react/look.css`, imported by every scene, so all demos match and Patrick can restyle them in one place. Use its variables (`--demo-card`, `--demo-window-*`, `--demo-panel-*`) rather than scene-specific shadows; product-native UI such as browser menus keeps its own.
- **Browser frame.** When the product runs in a browser, a simplified single-row Chrome frame; the product, not the browser, should carry the frame.
- **Cursor.** Show the cursor that fits the interaction: pointing hand on anything clickable, I-beam on text, arrow elsewhere, even where the recording or OS showed something else.
- **Hover.** A hover should read as intent. The engine only lets the controls the cursor is leaving and heading for react while it travels; keep the Checks panel's hover flashes at none. It should also look like a real cursor. Rows the cursor crosses light up one at a time, so scan down a column and pause on what matters rather than jumping straight to it. A row being worked in stays highlighted through its select and menu. After a zoom, make the first hover deliberate: park the cursor beside the target, then enter it directly so nothing on the way flashes. Data the viewer points at, such as chart points, gets a subtle hover, and tooltips fade and glide rather than snap.
- **Themes.** Both themes share one timeline. Dark product UI can be new design work; keep the product's layout and hierarchy. Products whose color ramps flip in dark mode turn ramp-based hovers and tints wrong there: a darkening hover turns near-white and a pale tint turns solid. Give hovers and tints a semantic variable per theme in the product's `colors.css`.
- **Performance.** No animation libraries. Keep a scene's render cost around what GummyGrab measures in the studio, about 7ms a frame.
