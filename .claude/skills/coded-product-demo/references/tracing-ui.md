# Tracing UI from a recording

Use this only for what you can't get any other way. First check the product repo and `products/<product>`, ask whether Patrick has the files, and look for an official kit. What's left, such as Figma's toolbar and menus, macOS windows or browser controls, gets traced. Patrick notices icons that are drawn from memory. In the board video the first set looked roughly right, and several turned out to be different shapes once checked. Figma's Move icon is a rounded kite, not a classic arrow. The Design mode icon is two rulers and a cursor. The AI actions use a filled sparkle. So when you trace, check every icon against the recording before the motion pass.

## Measure positions first

Pull a full-resolution frame and find where each control's ink starts and stops:

```sh
node tools/ink.ts scenes/<id>/reference/reference.mp4 --t 8.9 spans 335 913 865 943
```

Spans give button and icon centers to the half pixel and show the layout's rhythm. Figma's toolbar, for example, repeats every 57 px and puts each caret 1 px right of its slot's center. Build the layout from those numbers and check the rendered DOM against them; a half-pixel shift halves how much a 1 px stroke overlaps the recording.

## Read each icon's geometry

```sh
node tools/ink.ts <video> --t 8.9 runs 416.5 928 24          # rows
node tools/ink.ts <video> --t 8.9 runs 416.5 928 24 --cols   # columns
node tools/ink.ts <video> --t 8.9 runs 360 928 24 --light    # white icon on a blue button
```

Each line lists the strokes a half-pixel row crosses, as center (and width) in the icon's own box. Straight lines show up as a center that doesn't change; their first and last rows give the ends. Circles give a center and radius from their four extremes. Diagonals give a slope, and two fitted edges meet at a corner even when the rendered corner is rounded. Check for symmetry. Many icons mirror about the center or a diagonal, and averaging both sides beats measuring one.

Rebuild with plain primitives: lines, `rect` with `rx`, circles, rounded polygons (fillets from measured corner radii), a smoothed curve through sampled center points for freehand strokes, and filled shapes for solid marks. Keep the markup as plain strings in the scene's `iconPaths.ts`, as `scenes/gummygrab-board` does, so the overlay check can import it.

Sample stroke colors from the darkest ink. Video shifts colors slightly (Figma's `#f5f5f5` canvas reads as `#f3f0f2`), so prefer the product's known values where they exist.

## Check against the recording

Run `tools/icon-overlay.js` in the studio console; its header shows how. Each icon gets the recording, the trace and an overlay, with an overlap score. Video compression keeps a perfect trace near 0.95; aim for 0.8 or better. Light-on-dark icons score lower, so judge those by eye. When a nudge improves the centroid but lowers the score, keep the higher score. Send Patrick the overlay sheet with the handoff.

## Logos and brand marks

Use Patrick's original artwork, never a small extension or favicon PNG: a 32 px icon blurs in a 1.25× close shot on a 2× screen. Look in the product's asset folders (GummyGrab's are in `~/Documents/GummyGrab/Assets`) or ask. If the original is a raster, trace it to a vector from the largest version (500 px or more) and compare the two pixel by pixel before using it. Shared brand marks live in `products/<product>`, so every scene of that product gets the sharp one.
