/**
 * Where the palms behind the home hero stand (HeroPalms), composed for each width
 * (Patrick, November 11 and 25, 2026). No palm is ever drawn smaller to fit: on a
 * desktop each side of the type gets the palms its free room holds, measured in from
 * the window's edge, a wide window with a stand in each margin; under 1024 the right
 * keeps its tall palm and the one inside it; under 600, where even one would sit
 * behind the type, there are none. No crown reaches the header.
 */

/** One palm: where it stands and how tall, in px; its lean and seed; how strongly it shows; whether it's far; and the part of the music it answers (0 the kick, 1 the middle, 2 the highs). */
export type Palm = { x: number; h: number; lean: number; seed: number; weight: number; far: number; part: number };
/** A palm in a stand: how far in from the window's edge (in the stand's spacing), its height against the tallest, lean, seed, far, weight, part. */
type Spot = readonly [off: number, h: number, lean: number, seed: number, far: number, weight: number, part: number];

/** Each side's stand from the window's edge inward, the near tall palms first, receding toward the middle. */
const RIGHT: readonly Spot[] = [[0.47, 0.76, -0.05, 2.7, 0, 0.9, 1], [1.5, 1, -0.1, 1.3, 0, 1, 0], [2.55, 0.62, -0.03, 5.6, 0, 0.72, 1], [3.55, 0.46, 0.04, 6.9, 1, 0.58, 2], [4.5, 0.34, 0.05, 7.7, 1, 0.5, 2]];
const LEFT: readonly Spot[] = [[0.38, 0.9, 0.12, 4.2, 0, 0.95, 0], [1.22, 0.6, 0.05, 9.7, 0, 0.75, 1], [2.1, 0.42, 0.06, 8.3, 1, 0.55, 2], [3, 0.32, 0.03, 3.6, 1, 0.48, 2]];
/** A side with room for one palm only: the tall one, and a smaller one behind it, mostly past the window's edge. */
const ALONE: readonly Spot[] = [[0.42, 1, -0.06, 1.3, 0, 1, 0], [-0.02, 0.62, -0.03, 2.7, 1, 0.7, 1]];
/** Under 1024: the right's tall palm and the one inside it; the palm at the window's edge goes. */
const TABLET: readonly Spot[] = [[0.9, 1, -0.1, 1.3, 0, 1, 0], [1.95, 0.62, -0.03, 5.6, 0, 0.72, 1]];

/**
 * The palms for a canvas `width` wide whose ground is `height` down, beside the type
 * (`content`, its left and width), under a header `header` tall.
 */
export function compose(width: number, height: number, content: { x: number; w: number }, header: number): Palm[] {
  const ground = height + 30;
  // No crown past the top of the page, and the tallest palm's crown under the header.
  const most = (ground - 12) / 1.4;
  const tall = Math.min((ground - header - 22) / 1.4, height * 1.02);
  const gap = tall * 0.3 * Math.min(1.25, Math.max(1, width / 1440));
  const palm = ([, h, lean, seed, far, weight, part]: Spot, x: number): Palm => ({ x, h: Math.min(most, h * tall), lean, seed, weight, far, part });
  if (width < 600) return [];
  if (width < 1024) return TABLET.map(spot => palm(spot, width - spot[0] * gap));
  // A side takes the palms its room holds. With room for one, the right keeps the tall palm alone; the left stays open,
  // since a lone palm there would crowd the type.
  const side = (spots: readonly Spot[], room: number, alone: readonly Spot[], at: (off: number) => number) => {
    const fits = spots.filter(([off]) => (off + 0.35) * gap <= room);
    const stand = fits.length > 1 ? fits : room >= gap * 0.5 ? alone : [];
    return stand.map(spot => palm(spot, at(spot[0] * gap)));
  };
  return [
    ...side(LEFT, content.x - 48, [], off => off),
    ...side(RIGHT, width - content.x - content.w - 48, ALONE, off => width - off),
  ].slice(0, 10);
}

/**
 * How far the clear space around the type fades out, in px: wide on a wide window,
 * and closer below 1400, so the crowns nearest the type come in whole (Patrick,
 * November 25, 2026), easing back by 1520.
 */
export function clearance(width: number, content: { x: number; w: number }) {
  const room = Math.max(content.x, width - content.x - content.w) - 48;
  const usual = 16 + Math.min(140, Math.max(48, room * 0.3));
  const k = Math.min(1, Math.max(0, (width - 1400) / 120));
  return Math.min(usual, usual + (60 - usual) * (1 - k * k * (3 - 2 * k)));
}
