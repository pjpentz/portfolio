/**
 * The one sample record behind every Saywave video, so the four never disagree.
 * Copy, names, times and settings come from here; scenes don't restate them.
 *
 * The story across the videos: Patrick is finishing the Saywave beta, which
 * ships Friday, and can't leave the loader alone. He picks the beta's
 * visualizer, deciding as he talks, and Polish tidies what he said (01). He
 * tells Maya in Slack the loader looks good and asks to ship Friday (02), and
 * asks Hitesh, a friend testing the beta, for notes. Whisper hears "Friday",
 * and Patrick moves it to Thursday so the notes land before the cut, an edit
 * only he could make (03). Hitesh sets Saywave up and makes his first
 * dictation (04). The loader comes up in the words of 02 and 04; in 01 and 03
 * it's on screen.
 */
import { refinementModelLabel } from './refinementModel.ts';
import type { VisualizerPaletteId, VisualizerStyleId } from './vendor/common/types/visualizer.ts';
import type { OverlayLayout } from './vendor/common/overlayGeometry.ts';

/** Transform choices: the product's DEFAULT_PROMPTS (main/features/settings/DefaultPrompts.ts), names and ids only. */
export const TRANSFORMS = [
  { id: 'polish', name: 'Polish' },
  { id: 'notes', name: 'Notes' },
  { id: 'messaging', name: 'Messaging' },
  { id: 'vibe_coding', name: 'Vibe coding' },
] as const;

/**
 * The model the default transforms run with. None of DEFAULT_PROMPTS sets one, so
 * the app falls back to its default, GPT-5.6 Luna. The expanded pill's chip
 * prints it after the transform's name, as "Polish (GPT-5.6 Luna)".
 */
export const TRANSFORM_MODEL = refinementModelLabel(undefined);

/**
 * Shortcut labels as the overlay prints them: formatAcceleratorLabel applied to
 * DEFAULT_SHORTCUT_VALUES (common/shortcutCapture.ts, common/types/shortcuts.ts).
 */
export const SHORTCUTS = {
  start: '⌥ Space',
  stopInsert: '⌥ Space',
  stopReview: '⇧ Space',
  cancel: 'Esc',
} as const;

/** The app's defaults (common/types/visualizer.ts) and the overlay's default layout. */
export const APP_DEFAULTS: { layout: OverlayLayout; styleId: VisualizerStyleId; paletteId: VisualizerPaletteId } = {
  layout: 'expanded',
  styleId: 'classicTape',
  paletteId: 'infrared',
};

export const PEOPLE = {
  patrick: { name: 'Patrick Pentz' },
  maya: { name: 'Maya Chen' },
  /** Patrick's late friend. First name only, as Patrick asked. */
  hitesh: { name: 'Hitesh' },
} as const;

export type VisualizerSetup = { layout: OverlayLayout; styleId: VisualizerStyleId; paletteId: VisualizerPaletteId };

/** 01, Created different recording visualizations: the pill alone, over a plain text box. */
export const visualizersVideo = {
  /** The loop opens collapsed on the app default, Classic in Ink & Coral, so the pill reads as audio. */
  opening: { layout: 'collapsed', styleId: 'classicTape', paletteId: 'infrared' } satisfies VisualizerSetup,
  /** What the viewer picks in Appearance: Pixel, then Ink & Cobalt, with the display expanded. */
  chosen: { layout: 'expanded', styleId: 'pixel', paletteId: 'bloom' } satisfies VisualizerSetup,
  /**
   * One plain sentence in two runs: he starts it on the collapsed meter, trails
   * off to go and choose, and names the choice once Pixel in cobalt is printing.
   */
  spoken: ['Okay, let’s go with', 'the blue option.'],
  /** Polish cleans it up lightly: the "Okay" goes, the rest is his. */
  inserted: 'Let’s go with the blue option.',
  /** Polish is on, and the chip names its model, as the app shows it (Patrick, October 7). */
  transform: { id: 'polish', name: 'Polish', model: TRANSFORM_MODEL },
} as const;

/**
 * 02, Automated text transformation into apps using an API: Slack, insert.
 * Braid in the app's default Ink & Coral, on the expanded display (Patrick's call).
 * Messaging is matched to Slack before anyone touches it.
 */
export const slackVideo = {
  setup: { layout: 'expanded', styleId: 'braid', paletteId: 'infrared' } satisfies VisualizerSetup,
  workspace: 'Studio',
  channel: 'saywave-beta',
  messages: [
    { author: PEOPLE.patrick.name, time: '9:12 AM', lines: ['Morning! Beta checklist is in the doc.'] },
    { author: PEOPLE.maya.name, time: '9:38 AM', lines: ['New build’s up.', 'Gut check before we cut the beta?'] },
  ],
  /** What Patrick says, shown as an editorial caption: short, loose and lowercase, as speech comes out. */
  spoken: 'yeah so the loader looks good… can we ship Friday',
  /** What Messaging inserts into the composer: the filler goes and it reads as a message. It stays unsent. */
  inserted: 'Loader looks good. Can we ship Friday?',
  /** The chip, if it showed, would read "Messaging (GPT-5.6 Luna)". This video never hovers the pill. */
  transform: { id: 'messaging', name: 'Messaging', model: TRANSFORM_MODEL },
  transforms: TRANSFORMS,
} as const;

/**
 * 03, Built a text pad for reviewing and editing text: Mail, stop and review.
 * Stitches on the collapsed pill in Ink & Coral, the app's default palette.
 * Two quick edits only Patrick could make: Whisper splits the product's name, and
 * the date moves from Friday to Thursday because the beta ships Friday (02). Then
 * Copy, and the plain text is pasted into Mail, which stays unsent.
 */
export const reviewVideo = {
  setup: { layout: 'collapsed', styleId: 'stitches', paletteId: 'infrared' } satisfies VisualizerSetup,
  to: PEOPLE.hitesh.name,
  subject: 'Saywave beta',
  /** The transcript Review opens with, one paragraph as the app loads it. No transform. */
  transcript: 'Hi Hitesh, can you send notes on say wave by Friday?',
  corrections: [
    { from: 'say wave', to: 'Saywave' },
    { from: 'Friday', to: 'Thursday' },
  ],
  /** The edited document, which Copy writes and Mail receives. */
  edited: 'Hi Hitesh, can you send notes on Saywave by Thursday?',
} as const;

/** 04, Made onboarding quick and easy: the Try step's first dictation. */
export const onboardingVideo = {
  setup: { layout: APP_DEFAULTS.layout, styleId: APP_DEFAULTS.styleId, paletteId: APP_DEFAULTS.paletteId } satisfies VisualizerSetup,
  /** Long enough that the practice field breaks it into two even lines, with no word left alone on the second. */
  tryText: 'Hitesh here, first dictation with Saywave. The loader is pretty cool.',
} as const;

/**
 * The hero: the loop on the home card and atop the Saywave page. No text, no
 * cursor: the expanded pill takes four dictations, and after each the tape turns
 * into its style's loader and the pill leaves, as the app does. Each take is one
 * of the four videos' lines in that video's own visualizer and palette. Classic,
 * the app's plain tape, comes first so the familiar display leads, then Braid,
 * Pixel and Stitches (Patrick, October 8). The words are never shown; they only
 * shape the voice the visualizers draw. `pace` keeps each take near two and a
 * half seconds.
 */
export const heroVideo = {
  takes: [
    { styleId: 'classicTape', paletteId: 'infrared', spoken: onboardingVideo.tryText, pace: 1.5 },
    { styleId: 'braid', paletteId: 'infrared', spoken: slackVideo.spoken, pace: 1.1 },
    { styleId: 'pixel', paletteId: 'bloom', spoken: visualizersVideo.spoken.join(' '), pace: 0.75 },
    { styleId: 'stitches', paletteId: 'infrared', spoken: reviewVideo.transcript, pace: 1.25 },
  ] satisfies { styleId: VisualizerStyleId; paletteId: VisualizerPaletteId; spoken: string; pace: number }[],
} as const;
