// Motion tokens. Figma has no motion variables, so motion is written here, and
// tools/tokens.ts generates the --motion-* variables in tokens.css from this file.
// Edit values here only. CSS reads the variables; Motion code imports
// `motionTokens` (named so it never shadows `motion` from motion/react).
//
// Tokens marked "Lab" tune the Mood lab (apps/site/app/lab) and its comparison
// options. When Mood moves into production, the ones it keeps lose the label and
// the rest go with the lab.

/**
 * Milliseconds. `timing` marks a value that isn't how long one thing moves: the
 * gap between items in a stagger, a time constant that smooths a value toward
 * its target, or a wait before something shows. The design system page lists
 * those apart from the duration scale.
 */
export type Duration = { value: number; description: string; timing?: 'stagger' | 'smoothing' | 'delay' };
/** A cubic Bézier curve: the four numbers of cubic-bezier(). Motion accepts the array as `ease`. */
export type Easing = { value: readonly [number, number, number, number]; description: string };
/**
 * A Motion spring, either by feel (how long it appears to take, in seconds, and how
 * much it overshoots) or by physics (stiffness, damping and mass, for tuning that
 * was found by hand and must not drift).
 */
export type Spring = {
  value: { visualDuration: number; bounce: number } | { stiffness: number; damping: number; mass: number };
  description: string;
};
/**
 * A plucked line of type, as a string of letters: each letter is pulled toward its
 * neighbours (`tension`) and back to its baseline (`anchor`), loses speed to
 * `damping`, and the pointer presses it at most `depth` pixels. Motion has no
 * coupled springs, so the home headline's string simulation reads these directly.
 */
export type StringTuning = { value: { tension: number; anchor: number; damping: number; depth: number }; description: string };

export const motionTokens = {
  duration: {
    fast: { value: 120, description: 'Hover and press feedback: color, background and border changes.' },
    base: { value: 200, description: 'Reveals: tooltips, experience chevrons and player controls appearing.' },
    slow: { value: 320, description: 'Content entering the page, such as expanded experience details.' },
    settle: { value: 500, description: 'Something new rolling into place after a setting changes: a display control\'s new icon, the headline\'s new words.' },
    load: { value: 1000, description: 'A chart\'s data loading into place, such as a bar growing, eased with coast as charting libraries do. The MBC videos\' charts load over the same second.' },
    breathe: { value: 1800, description: 'A card still loading: its surface breathes gently up and down, once per breath, until the still, scene or image arrives.' },
    sweep: { value: 1400, description: 'A light passing once across the home headline when music starts.' },
    roomLightIn: { value: 750, description: 'After hours: the soft light under the pointer coming up as the pointer enters the room.' },
    roomLightOut: { value: 2400, description: 'After hours: the soft light under the pointer fading after the pointer leaves the room.' },
    handoffSun: { value: 1000, description: 'The music\'s sun lifting out of the home hero\'s Music button, crossing the page and setting into the display rail\'s, as one move.' },
    sunDown: { value: 500, description: 'The music\'s sun going down when music pauses. The Music button\'s hover waits this long after a pause, so the pointer still on it doesn\'t cover the sun.' },
    letterLeave: { value: 14, timing: 'stagger', description: 'The gap between letters leaving one after another as the headline\'s words roll out.' },
    letterArrive: { value: 26, timing: 'stagger', description: 'The gap between letters rising in one after another as the headline\'s new words roll in, so they read as one wave.' },
    loadingDelay: { value: 350, timing: 'delay', description: 'How long anything loading waits before it shows: a demo, before its loading pill appears; a card with nothing drawn yet, before it breathes; a page change, before the bar at the top of the window appears; or the first song after a press on Music, before an arc goes round its button. Fast connections finish well within it, so loading never flashes on Wi-Fi.' },
    pageLoading: { value: 10000, description: 'The bar at the top of the window travelling while a page is slow to arrive. Eased with enter, it covers most of its way in the first two seconds, then slows to a stop short of the end, so it never finishes or loops before the page does.' },
    songLoading: { value: 1600, description: 'One lap of the arc that goes round the Music button while the first song is on its way.' },
    demoLoading: { value: 1600, description: 'One lap of the arc that goes round a demo\'s loading pill while the scene is on its way.' },
    giggle: { value: 640, description: 'Lab: a tickled letter giggling (Literal headline, Cupcake).' },
    scramble: { value: 1300, description: 'Lab: "Product" shuffling into an anagram and solving itself (Literal headline). Its steps are keyframe offsets within it.' },
  },
  easing: {
    standard: { value: [0.2, 0, 0, 1], description: 'State changes between two resting states.' },
    enter: { value: [0.16, 1, 0.3, 1], description: 'Elements arriving. Fast start, long settle.' },
    exit: { value: [0.4, 0, 1, 1], description: 'Elements leaving. Gentle start, quick finish.' },
    coast: { value: [0.33, 1, 0.68, 1], description: 'A long travel that leaves at speed and coasts to a stop, such as the light sweeping across the headline.' },
    linear: { value: [0, 0, 1, 1], description: 'An even speed, for something going round and round, such as the arc on the Music button while a song loads, or in a demo\'s loading pill.' },
    decelerate: { value: [0, 0, 0.58, 1], description: 'Quick, then slowing: a letter rising into a hop, or a giggle dying away. Exit is its mirror for the fall.' },
  },
  spring: {
    roomFollow: { value: { stiffness: 70, damping: 17, mass: 1 }, description: 'After hours: the soft light following the pointer, a little behind it. Critically damped, so it never overshoots.' },
    trail: { value: { stiffness: 9200, damping: 480, mass: 1 }, description: 'Lab: Lens and Glint following the pointer. Heavily damped, so it trails about 50 ms behind and never overshoots.' },
    open: { value: { stiffness: 2780, damping: 264, mass: 1 }, description: 'Lab: the Lens opening and closing, and the Blob turning to face its travel. Heavily damped, about 90 ms behind.' },
    swell: { value: { stiffness: 1125, damping: 168, mass: 1 }, description: 'Lab: the Blob forming and fading. Heavily damped, about 140 ms behind.' },
    glide: { value: { stiffness: 150, damping: 22, mass: 1 }, description: 'Lab: the Blob gliding after the pointer. Nearly critically damped, so it never jolts.' },
    droplet: { value: { stiffness: 70, damping: 7, mass: 1 }, description: 'Lab: the Blob drawing into a teardrop with speed and settling through one soft squash, like water.' },
  },
  string: {
    tight: { value: { tension: 1400, anchor: 140, damping: 70, depth: 3 }, description: 'The home headline with music off: the letters hold together as the pointer passes, and settle at once with almost no ring.' },
    ringing: { value: { tension: 650, anchor: 45, damping: 7, depth: 4 }, description: 'The home headline with music on: a plucked line keeps ringing after the pointer lets go, as its note does.' },
  },
} as const satisfies {
  duration: Record<string, Duration>;
  easing: Record<string, Easing>;
  spring: Record<string, Spring>;
  string: Record<string, StringTuning>;
};

export type DurationName = keyof typeof motionTokens.duration;
export type EasingName = keyof typeof motionTokens.easing;
export type SpringName = keyof typeof motionTokens.spring;
export type StringName = keyof typeof motionTokens.string;

/** A duration in seconds, the unit Motion uses: seconds('base') → 0.2. */
export const seconds = (name: DurationName) => motionTokens.duration[name].value / 1000;

/** A spring transition for Motion: transition={spring('glide')}. */
export const spring = (name: SpringName) => ({ type: 'spring' as const, ...motionTokens.spring[name].value });
