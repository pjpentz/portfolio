import { cursorPosition, snapshotAt, type Point } from '@portfolio/demo-engine';
import type { StageFrame } from '@portfolio/demo-engine/react';
import { referenceCursorAt } from './reference.ts';
import type { StudioScene } from './scenes.ts';

export type OverlayOptions = { targets: boolean; path: boolean; reference: boolean };

export function Overlay({ frame, options, reference }: { frame: StageFrame; options: OverlayOptions; reference?: StudioScene['reference'] }) {
  const { view, stage, layout, time, path, cursor } = frame;
  const toStage = (p: Point) => ({ x: view.x + p.x * view.scale, y: view.y + p.y * view.scale });
  const snapshot = layout ? snapshotAt(layout, time) : null;
  const ghost = reference && options.reference ? referenceCursorAt(reference, time) : null;

  const pathPoints: string[] = [];
  if (options.path && path) {
    for (const segment of path.segments) {
      if (segment.end < time - 2 || segment.start > time + 2) continue;
      for (let i = 0; i <= 24; i++) {
        const p = toStage(cursorPosition(path, segment.start + ((segment.end - segment.start) * i) / 24));
        pathPoints.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
      }
    }
  }

  return (
    <svg className="studio-overlay" width={stage.width} height={stage.height} aria-hidden="true">
      {options.targets && snapshot && Object.entries(snapshot.targets).map(([name, box]) => {
        const a = toStage({ x: box.rect.x, y: box.rect.y });
        const hot = frame.hovered.includes(name);
        return (
          <g key={name} className={hot ? 'is-hot' : undefined}>
            <rect x={a.x} y={a.y} width={box.rect.width * view.scale} height={box.rect.height * view.scale} />
            {hot && <text x={a.x + 2} y={a.y - 4}>{name}{box.cursor ? ` · ${box.cursor}` : ''}</text>}
          </g>
        );
      })}
      {pathPoints.length > 0 && <polyline className="studio-path" points={pathPoints.join(' ')} />}
      {options.reference && reference?.data.clicks.map((click, i) => {
        const p = toStage(reference.toWorld(click));
        const near = Math.abs(click.t - time) < 0.35;
        return <circle key={i} className={near ? 'studio-ref-click is-near' : 'studio-ref-click'} cx={p.x} cy={p.y} r={near ? 7 : 4} />;
      })}
      {ghost && (() => {
        const p = toStage(ghost);
        return <circle className="studio-ghost" cx={p.x} cy={p.y} r={9} />;
      })()}
      {cursor && options.targets && (() => {
        const p = toStage(cursor);
        return <path className="studio-hotspot" d={`M${p.x - 6} ${p.y}h12M${p.x} ${p.y - 6}v12`} />;
      })()}
    </svg>
  );
}
