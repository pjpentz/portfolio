import { clamp01, smooth, spring, type Script } from '@portfolio/demo-engine';

const easeOut = spring(4);

/**
 * Scene state at time t, derived only from the timeline. Mirrors the apps:
 * Figma takes focus on mouse down, and clicks act on mouse up.
 */
export function sceneState(s: Script, t: number) {
  const done = (id: string) => s.done(id, t);
  const down = (id: string) => s.started(id, t);
  // The loop's return: the board dissolves and Finder comes back, editorially.
  const reset = s.progress('reset', t, smooth);

  const dragging = down('grab') && !done('grab');
  // macOS shows the drag image once the mouse starts moving.
  const dragImage = dragging ? clamp01((t - s.time('grab') - 0.08) / 0.1) : 0;

  // Figma redraws the canvas at the board's zoom in one frame, as in the recording.
  const reveal = done('reveal') ? 1 : 0;
  // Figma's full-screen window covers Finder once a click brings it to the front.
  const finder = down('marquee') ? s.progress('finderBack', t, smooth) : 1;
  const panelOpen = done('openActions') && !done('pluginRuns');

  return {
    finder,
    dragging,
    dragImage,
    /** The import grid fades in, then gives way to the board. */
    imported: s.progress('import', t, easeOut) * (1 - reveal),
    marqueeActive: down('marquee') && !done('marquee'),
    /** Figma keeps the selection until the plugin replaces it. */
    selected: done('marquee') && reveal === 0,
    panel: panelOpen ? s.progress('panelIn', t, easeOut) : 0,
    board: reveal * (1 - reset),
  };
}

export type SceneState = ReturnType<typeof sceneState>;
