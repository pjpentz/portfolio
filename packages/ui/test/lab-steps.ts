import { FADE_OUT, RELEASE } from '../src/music/music-lifecycle.ts';
import { GENRES, type Genre } from '../src/music/music.ts';

// What a visitor and the lab can do to the music, as random steps. LabHero turns
// each into the same calls on the music as `apply` does here.

export type Page = { mounted: boolean; delight: boolean; hidden: boolean; genre: Genre };
export type Step =
  | { name: 'click' | 'hide' | 'show' | 'unmount' | 'remount' | 'cupcake on' | 'cupcake off'; gap: number }
  | { name: 'genre'; gap: number; genre: Genre };

/** The music as LabHero uses it. */
export type MusicControls = { readonly on: boolean; click(on: boolean): void; stop(): void; setGenre(genre: Genre): void };

export const newPage = (): Page => ({ mounted: true, delight: false, hidden: false, genre: 'lofi' });

/**
 * Seconds before the next step: often none or a few milliseconds, often near the
 * moments a fade or a release lands, otherwise anywhere up to 2 s.
 */
function gap(random: () => number) {
  const r = random();
  if (r < 0.25) return 0;
  if (r < 0.45) return random() * 0.05;
  if (r < 0.65) {
    const edges = [FADE_OUT, 2 * FADE_OUT, RELEASE, RELEASE - FADE_OUT];
    return Math.max(0, (edges[Math.floor(random() * edges.length)] ?? RELEASE) + (random() - 0.5) * 0.12);
  }
  return random() * 2;
}

/** A step the page allows now: Music can only be clicked in Cupcake, and nothing can be clicked in a hidden tab. */
export function nextStep(random: () => number, page: Page): Step {
  const { mounted, delight, hidden } = page;
  const choices: [Step['name'], number][] = [
    ['click', mounted && delight && !hidden ? 5 : 0],
    ['genre', mounted && !hidden ? 3 : 0],
    ['cupcake on', mounted && !delight && !hidden ? 4 : 0],
    ['cupcake off', mounted && delight && !hidden ? 1 : 0],
    ['hide', !hidden ? 1 : 0],
    ['show', hidden ? 3 : 0],
    ['unmount', mounted && !hidden ? 0.6 : 0],
    ['remount', !mounted && !hidden ? 3 : 0],
  ];
  let r = random() * choices.reduce((sum, [, w]) => sum + w, 0);
  const name = choices.find(([, w]) => (r -= w) < 0)?.[0] ?? 'show';
  if (name === 'genre') return { name, gap: gap(random), genre: GENRES[Math.floor(random() * GENRES.length)] ?? 'lofi' };
  return { name, gap: gap(random) };
}

/** Whether Music should be on after `step`, from the steps alone. */
export function expectOn(step: Step, wasOn: boolean): boolean {
  if (step.name === 'click') return !wasOn;
  if (step.name === 'cupcake off' || step.name === 'hide' || step.name === 'unmount' || step.name === 'remount') return false;
  return wasOn;
}

/** Plays a step on the page and the music. */
export function apply(step: Step, page: Page, music: MusicControls) {
  switch (step.name) {
    case 'click':
      // The control shows music.on and asks for the opposite.
      music.click(!music.on);
      break;
    case 'genre':
      page.genre = step.genre;
      music.setGenre(step.genre);
      break;
    case 'cupcake on':
      page.delight = true;
      break;
    case 'cupcake off':
      page.delight = false;
      music.stop();
      break;
    case 'hide':
      page.hidden = true;
      music.stop();
      break;
    case 'show':
      page.hidden = false;
      break;
    case 'unmount':
      page.mounted = false;
      music.stop();
      break;
    case 'remount':
      // A fresh lab: the genre the lab bar remembers, and Coffee, which stops music.
      page.mounted = true;
      page.delight = false;
      music.setGenre(page.genre);
      music.stop();
      break;
  }
}

export const stepLabel = (step: Step) => `+${(step.gap * 1000).toFixed(0)}ms ${step.name}${step.name === 'genre' ? ` ${step.genre}` : ''}`;
