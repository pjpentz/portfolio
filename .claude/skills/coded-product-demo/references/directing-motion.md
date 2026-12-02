# Directing motion without a recording

Use this for recordings that have no zooms (MBC) and for scenes built from source alone (Saywave). The defaults come from Patrick's GummyGrab recording, the only measured human motion so far. Treat them as starting points and note any you change in the spec.

## Storyboard first

Write the beat table before any code. Each beat needs:

- **What the viewer should notice.** One idea per beat. If a beat shows nothing new, cut it.
- **The action.** Target, click, typing, or result.
- **Camera.** Which shot, and why it changes here.
- **Hold.** How long the result stays still enough to read.

Every hover, dwell and sample value should serve the video's one point. Pause on the rows that make it, and shape the sample data so the screen shows it: in MBC, only the two answers the note mentions rise, in red, and no scored row shows an unexplained dash.

Aim for 12–20 seconds per highlight, in line with Patrick's GummyGrab recordings (11–26 seconds). Homepage thumbnails are shorter, subtler loops; a whole highlight doesn't belong in a card hover.

## Cursor timing

These are the approved pace from the GummyGrab capture scene: recorded human movement, with the interaction pauses tightened so the demo never drags.

| Motion | Default | Notes |
|---|---|---|
| Short move (under 40px) | 0.35s | Nudges between neighbouring controls |
| Medium move (50–150px) | 0.45–0.65s | Most moves |
| Long or careful move | 0.9–1.2s | Travelling to the key action, such as a capture or submit button |
| Dwell before a click | 0.25–0.35s | The same when choosing from a menu; don't linger |
| Press (down to up) | 0.07s | The default in `click()` |
| After a click, before moving on | 0.3–0.4s | Enough for the state change to land |
| Typing | 15–20 characters per second, uneven | For example `keys: [0, 0.08, 0.13, 0.21]`. Pause about 0.2s before Enter. Text the viewer should read as it appears goes slower, about 13 a second, and stays a short phrase, under about 30 characters. |
| After typing, before moving on | 0.5s | |
| Reading hold before a key reveal | about 1s | The key reveal itself (a capture, an export) keeps its recorded pace |
| UI that appears (rows, panels) | 0.2–0.3s, eased out | Grow or fade in rather than popping |
| Hold on a new screen the viewer reads | 1.4–2s | Steps of a flow; slower than a click-through so each one registers |
| Dismissing a toast or message | 0.6s after arriving | Don't make the viewer wait on it |
| Data loading in (charts, gauges) | 0.8–1s, eased out | Long enough to see, short enough not to drag |

`cursorEase` (a spring with an early peak) and a small arc (±0.04) match recorded hand movement. Alternate arc direction on consecutive moves so paths don't all bow the same way. Anchor clicks slightly off-center, for example `{ x: 0.4, y: 0.6 }`, as real clicks are.

## Camera

Two approved models. The GummyGrab capture scene adapts the zooms Patrick made in FocuSee; read its shots and `camera()` steps in `scenes/gummygrab-capture/src/script.ts`. The GummyGrab board scene is the model when you direct the camera yourself, and it is calmer on purpose. Patrick cut its first version from seven moves to three:

| Move | Board scene | Why |
|---|---|---|
| Open | Wide, the whole screen | The drag and the drop explain themselves; no zoom on the files. |
| In | Panel at 125%, 1.2 s, starting as the cursor heads for the toolbar | The one thing the viewer must read: the GummyGrab menu item. |
| Out | Board at 100%, 1.1 s, starting 0.13 s after the cursor reaches the menu item | Finishes before the click, so the result lands in a still frame. |
| Hold | 2.6 s on the result | The payoff. No push in afterwards. |
| Return | Back to wide, 1.6 s | The loop; see Loop below. |

Watch both in the studio before directing a new one.

- **Establish** (wide, 1–1.5s): the whole window or app, so the viewer knows where they are.
- **Focus** (close): the region where the next 2–3 interactions happen, not each control in turn. The camera shouldn't chase the cursor. Use about 1.0 for panels and 1.25–1.5 for small controls.
- **Reveal** (pull back): show the consequence of an action, such as a resize, an export, a new view or a result elsewhere on screen.
- Start a pullback while the cursor rests before the key action. GummyGrab begins 0.13s after the cursor arrives and about 0.9s before the click. Zoom in as the cursor travels toward the next focus area.
- Durations: about 1.1s out and 1.2s in, with `cameraEase`.
- Keep the camera still while typing or reading, and at a key reveal. Use one zoom per idea and no decorative drift. Count the moves when you finish: more than about three in a highlight needs a reason.
- Frame panels whole: a drawer or modal's title stays in the shot. When a shot's region is taller than the card's ratio, set `align` so the spare room falls away from the window's edge; centring leaves a sliver of background beside it.
- Shots are regions with a preferred scale, which is also the most they zoom; a shot without one fits its region up to 100%. The same shots serve every card size, so check each from Phone to Large: on a phone the wide shot is small, and the close shots must carry what the viewer needs to read.

## Believable UI behavior

- Focus moves on mouse down; actions fire on mouse up.
- Show hover on the target before the click: button darkening, field underlines, menu highlights.
- Show carets in focused fields. `caretVisible()` handles blinking.
- Reproduce the product's own timing around a result, read frame by frame from the recording: a menu that stays open briefly after the click, a pause while a plugin runs, an instant redraw. Don't fade what the product switches at once.
- Native browser UI (datalists, download bubbles, permission prompts) must look like the browser's own. Measure it from a recording or screenshot when you can.
- Data comes from the product or a plausible, clearly simulated sample. Don't imply a visitor's input produced output it did not; the portfolio shows simulations, not live services.
- Supporting content the product doesn't own (a web page behind an extension, a document being edited, sample records) should come from a recording, a screenshot or the product's Figma. When you have to invent it, match the product's own fonts, colors and density rather than a generic app look, and note in the spec what you invented.
- UI you invent where the product has no design, such as a saved note, should be quieter than you'd think: icons rather than text links, one overflow menu rather than a row of icons, one text color, and colors that mean what the product means by them. MBC's note is lemon, like a sticky note, because SimplePractice uses amber for warnings.
- People you invent, such as the clinician or the signed-in user, are Hitesh Solanki, the friend Patrick dedicates his mockups to. Replace names of real acquaintances that turn up in Figma frames.

## Loop

End by returning to the opening pose. Two patterns are approved:

- **Reopen.** When the product UI closes on its own, reset its data while it's closed, then reopen it, so the seam has a reason: a toolbar click, a new tab, a view switch. The capture scene ends this way.
- **Rise.** When the result stays on screen, hold it, then make one slow camera move (about 1.6 s) back to the opening shot. While the camera rises, the result fades out over about 0.7 s, the opening state fades back in after it, and the cursor drifts back to where the loop starts. The board scene ends this way. Open the loop on that same shot so there's no cut.
