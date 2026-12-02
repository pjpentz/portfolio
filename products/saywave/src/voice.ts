import { SILENT_VOICE_FEATURES, type VoiceFeatures } from './vendor/common/voiceFeatures.ts';
import { FPS, frameOf, SeededRandom } from './visualizer/replay.ts';

/**
 * Scripted voices for the demos. Every visualizer reads VoiceFeatures, the small
 * description of speech that Saywave's VoiceFeatureAnalyzer derives from the
 * microphone. A demo has no microphone, so this builds the same features from
 * words placed on the timeline.
 *
 * Each word becomes syllables with an attack, a vowel and a release, sized and
 * spaced like ordinary dictation (about five syllables a second). The analyzer's
 * own followers then shape them: the 35 ms attack and 140 ms release of its
 * envelope, its speech gate (open after 25 ms of voice, closed after 160 ms of
 * quiet), its 75 ms onset cooldown and 100 ms onset decay, its 650 ms peak hold
 * and its 120 ms band balance. Given the same words, the track is always the same.
 */

/**
 * Words spoken from a scene time. Punctuation adds the pause it would in speech.
 * `pace`, when given, replaces the take's pace for this run, for a phrase said
 * more slowly than the rest.
 */
export type Utterance = { start: number; text: string; pace?: number };

export type WordTiming = { text: string; start: number; end: number };

export interface VoiceTrack {
  /** Features for a frame on the global 60 fps grid (scene time × 60). */
  at(frame: number): VoiceFeatures;
  /** When each word starts and ends, in scene seconds: for captions and timing. */
  readonly words: readonly WordTiming[];
  /** Scene time the last word ends. */
  readonly end: number;
}

type Syllable = { start: number; end: number; amplitude: number; fricative: boolean; flux: number };

const FRICATIVE = /^(s|sh|ch|f|th|z|x|c(?=[eiy]))/;
const VOWEL_GROUP = /[aeiouy]+/g;

function syllablesOf(word: string): string[] {
  const lower = word.toLowerCase().replace(/[^a-z']/g, '');
  if (!lower) return [];
  // Vowel groups, with a silent final e ("mode", "parade") folded into the one before.
  const groups = [...lower.matchAll(VOWEL_GROUP)].map(m => m.index ?? 0);
  if (groups.length > 1 && lower.endsWith('e') && !lower.endsWith('le') && groups.at(-1) === lower.length - 1) groups.pop();
  if (groups.length === 0) return [lower];
  // Split before each vowel group's leading consonant, keeping clusters with the following vowel.
  const parts: string[] = [];
  let from = 0;
  for (let i = 1; i < groups.length; i++) {
    const vowel = groups[i] ?? lower.length;
    const cut = Math.max(from + 1, vowel - 1);
    parts.push(lower.slice(from, cut));
    from = cut;
  }
  parts.push(lower.slice(from));
  return parts;
}

/**
 * `pace` scales the speaking rate: 1 is ordinary dictation, below 1 is slower,
 * stretching every syllable and pause alike. The random draws don't change, so a
 * take keeps its shape at any pace.
 */
export function scriptedVoice(utterances: readonly Utterance[], options: { seed?: string; pace?: number } = {}): VoiceTrack {
  const random = new SeededRandom(options.seed ?? 'saywave-voice');
  const vary = (spread: number) => 1 + (random.next() * 2 - 1) * spread;
  const syllables: Syllable[] = [];
  const words: WordTiming[] = [];

  for (const utterance of utterances) {
    const pace = utterance.pace ?? options.pace ?? 1;
    let at = utterance.start;
    const tokens = utterance.text.split(/\s+/).filter(Boolean);
    tokens.forEach((token, index) => {
      const parts = syllablesOf(token);
      const last = index === tokens.length - 1;
      const start = at;
      parts.forEach((part, i) => {
        const stressed = i === 0;
        const length = (0.17 * vary(0.18) * (stressed && parts.length > 1 ? 1.12 : 1) * (last ? 1.15 : 1)) / pace;
        // Speech softens toward the end of a phrase; stressed syllables lead.
        const amplitude = Math.min(0.95, (0.62 + random.next() * 0.26) * (stressed ? 1 : 0.86) * (last ? 0.88 : 1));
        syllables.push({ start: at, end: at + length, amplitude, fricative: FRICATIVE.test(part), flux: 0.05 + random.next() * 0.1 });
        at += length + (i < parts.length - 1 ? 0.015 / pace : 0);
      });
      words.push({ text: token, start, end: at });
      const pause = /[.?!]$/.test(token) ? 0.34 : /[,;:…]$/.test(token) ? 0.22 : 0.055 * vary(0.5);
      at += pause / pace;
    });
  }

  const end = words.at(-1)?.end ?? 0;
  const first = frameOf((utterances[0]?.start ?? 0) - 0.25);
  const last = frameOf(end + 1);
  // The frames are built on the first `at`, not here: a voice made only for its
  // word timings, such as a script measuring each line, never builds them.
  let rendered: { frames: VoiceFeatures[]; quietAfter: VoiceFeatures } | undefined;
  const render = () => {
    const frames: VoiceFeatures[] = [];
    const dt = 1 / FPS;
    const expFollow = (current: number, goal: number, seconds: number) => current + (goal - current) * (1 - Math.exp(-dt / seconds));

    let envelope = 0;
    let peak = 0;
    let onset = 0;
    let onsetSerial = 0;
    let cooldown = 0;
    let previousTarget = 0;
    let active = false;
    let candidate = 0;
    let silence = 0;
    let low = SILENT_VOICE_FEATURES.low;
    let mid = SILENT_VOICE_FEATURES.mid;
    let high = SILENT_VOICE_FEATURES.high;
    let cursor = 0;

    for (let frame = first; frame <= last; frame++) {
      const t = frame / FPS;
      while (cursor < syllables.length && (syllables[cursor]?.end ?? Infinity) + 0.1 < t) cursor++;
      // The loudest syllable sounding at t: a soft attack, a vowel with a little
      // vibrato, then a release into the next syllable or silence.
      let target = 0;
      let fricative = false;
      let flux = 0;
      for (let i = cursor; i < syllables.length; i++) {
        const s = syllables[i];
        if (!s || s.start > t) break;
        const into = t - s.start;
        const attack = Math.min(1, into / 0.045);
        const release = t <= s.end ? 1 : Math.max(0, 1 - (t - s.end) / 0.07);
        const shape = attack * attack * (3 - 2 * attack) * release;
        const value = s.amplitude * shape * (1 + 0.06 * Math.sin(into * 2 * Math.PI * 5.5));
        if (value > target) {
          target = value;
          fricative = s.fricative && into < (s.end - s.start) * 0.35;
          flux = into < 0.05 ? s.flux : 0.01;
        }
      }

      if (target > 0.04) {
        const goal = fricative ? [0.12, 0.38, 0.5] : [0.3, 0.55, 0.15];
        low = expFollow(low, goal[0] ?? 0, 0.12);
        mid = expFollow(mid, goal[1] ?? 0, 0.12);
        high = expFollow(high, goal[2] ?? 0, 0.12);
        const total = low + mid + high;
        low /= total;
        mid /= total;
        high /= total;
      }

      envelope = expFollow(envelope, target, target > envelope ? 0.035 : target > 0.02 ? 0.14 : 0.09);

      if (!active) {
        if (target >= 0.055) candidate += dt;
        else candidate = Math.max(0, candidate - dt * 0.5);
        if (candidate >= 0.025) {
          active = true;
          candidate = 0;
          silence = 0;
        }
      } else {
        if (target < 0.035) silence += dt;
        else silence = 0;
        if (silence >= 0.16) active = false;
      }

      cooldown = Math.max(0, cooldown - dt);
      onset *= Math.exp(-dt / 0.1);
      const rise = Math.max(0, target - previousTarget);
      const strength = Math.min(1, rise * 5.5 + flux * 3.2);
      if (target >= 0.08 && strength >= 0.14 && cooldown === 0) {
        onset = Math.max(onset, strength);
        onsetSerial++;
        cooldown = 0.075;
      }
      previousTarget = target;
      peak = Math.max(envelope, peak * Math.exp(-dt / 0.65));

      frames.push({
        level: active ? Math.min(1, envelope) : 0,
        peak: active ? Math.min(1, peak) : 0,
        onset: active ? Math.min(1, onset) : 0,
        onsetSerial,
        speechActive: active,
        low,
        mid,
        high,
      });
    }

    const quietAfter: VoiceFeatures = { ...SILENT_VOICE_FEATURES, onsetSerial, low, mid, high };
    return { frames, quietAfter };
  };
  return {
    words,
    end,
    at(frame: number) {
      const index = Math.round(frame) - first;
      if (index < 0) return SILENT_VOICE_FEATURES;
      rendered ??= render();
      return rendered.frames[index] ?? rendered.quietAfter;
    },
  };
}
