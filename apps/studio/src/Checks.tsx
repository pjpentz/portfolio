import { activeSegment, checkClicks, cursorPosition, hoverSpans, largestCursorStep, layoutDrift, loopSeam, type CursorPath, type Layout, type Size } from '@portfolio/demo-engine';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { referenceCursorAt } from './reference.ts';
import type { StudioScene } from './scenes.ts';

/** Hovers shorter than this read as flashes rather than intent. */
const PASSING = 0.25;

export type Report = ReturnType<typeof buildReport>;

export function buildReport(scene: SceneDefinition, layout: Layout, path: CursorPath, stage: Size, reference?: StudioScene['reference']) {
  const shots = typeof scene.shots === 'function' ? scene.shots(stage) : scene.shots;
  return {
    clicks: checkClicks(scene.script, layout, path),
    passing: hoverSpans(scene.script, layout, path).filter(span => span.end - span.start < PASSING),
    seam: loopSeam(scene.script, shots, stage, path, scene.initialShot),
    step: largestCursorStep(scene.script, path),
    drift: reference ? cursorDrift(path, reference) : null,
    // The layout visitors get, against what the studio just measured.
    saved: scene.layout?.length ? layoutDrift(scene.layout, layout) : null,
  };
}

/**
 * Distance between our cursor and the recorded one, sampled at 30 fps and split by
 * whether ours is moving.
 */
function cursorDrift(path: CursorPath, reference: NonNullable<StudioScene['reference']>) {
  const resting: number[] = [];
  const moving: number[] = [];
  let worst = { px: 0, at: 0 };
  for (let t = 0; t <= reference.data.duration; t += 1 / 30) {
    const theirs = referenceCursorAt(reference, t);
    if (!theirs) continue;
    const ours = cursorPosition(path, t);
    const px = Math.hypot(ours.x - theirs.x, ours.y - theirs.y);
    (activeSegment(path, t) ? moving : resting).push(px);
    if (px > worst.px) worst = { px, at: t };
  }
  const median = (values: number[]) => {
    const sorted = [...values].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)] ?? 0;
  };
  return { resting: median(resting), moving: median(moving), worst };
}

export function Checks({ report, onSeek, onSave, saveNote }: { report: Report | null; onSeek: (t: number) => void; onSave: () => void; saveNote: string | null }) {
  if (!report) return <section className="studio-checks">Measuring…</section>;
  const misses = report.clicks.filter(c => c.moving || !c.lands);
  const seamless = report.seam.cursorPx < 0.5 && report.seam.cameraPx < 0.5 && report.seam.cameraScale < 1e-3;
  const at = (t: number) => <button type="button" className="studio-time" onClick={() => onSeek(t)}>{t.toFixed(2)}s</button>;
  return (
    <section className="studio-checks" aria-label="Automated checks">
      <div className={misses.length ? 'studio-bad' : 'studio-good'}>
        <strong>Clicks</strong>
        {misses.length === 0 ? `All ${report.clicks.length} land on their targets` : misses.map(c => <span key={c.id}>{c.id}: {c.moving ? 'cursor still moving' : `misses ${c.target}`} at {at(c.time)}</span>)}
      </div>
      <div className={report.passing.length ? 'studio-warn' : 'studio-good'}>
        <strong>Hover flashes</strong>
        {report.passing.length === 0 ? 'None' : report.passing.map(span => <span key={`${span.target}${span.start}`}>{span.target} {at(span.start)} for {Math.round((span.end - span.start) * 1000)}ms</span>)}
      </div>
      <div className={seamless ? 'studio-good' : 'studio-bad'}>
        <strong>Loop seam</strong>
        {seamless ? 'Seamless' : `cursor ${report.seam.cursorPx.toFixed(1)}px, camera ${report.seam.cameraPx.toFixed(1)}px / scale ${report.seam.cameraScale.toFixed(3)}`}
      </div>
      <div>
        <strong>Largest cursor step</strong>
        {report.step.px.toFixed(1)} world px at {at(report.step.at)}
      </div>
      <div className={!report.saved ? 'studio-warn' : report.saved.worst ? 'studio-bad' : 'studio-good'}>
        <strong>Saved layout</strong>
        {!report.saved && 'None yet. Visitors\' browsers would measure the scene themselves.'}
        {report.saved && !report.saved.worst && 'Matches the live measurement'}
        {report.saved?.worst && (
          <span>
            Stale: {report.saved.changed.length} target{report.saved.changed.length === 1 ? '' : 's'} changed. {report.saved.worst.target} at {at(report.saved.worst.t)}
            {Number.isFinite(report.saved.worst.px) ? ` moved ${report.saved.worst.px.toFixed(1)}px` : ' appeared, disappeared or changed cursor or layer'}
          </span>
        )}
        {(!report.saved || report.saved.worst) && <button type="button" onClick={onSave}>Save layout</button>}
        {saveNote && <span>{saveNote}</span>}
      </div>
      {report.drift && (
        <div>
          <strong>Cursor vs original</strong>
          median {report.drift.resting.toFixed(1)}px resting, {report.drift.moving.toFixed(1)}px moving; worst {report.drift.worst.px.toFixed(0)}px at {at(report.drift.worst.at)}
        </div>
      )}
    </section>
  );
}
