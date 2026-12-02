# Working from a recording

The recording is evidence for layout, timing and behavior. Where Patrick's brief changes what it shows, such as which screenshots appear, follow the brief and keep the recording's layout and timing around the change.

## Import the evidence

```sh
node tools/focusee-import.ts <project.focusee> scenes/<id>/reference/reference.json
cp "<export>.mp4" scenes/<id>/reference/reference.mp4
node tools/frames.ts scenes/<id>/reference/reference.mp4 .cache/<id>/frames scenes/<id>/reference/reference.json
```

A FocuSee project holds:

- `recording/screen_record.mp4`: the raw screen at 2×, 1:1 with the UI. Measure layout here, not in the zoomed export.
- `recording/mouseclicks.json`, `keystrokes.json`, `mousemoves.json`: exact input events. The importer maps them through the project's trims and speed changes onto export seconds. Drags carry a `to` point.
- `configure.focuseeproj`: play tracks (trims, speed), zoom tracks (start, end, scale, focus point) and the cursor and camera spring settings.

`reference.json` lists clicks (`t` down, `up`, position, cursor shape, `to` for drags), keys, cursor shape changes, moves as `[t, x, y]`, and zooms. Positions are points in the recorded area.

Without recorder logs, read times from `sheet-*.png` (every frame at the video's frame rate) and the `click-*.png` strips. State what you could and could not establish. Still write a small `reference.json` by hand, with the clicks, a few cursor points and a note that they're approximate, so the studio's Original comparison and Real clicks overlay work; `scenes/gummygrab-board/reference` is an example. For exact positions and icon geometry, `tools/ink.ts` reads them from any frame ([tracing-ui.md](tracing-ui.md)).

Sheets are for order and timing; their tiles are too small for UI detail. For labels, icons, colors and exact positions, extract full-resolution frames or crops with ffmpeg and read those.

To pull full-resolution frames from the raw recording at an export time, convert with the importer's segments: `raw = segment.rawStart + (t - segment.editStart) * segment.speed`.

## Turn logs into a timeline

- Start from the logged times: each click becomes `click()` at its mouse-down time, with `wait()` and `move()` durations placing it there. The studio's Δ column shows the difference.
- Then tighten to the approved pace in [directing-motion.md](directing-motion.md): shorten hesitations, slow typing and long dwells, but keep the order of events, camera moves and the key reveal as recorded. List the tightened beats in the spec; Δ and drift checks apply only to beats you kept at recorded timing.
- Moves: the log shows when the cursor starts and stops. Use those for `move()` start and duration.
- Typing: pass the logged key offsets as `keys`, so the rhythm matches.
- Camera: FocuSee zoom tracks give start and end times. A zoom track ending means the camera pulls back from that moment. Keep the recording's order of camera and clicks; GummyGrab pulls back before the Visible click, not after.
- Cut edits in the recording (trims) can make the cursor jump. Replace a jump with a real move.

## Calibrate and match click spots

In `reference/reference.ts`, set `toWorld` so recorded points land on your world. Match one known point, such as a window or panel corner, then check with the studio's **Real clicks** overlay: orange rings are recorded clicks, the purple ring is the recorded cursor.

The step table's **Original spot** column gives, for each click, where the recorded click fell inside your target, as a `move()` anchor. Copy it into the script. Real clicks are rarely centered, and that is part of what makes the motion believable.

## Compare motion

The studio's Checks panel reports **Cursor vs original**: median distance between your cursor and the recorded one while resting and while moving. GummyGrab sits under 1px resting and about 7px moving. Larger numbers usually mean the wrong move start time, the wrong anchor, or too much arc. The worst sample should fall in a beat you changed on purpose.

## Layout from the raw recording

Measure widths, heights and offsets in the raw frame (divide 2× pixels by 2). Where the product's own CSS is available, trust the CSS for spacing and the raw frame for native browser UI such as datalists, download bubbles and toolbars.
