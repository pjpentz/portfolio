import { caretVisible, type Point, type Rect } from '@portfolio/demo-engine';
import { target, useDemo } from '@portfolio/demo-engine/react';
import { Board } from './Board.tsx';
import { ActionsPanel, ALL_IMPORTED, ImportGrid, Marquee, Selection, Toolbar, touching } from './Figma.tsx';
import { DragImage, Finder } from './Finder.tsx';
import { SPOTS, WORLD } from './script.ts';
import { sceneState } from './state.ts';

/** An invisible canvas point the cursor can aim at. */
function Spot({ name, at }: { name: string; at: Point }) {
  return <span className="gb-spot" style={{ left: at.x - 1, top: at.y - 1 }} {...target(name)} />;
}

const between = (a: Point, b: Point): Rect => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(b.x - a.x), height: Math.abs(b.y - a.y) });

export function World() {
  const { t, script, hovered, pressed, probing, cursor } = useDemo();
  const state = sceneState(script, t);
  const marquee = state.marqueeActive && cursor ? between(SPOTS.marqueeFrom, cursor) : null;
  return (
    <div className="gb-world">
      {/* Screenshots carry no targets, so the engine's measuring copies skip them. */}
      {!probing && <ImportGrid opacity={state.imported} outlined={state.selected ? ALL_IMPORTED : touching(marquee)} />}
      {!probing && <Board opacity={state.board} />}
      {state.selected && <Selection />}
      {marquee && <Marquee rect={marquee} />}
      <Spot name="marqueeFrom" at={SPOTS.marqueeFrom} />
      <Spot name="marqueeTo" at={SPOTS.marqueeTo} />
      {/* While files are dragged over it, the whole canvas is a drop target with the copy cursor. */}
      {state.dragging && <span className="gb-drop" data-layer="1" style={{ width: WORLD.width, height: WORLD.height }} {...target('drop', 'dragCopy')} />}
      <Toolbar open={state.panel > 0} hovered={hovered} pressed={pressed} />
      {state.panel > 0 && <ActionsPanel progress={state.panel} caret={caretVisible(t, script.time('openActions.end'))} />}
      {state.finder > 0 && <Finder opacity={state.finder} />}
      {state.dragImage > 0 && cursor && <DragImage cursor={cursor} opacity={state.dragImage} />}
    </div>
  );
}
