// Converts a FocuSee project into reference.json: clicks, keys, cursor moves and
// zooms mapped onto the edited video's timeline. Run with Node 22+.
//
//   node tools/focusee-import.ts <project.focusee> <out/reference.json>
//
// FocuSee stores the raw screen recording plus input logs in process time. The
// project's play tracks trim and speed up the raw recording; the export is those
// tracks laid end to end. Everything here is converted to export seconds.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import type { Reference, Spring } from './reference-format.ts';

type PlayTrack = { begin: number; end: number; duration: number; speed: number };
type ZoomTrack = { begin: number; end: number; duration: number; zoomScale: number; zoomManualPoint: { x: number; y: number } };
type RawEvent = { processTimeMs: number; x: number; y: number; type: string; cursorId: string };
type RawKey = { processTimeMs: number; character: string; type: string };

const [projectArg, outArg] = process.argv.slice(2);
if (!projectArg || !outArg) {
  console.error('Usage: node tools/focusee-import.ts <project.focusee> <out/reference.json>');
  process.exit(1);
}
const project = resolve(projectArg);
const read = (path: string) => JSON.parse(readFileSync(join(project, path), 'utf8'));

const config = read('configure.focuseeproj');
const metadata = read('recording/metadata.json');
const display = metadata.recorders.find((r: { type: string }) => r.type === 'display').sessions[0];
const bounds = display.bounds as { x: number; y: number; width: number; height: number };
const videoStartMs = display.processTimeStartMs as number;
const rawDuration = display.durationMs / 1000;

// Play tracks store begin/end as fractions of the raw recording.
let cursor = 0;
const segments = (config.playTracks as PlayTrack[]).map(track => {
  const rawStart = track.begin * track.duration;
  const rawEnd = track.end * track.duration;
  const segment = { rawStart, rawEnd, editStart: cursor, speed: track.speed };
  cursor += (rawEnd - rawStart) / track.speed;
  return segment;
});
const duration = cursor;

const round = (n: number, places = 3) => Math.round(n * 10 ** places) / 10 ** places;
const rawSeconds = (ms: number) => (ms - videoStartMs) / 1000;
// Returns export time, or null when the moment was trimmed out.
function toEdit(raw: number): number | null {
  for (const s of segments) if (raw >= s.rawStart && raw <= s.rawEnd) return s.editStart + (raw - s.rawStart) / s.speed;
  return null;
}
// Positions become points inside the recorded area (logical pixels, not 2x video pixels).
const local = (e: { x: number; y: number }) => ({ x: round(e.x - bounds.x, 1), y: round(e.y - bounds.y, 1) });

const rawClicks = read('recording/mouseclicks.json') as RawEvent[];
const clicks: Reference['clicks'] = [];
for (let i = 0; i < rawClicks.length; i++) {
  const down = rawClicks[i];
  if (!down || down.type !== 'mouseDown') continue;
  const up = rawClicks.slice(i + 1).find(e => e.type === 'mouseUp');
  const t = toEdit(rawSeconds(down.processTimeMs));
  if (t === null) continue;
  const tUp = up ? toEdit(rawSeconds(up.processTimeMs)) : null;
  // A release away from the press is a drag (moving files, selecting, resizing).
  const drag = up && Math.hypot(up.x - down.x, up.y - down.y) > 3 ? { to: local(up) } : {};
  clicks.push({ t: round(t), up: tUp === null ? null : round(tUp), ...local(down), cursor: down.cursorId, ...drag });
}

const keys = (read('recording/keystrokes.json') as RawKey[])
  .filter(k => k.type === 'keyDown')
  .map(k => ({ t: toEdit(rawSeconds(k.processTimeMs)), key: k.character }))
  .filter((k): k is { t: number; key: string } => k.t !== null)
  .map(k => ({ t: round(k.t), key: k.key }));

// Moves are compact tuples: [t, x, y]. Cursor shape changes are listed separately.
const moves: [number, number, number][] = [];
const cursorShapes: { t: number; cursor: string }[] = [];
for (const m of read('recording/mousemoves.json') as RawEvent[]) {
  const t = toEdit(rawSeconds(m.processTimeMs));
  if (t === null) continue;
  const p = local(m);
  moves.push([round(t), p.x, p.y]);
  if (cursorShapes.at(-1)?.cursor !== m.cursorId) cursorShapes.push({ t: round(t), cursor: m.cursorId });
}

// Zoom tracks share the play-track fraction convention. Points are fractions of the recorded area.
const zooms = (config.zoomTracks as ZoomTrack[]).map(z => {
  const start = toEdit(z.begin * z.duration) ?? 0;
  const end = toEdit(z.end * z.duration) ?? duration;
  return { start: round(start), end: round(end), scale: round(z.zoomScale), point: { x: round(z.zoomManualPoint.x * bounds.width, 1), y: round(z.zoomManualPoint.y * bounds.height, 1) } };
});

const springs = config.motion as { screenMovementSpring: Spring; mouseMovementSpring: Spring };
const reference: Reference = {
  source: { project: projectArg, rawDuration: round(rawDuration), recordingScale: display.recordingScale, recordedArea: { width: bounds.width, height: bounds.height } },
  duration: round(duration),
  segments: segments.map(s => ({ rawStart: round(s.rawStart), rawEnd: round(s.rawEnd), editStart: round(s.editStart), speed: s.speed })),
  springs: { camera: springs.screenMovementSpring, cursor: springs.mouseMovementSpring },
  zooms,
  clicks,
  keys,
  cursorShapes,
  moves,
};
mkdirSync(dirname(resolve(outArg)), { recursive: true });
writeFileSync(resolve(outArg), JSON.stringify(reference, null, 1).replace(/\[\n\s+([\d.-]+),\n\s+([\d.-]+),\n\s+([\d.-]+)\n\s+\]/g, '[$1, $2, $3]'));
console.log(`${outArg}: ${round(duration)}s, ${clicks.length} clicks, ${keys.length} keys, ${moves.length} moves, ${zooms.length} zooms`);
