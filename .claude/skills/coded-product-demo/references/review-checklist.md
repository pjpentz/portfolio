# Review checklist

Run `pnpm studio` and open http://127.0.0.1:5180. Links like `?t=12.5&size=phone&theme=dark` open at a moment; `?view=player` shows the visitor player, `&size=fit` fills the window with the largest 4:3 card that fits, and `&motion=reduce` shows the reduced-motion pose. After code changes the studio re-measures automatically; if something looks stale, reload.

## Checks panel

The studio measures these for you. Times are links that seek to the moment.

- [ ] **Clicks:** all land on their targets. A click that "misses" or fires while the cursor is still moving needs a new anchor or more dwell.
- [ ] **Hover flashes:** none. The engine already keeps controls the cursor crosses in transit from reacting; anything listed is a short hover that still shows, usually the cursor clipping the edge of where it started or landed, or a control sliding under a resting cursor. Adjust the anchor or path, or mark an open menu `data-modal`.
- [ ] **Loop seam:** seamless. Also scrub the last half-second into the first and confirm the product state matches.
- [ ] **Saved layout:** matches. If any target moved, press **Save layout** and commit `src/layout.ts`. A new scene has none until the first save; then add `layout` to its `index.ts`. Visitors' cursors aim at the saved layout. If it's stale, their clicks miss while the studio's still land.
- [ ] **Largest cursor step:** small relative to the shot (GummyGrab: 12 world pixels, about 6 on screen in the wide shot). A large step means a teleport.
- [ ] **Cursor vs original** (recording modes): only meaningful up to the first tightened beat. Before it, resting drift near 1px and moving drift under about 10px.

## Step table

- [ ] **Δ** under about 0.05s for beats kept at recorded timing; tightened beats are listed in the spec. The studio pairs each step with the nearest recorded click or key within 0.5s, whichever one it is. Past the first tightened beat it can pick the wrong event and show a false match, so trust Δ and Original spot only up to there.
- [ ] **Original spot** anchors copied into `move()`, and the **Real clicks** overlay agrees.

## By eye

- [ ] Focus appears on mouse down; results appear on mouse up. Carets blink in focused fields and stay solid while typing.
- [ ] The cursor shape changes where the element under it changes.
- [ ] Each shot at every studio size and at Fit window: nothing important cropped, text sharp at rest. On Phone the close shots still make their point. On Large and Fit, nothing is bigger than true size except deliberate close-ups.
- [ ] Pullbacks start while the cursor rests and finish before the result they reveal.
- [ ] Camera moves are few: count them; more than about three in a highlight needs a reason.
- [ ] The key reveal matches the recording frame by frame: same delays, no fade where the product switches at once, camera and cursor still.
- [ ] Both themes: card, product UI, page and shadows. Switching theme keeps the moment.
- [ ] Both themes, hovers and tints: each still reads, and a darkening hover still darkens. Ramps that flip in dark mode break both.
- [ ] Edges at every shot: no hairline seams where a sheet meets the app under it, no sliver of background beside the window, no text cut in half by the window's bottom edge, and rules in the product's border color rather than a dark grey.
- [ ] Small glyphs measured, not eyeballed: a check mark's center within 0.25 px of its box's, at true size.
- [ ] The built site, not just the studio. Run `pnpm build`, then `pnpm serve`. The site's own CSS can reach into a scene; its SVG reset once stacked icons and pushed a check mark off center.
- [ ] Visitor player: pauses off screen and in a hidden tab, and keeps an explicit pause. An explicit play starts it even with part of the card off screen. At Large in a short window, it plays once the card fills the window. Reduced motion shows the static pose. No console errors after a reload.

## Handoff

- [ ] Every direction in Patrick's brief is built, or the handoff says why not.
- [ ] No code copied from another scene. Anything shared was extracted, both scenes' spec Components tables say where it went, and the original scene's Checks panel values are unchanged.
- [ ] Product UI that another video or thumbnail could show lives in `products/<product>` and is props-only.
- [ ] Existing icons and Patrick's files were used where they exist. Anything traced passes the overlay check, and Patrick has the overlay sheet. Logos come from his original artwork.
- [ ] Images are exported for the final shot list: twice the largest size any shot shows them, no bigger.
- [ ] `pnpm typecheck` and `pnpm build` pass.
- [ ] `spec.md` beat table matches the built timeline; deliberate changes and gaps are listed.
- [ ] You told Patrick what you could not verify.
