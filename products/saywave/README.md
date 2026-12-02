# @portfolio/ui-saywave

Saywave's overlay for the portfolio's demos, built from the app's own source. Source commit: `d6715d7` of `/Users/pjpentz/Documents/Projects/saywave/saywave`. The app repo is read-only; nothing here writes to it.

## Syncing with the app

Run `node tools/saywave-sync.ts <path to the saywave repo>`. It copies every file in the vendored list below, rewrites imports, adds the non-null assertions and regenerates `src/tailwind.generated.css`. Then review the diff, run `pnpm typecheck` and `pnpm test`, and port any change to the adapted components by hand. Update the commit above when you do.

The tool's changes are mechanical. Each vendored file compiles to the same JavaScript as the app's copy, apart from import paths, one patch in `transitionCore.ts` and one deliberate demo change in `visualizerCore.ts`.

1. `@common/…` imports become relative paths, and relative imports get explicit `.ts` extensions.
2. In `transitionCore.ts`, the three `random: Math.random` become `random: () => 0.5`. They feed renderers called at dt 0, which draw no random numbers, so this only removes a source of nondeterminism.
3. 93 `!` after index reads that the portfolio's `noUncheckedIndexedAccess` flags. TypeScript strips them.
4. In `visualizerCore.ts`, each Pixel guest is stamped seven columns ahead of the write head, 14 samples, so the character comes out from behind the caret with the tape. The app stamps it over the seven columns it just printed, which at a demo's zoom reads as bars turning into a sprite. This one is a deliberate change, not a mechanical one. Patrick asked for it.

## Vendored, as the app has them

Under `src/vendor/`, at the same paths as the app's `src/`.

| File | Used for |
|---|---|
| `common/overlayGeometry.ts` | Pill, menu and window sizes, `MOTION` durations and easing, the pill's home |
| `common/overlayAppearance.ts` | Style and palette rosters in Appearance |
| `common/recordingActionCopy.ts` | Menu labels |
| `common/constants.ts` | Refinement models, so chips and lists name "GPT-5.6 Luna" |
| `common/product.ts` | Product name |
| `common/voiceFeatures.ts` | The `VoiceFeatures` shape every visualizer reads, and the analyzer whose constants `voice.ts` copies |
| `common/types/visualizer.ts`, `prompts.ts`, `shortcuts.ts`, `windowManager.ts` | Types the files above import |
| `renderer/components/functional/visualizer/visualizerCore.ts` | Palettes, tape history, the four style renderers, `DemoVoice` |
| `…/visualizer/compactVisualizerCore.ts` | The collapsed meter |
| `…/visualizer/loaderCore.ts` | The processing loaders |
| `…/visualizer/transitionCore.ts` | Tape to loader morphs, 0.7 s |
| `…/visualizer/visualizerHandoff.ts` | The handoff snapshot type |
| `renderer/components/ui/icons.tsx` | Overlay icons |

## Adapted from the app

These keep the app's markup, class strings, geometry and copy. Each one takes props instead of state, uses spans where the app has buttons, and computes its CSS transitions from time.

| File | From | What changed |
|---|---|---|
| `RecordingPill.tsx` | `views/TranscriptionWindowV2/RecordingPill.tsx`, `visualizer/RecordingTimer.tsx` | Layout, enter and exit, hover and disabled fades come in as time props. The drag handlers, IPC and screen-reader text are gone. A scene can pass `tooltip` to draw one control's tooltip, with the app's classes and its nudge inside the overlay window. No video does since October 13, 2026; the visualizers video drew ✓'s until then. Two demo changes to the layout transition: `layoutMs` can slow it from the app's 200 ms, and while the pill grows the right-hand controls ride its right edge and fade in over the second half, where the app draws them at their final offsets at once, outside the pill. At rest the pill is the app's. |
| `MenuPopover.tsx` | `views/TranscriptionWindowV2/MenuPopover.tsx` | The 200 ms resize between menus and index.css's 120 ms content rise come from `age`. Placement is a prop, `above` by default, because the pill sits low. |
| `MoreOptionsMenu.tsx`, `AppearanceMenuContent.tsx`, `RefinementMenuContent.tsx` | The same files in `views/TranscriptionWindowV2/` | Hover arrives as a prop. Appearance takes the hovered card as `activePreviewStyle` and one replayed preview per style. `RefinementMenuContent` takes `showModels`, true by default as in the app. Its model lookup, `refinementModelLabel`, lives in `refinementModel.ts` so `sample.ts` can name the model too. |
| `SaywaveOverlay.tsx` | `TranscriptionWindowV2.tsx`'s `main.overlay-root` | The 416 × 888 window centered on the pill. It clips, like the app's window, and carries the `.sw` scope. |
| `visualizer/VisualizerCanvas.tsx` | `visualizer/VisualizerCanvas.tsx`, `ProcessingLoader.tsx` | No animation loop. Each render paints the frame for the scene time. |
| `visualizer/sources.ts` | The loops inside those two components | `drawFrame`, the preview's prefill, burst skip and coast, and the loader's morph and hue hold, line for line, run by `replay.ts` |
| `review/ReviewWindow.tsx` | `views/EditorWindow/EditorWindow.tsx`, the markup and theme classes of `components/functional/editor/SaywaveEditor.tsx` | The 700 × 500 window: 38 px header, title, Copy, and the editing surface. No Lexical runs: the scene lists the text runs, selection range, bold marks, list items and caret, and the component renders Lexical's DOM with the app's classes. `h-screen` is `h-full`, since the window is a positioned box. Native traffic lights drawn in `review/review.css`; the selection is the OS highlight, `--sw-selection` in `colors.css`. |
| `review/SelectionToolbar.tsx`, `review/selectionToolbarPlacement.ts` | `components/functional/editor/SelectionToolbar.tsx` | Bold, Italic, Link, List, always open (the scene decides when). The link input is not drawn. Placement is the app's rule, line for line in a pure function with a test: above the selection unless that would overlap the 38 px header, then below. `ReviewWindow` measures the selected runs in a layout effect and writes the toolbar's left and top to its element, so no state is involved. `fixed` is `absolute`. |
| `review/CopyButton.tsx`, `review/IconButton.tsx` | `components/functional/CopyButton.tsx`, `components/ui/IconButton.tsx`, and the `Tooltip` they wrap | Buttons are spans; hover, press and tooltip fades come from time. The scene decides when the check shows (the app keeps it 1.2 s) and when the tooltip is up (400 ms into a hover). |
| `lucide.tsx` | lucide-react 1.33.0 | `Settings`, `ArrowLeft`, `Check`, `Bold`, `Italic`, `Link`, `List` and `Copy`, inlined with lucide's paths and defaults, since products take no runtime dependency besides React |
| `colors.css` | `src/renderer/index.css` | Light and dark variables plus the overlay corrections, keyed to the stage's `data-theme` |
| `base.css` | Tailwind 3.4 preflight, `index.css` | Only the preflight rules this markup needs (the editor's paragraphs, lists and bold included), scoped to `.sw`, including Tailwind's default sans stack, the app's only font, and the app's custom scrollbar, whose 8 px gutter the editor reserves on both sides. It also turns off CSS transitions and animations. |

## Onboarding window

`src/onboarding/` ports `views/GettingStarted` and the window sizes from `main/services/WindowManager.ts`, props-only, with the app's classes, CSS and copy. Every rule in `onboarding.css` starts with `.sw`. `OnboardingWindow` draws the macOS window around the page (the shared demo window look plus traffic lights). Only Close is lit, because the app's window can't be minimized, zoomed or resized.

| File | From | What changed |
|---|---|---|
| `GettingStartedPage.tsx` | `GettingStartedPage.tsx` | Takes the screen, the model jobs, the microphone, the permission and the Try phase as props. IPC, snapshot polling, timers and CSS animations are gone. Intro, Speech to text, Choose a model, Microphone, Text insertion and Try it (insert mode) are drawn. Connect OpenAI, errors, the hotkey banner and Review mode are not. |
| `OnboardingFrame.tsx`, `OnboardingModelCard.tsx`, `OnboardingLevelMeter.tsx`, `OnboardingTryScreen.tsx` | Same names | Spans for buttons. The 150 ms opacity and hover fades, the field's edge color and the caret's blink come from time props. |
| `IntroVisualizer.tsx`, `IntroTapeVisualizer` in `visualizer/sources.ts` | `IntroVisualizer` | The Classic tape in preview mode at `speed` 0.12, replayed from time like the other visualizers. |
| `wizard.ts` | `onboardingWizard.ts`, `WindowManager.ts` | `MODEL_PRESENTATION` and `formatModelProgress` as the app has them, the window's two heights, the 22 ms typing ticks, the window's resize easing. |

Not in `vendor/`: the app's wizard file imports IPC types this package doesn't carry, so `wizard.ts` is a hand port. Re-check it against `onboardingWizard.ts` when you sync.

## New for the demos

- `visualizer/replay.ts` turns a stateful canvas into a function of time. It runs the app's per-frame update from the canvas's first frame at a fixed 60 fps, keeps a checkpoint every second, and paints by calling the app's renderer with dt 0, which the app's own redraws also do. Same time, same pixels, whether you play, scrub back or jump.
- `voice.ts` builds a `VoiceFeatures` track from words on the timeline. It uses the analyzer's own follow times, speech gate, onset cooldown and peak hold. The tracks are deterministic. A `pace` option slows or speeds a whole take, or one run, without changing its random draws. Video 01 dictates at 0.7 and names its choice at 0.6.
- `motion.ts` is the `Tween` type, which is the engine's `Toggle`, and the two easings the overlay uses, `cubic-bezier(0.2, 0, 0, 1)` and Tailwind's default. The curves come from the engine's `cubicBezier`.
- Hover timing comes from the engine. `hoverTracker(script)` turns the script's moves into hover Tweens: a control lights as the cursor settles on it and lets go as it leaves, the way the engine's own hover does, but with the `since` the product's fades need. `toggleAt` reads a window list a scene sets by hand.
- `sample.ts` holds the content of all four Saywave videos and the hero, so they agree. Its header tells the story they share.

## Motion shared by the four videos

The Saywave videos follow the same timing rules, so they read as one set:

- ⌥ Space starts the recording at 0.15 s and the pill fades up at 0.30 s. No video shows shortcut badges. A push-in waits until the pill has arrived.
- The cursor shows only while the hand is on the mouse (the engine's `cursorOpacity` and `cursorShown`). It fades in over 0.15 s as it sets out. After the last click it fades out over 0.3 s, unless a keystroke comes next. Then it hides at that keystroke with no fade, as macOS's does. That is a `'key'` window in `cursorShown`. It stays hidden while the user talks.
- The stop is Patrick's shortcut, with no pointer on screen: ⌥ Space for Stop & insert in 01 and 02, ⇧ Space for Stop & review in 03. 01 clicked ✓ until October 13, 2026, when Patrick dropped it because the pointer's hover and tooltip covered the Pixel loader's morph.
- After a stop, one thing moves at a time, and the pill always leaves (the app's 220 ms exit) while it's in frame and the camera is still. In 01 the result's frame holds the pill's home, so the camera pulls out over 1.1 s while the loader plays and the pill leaves 0.3 s after it settles. In 03 it doesn't, so the loader plays and the pill leaves in the close shot, then the camera pulls back over 1.1 s and Review opens once it's still. In 02 the camera is already still on the whole composition, so the loader plays, the pill leaves and the text lands without a move.
- The result holds 2.5 s. The loop returns to the opening shot in one 1.6 s move while the result clears.
- Close shots of open UI, such as menus, Appearance, a window or the composer, zoom to 125% at most, so they have room around them on large cards. Shots of the small collapsed pill go closer, 150% in 01 and 200% in 03, because it's small next to everything else. Set after Patrick's October 7 notes.
- Most clicks follow about 0.3 s of rest on the target. Copy rests 0.12 s, so its 400 ms tooltip never shows.

## Tailwind

The components keep the app's Tailwind classes. `tools/saywave-sync.ts` compiles them with the app's own Tailwind 3.4.17 and theme, from its `node_modules`, with preflight and the container plugin off and `important: '.sw'`. Every rule in `tailwind.generated.css` starts with `.sw`, and the tool fails if one doesn't. The `--tw-*` defaults that Tailwind sets on every element are moved inside `.sw` too. The portfolio needs no Tailwind to build.

`pnpm check:css` checks portfolio UI only, `packages/ui` and the site. Product replicas keep the product's values, as `products/gummygrab` and `products/simplepractice` do.

## Differences from the app

- No tooltip shows in the four videos. Every dwell is shorter than the app's 400 ms delay, or ends under an open menu, as on ⋮. Until October 13, 2026, ✓ showed "Insert text · ⌥ Space" in the visualizers video. Copy in the Review window can draw a tooltip, but the review video's 0.12 s dwell never reaches it.
- Canvases draw with a backing scale of 2 to 4, so they stay sharp at the camera's 150%.
- Reduced motion isn't simulated inside the canvases. The player shows the scene's static pose instead.

## Not ported yet

The recording-limit notice and the message card. The Review window's link input, its insert offer and its incomplete-transcript notice are not drawn either. In onboarding: the Connect OpenAI screen, error states, the hotkey conflict banner and Review mode.
