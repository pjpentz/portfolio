import { caretVisible, clamp01, cursorEase, cursorShown, hoverTracker, smooth, type CursorWindow, type Script } from '@portfolio/demo-engine';
import {
  at,
  LiveVisualizer,
  LoaderVisualizer,
  overlayEase,
  reviewVideo as sample,
  scriptedVoice,
  SHORTCUTS,
  type RecordingPillProps,
  type ReviewBlock,
  type ReviewTarget,
  type ReviewText,
  type Tween,
} from '@portfolio/ui-saywave';
import { script, SPEECH, VOICE, WINDOW_OPEN } from './script.ts';

const time = (ref: string) => script.time(ref);
const hover = hoverTracker(script);

// Moments the product state changes, read once from the timeline.
const PILL_IN = time('pillIn');
const STOP = time('stopReview');
const PILL_OUT = time('pillOut');
const GONE = time('pillOut.end');
const OPEN = time('open');
const CLEAR_END = time('clear.end');

// The take: one scripted voice, the whole email on the collapsed meter.
export const voice = scriptedVoice([SPEECH], VOICE);

// Collapsed Stitches in Ink & Coral. The meter is the compact visualizer all the way.
const live = new LiveVisualizer({ styleId: sample.setup.styleId, start: PILL_IN, voice, presentation: () => 'compact', seed: 'v03-stitches' });
const loader = new LoaderVisualizer({ styleId: sample.setup.styleId, start: STOP, from: live, presentation: 'compact' });

/** The pill and the visualizer's canvases. Nothing hovers it: the stop is a shortcut. */
export function pillState(t: number) {
  const phase: RecordingPillProps['phase'] = t < STOP ? 'recording' : t < PILL_OUT ? 'processing' : 'exiting';
  const pill: Omit<RecordingPillProps, 'visualizer'> & { visible: boolean } = {
    visible: t >= PILL_IN && t < GONE,
    phase,
    layout: 'collapsed',
    layoutSince: Infinity,
    presence: t < PILL_OUT ? { on: true, since: t - PILL_IN } : { on: false, since: t - PILL_OUT },
    hover: at(false),
    stopped: { on: t >= STOP, since: t >= STOP ? t - STOP : Infinity },
    seconds: 0,
    refinementLabel: 'No transform',
    modelLabel: null,
    transformsAvailable: true,
  };
  return { pill, visualizer: { live, loader, paletteId: sample.setup.paletteId } };
}

// The document. Each segment is a stretch of the transcript that an edit starts
// or ends at, so the text always joins back to the sample's transcript.
const [saywave, day] = sample.corrections;
type SegmentId = 'head' | 'name' | 'mid' | 'day' | 'end';
const SOURCE: Record<SegmentId, string> = {
  head: 'Hi Hitesh, can you send notes on ',
  name: saywave.from,
  mid: ' by ',
  day: day.from,
  end: '?',
};
/** Cursor targets on single words, so each box is tight even when the paragraph wraps. */
const TARGETS: Partial<Record<SegmentId, string>> = { name: 'review.sayWave', day: 'review.day' };
const ORDER: SegmentId[] = ['head', 'name', 'mid', 'day', 'end'];
if (ORDER.map(id => SOURCE[id]).join('') !== sample.transcript) throw new Error('The document segments no longer join to the sample transcript');
if (ORDER.map(id => (id === 'name' ? saywave.to : id === 'day' ? day.to : SOURCE[id])).join('') !== sample.edited) throw new Error('The edits no longer give the sample’s edited text');

const firstKey = (id: string) => {
  const step = script.get(id);
  if (step.kind !== 'type') throw new Error(`${id} must be a type step`);
  return step.keys[0] ?? step.start;
};
const SAY_KEY = firstKey('typeSaywave');
const DAY_KEY = firstKey('typeDay');

// Edit moments. Focus and selection change on mouse down; commands run on mouse up.
const SEL_SAY_UP = time('dragSay.end');
const DAY_SELECT = time('day2');
const COPY_DOWN = time('copy');
const COPY_UP = time('copy.end');
/** Mail comes to the front on the title bar's mouse down, as macOS raises windows. */
const RAISE = time('raise');
const PASTE = time('paste');
const CLEAR = time('clear');
/** SelectionToolbar waits 50 ms after the last selection change before it appears. */
const TOOLBAR_DELAY = 0.05;

/** How much of a drag's selection has grown: the cursor's own easing, so the highlight follows it. */
const drag = (id: string, t: number) => script.progress(id, t, cursorEase);

/** Which characters are selected in each segment at t. */
function selection(t: number): Partial<Record<SegmentId, readonly [number, number]>> {
  if (t >= script.get('selSay').start && t < SAY_KEY) return { name: [0, Math.ceil(SOURCE.name.length * drag('dragSay', t))] };
  if (t >= DAY_SELECT && t < DAY_KEY) return { day: [0, SOURCE.day.length] };
  return {};
}

/** Where the caret sits, as the segment it comes before, and when it last moved. */
function caret(t: number): { before: SegmentId; since: number } | null {
  if (t >= SAY_KEY && t < time('day1')) return { before: 'mid', since: script.lastKey('typeSaywave', t) };
  if (t >= DAY_KEY && t < COPY_DOWN) return { before: 'end', since: script.lastKey('typeDay', t) };
  return null;
}

/**
 * Editorial depth: the window behind recedes, so the one in front, where the
 * work is, stands out. Mail recedes as Review opens, over Review's own 0.22 s
 * open; Review recedes as Mail comes forward, over 0.2 s. These give how far
 * each has receded, 0 to 1; how much that dims is per theme, in World.
 */
const recede = (since: number, seconds: number) => overlayEase(clamp01(since / seconds));

/**
 * How far each window dims once fully receded. Mail's neutral page sits close
 * to the dark desktop, so in dark mode it needs a deeper dim to read as behind.
 */
export const RECEDE_DEPTH = { mail: { light: 0.4, dark: 0.6 }, review: { light: 0.4, dark: 0.4 } } as const;

/** The Review window's props at t. */
export function reviewState(t: number) {
  const selected = selection(t);
  const place = caret(t);
  const typedText = (id: SegmentId) =>
    id === 'name' && t >= SAY_KEY ? script.text('typeSaywave', t) : id === 'day' && t >= DAY_KEY ? script.text('typeDay', t) : SOURCE[id];
  const text = (id: SegmentId): ReviewText => ({
    kind: 'text',
    text: typedText(id),
    ...(selected[id] ? { selected: selected[id] } : {}),
    ...(TARGETS[id] ? { target: TARGETS[id] } : {}),
  });
  const blocks: ReviewBlock[] = [
    {
      kind: 'paragraph',
      inline: ORDER.flatMap(id => [...(place && caretVisible(t, place.since) && place.before === id ? [{ kind: 'caret' as const }] : []), text(id)]),
    },
  ];

  const toolbar = (t >= SEL_SAY_UP + TOOLBAR_DELAY && t < SAY_KEY) || (t >= DAY_SELECT + TOOLBAR_DELAY && t < DAY_KEY);

  // Copy's tooltip shows 400 ms into a hover and goes with it.
  const copyHover = hover.at('review.copy', t);
  const tooltip: Tween = copyHover.on ? (copyHover.since >= 0.4 ? { on: true, since: copyHover.since - 0.4 } : at(false)) : { on: false, since: copyHover.since };

  // The window opens with macOS's short zoom-and-fade, and closes with the loop's rise.
  const opening = overlayEase(clamp01((t - OPEN) / WINDOW_OPEN));
  const closing = 1 - smooth(script.progress('clear', t));
  return {
    visible: t >= OPEN && t < CLEAR_END,
    blocks,
    toolbar,
    // The app shows the check for 1.2 s. It is still showing when Mail comes forward.
    copied: t >= COPY_UP,
    hover: (name: ReviewTarget) => hover.at(name, t),
    pressed: (name: ReviewTarget) => script.pressed(name, t),
    tooltip,
    opacity: opening * closing,
    receded: t >= RAISE ? recede(t - RAISE, 0.2) : 0,
    scale: 0.97 + 0.03 * opening,
  };
}

/**
 * Mail: in front until Review opens, behind it while Review is the key window,
 * in front again from the title bar's mouse down. The paste lands in one frame,
 * and the loop's editorial clear fades it, so the last frame matches the first.
 */
export function mailState(s: Script, t: number) {
  const pasted = t >= PASTE && !s.done('clear', t);
  const clearing = s.started('clear', t);
  const returns = Math.max(CLEAR_END, s.duration - 0.3);
  const caretSince = t >= returns ? returns : clearing ? CLEAR : pasted ? PASTE : RAISE;
  return {
    front: t < OPEN || t >= RAISE,
    /** Behind Review it recedes; brought forward, it comes back as fast. */
    receded: t < OPEN ? 0 : t < RAISE ? recede(t - OPEN, WINDOW_OPEN) : 1 - recede(t - RAISE, 0.2),
    /** Above Review for the cursor too, while Review is still drawn behind it. */
    raised: t >= RAISE && t < CLEAR_END,
    caret: t < OPEN ? caretVisible(t, 0) : t >= RAISE ? caretVisible(t, caretSince) : false,
    body: { text: pasted ? sample.edited : '', opacity: 1 - smooth(s.progress('clear', t)), clearing },
  };
}

/**
 * The cursor shows only while the hand is on the mouse. It comes in as it sets
 * out for the first edit, and like macOS's it hides at the first keystroke, with
 * no fade, and comes back when the mouse moves: through each edit's typing, and
 * from ⌘V on. Every stretch here ends at a keystroke.
 */
const CURSOR_SHOWN: CursorWindow[] = [
  [script.get('move:review.sayWave').start, SAY_KEY, 'key'],
  [script.get('move:review.day').start, DAY_KEY, 'key'],
  [script.get('move:review.copy').start, PASTE, 'key'],
];
export const cursorOpacity = (t: number) => cursorShown(CURSOR_SHOWN, t, 0.15);

export function sceneState(s: Script, t: number) {
  return { ...pillState(t), review: reviewState(t), mail: mailState(s, t) };
}
