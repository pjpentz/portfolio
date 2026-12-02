/**
 * The Music button's colour, and the palms' beat, follow the project in view
 * (Patrick, November 20 and 25, 2026). On the home page that's the card most on
 * screen, and the colour is its video's highlight at that moment, read from the scene
 * as drawn, so it changes as the video does: MBC's gauge through its zones (its
 * lemon turned orange by day, where the lemon is hard to make out on white), the
 * Redesign's teal events with a few green specks, Saywave's take (its visualizer's
 * strongest colour), the practice simulator's chart blue, GummyGrab's blue. On a project page it's that project's own
 * colour, which the page sets as `--music-project-color` on an element marked
 * `data-music-project`. Read at most five times a second and shared by every canvas
 * that asks. Anywhere else there's no project colour, and the Music button keeps the
 * site's accent.
 */
export type Rgb = readonly [number, number, number];
/** `exact`: a project page's own colour, shown as it is, not deepened for the small shapes. */
export type ProjectAccent = { main: Rgb; speck: Rgb | null; share: number; exact?: boolean } | null;

/** Each project's highlight in its home card, and its specks: which colour, and how many marks take it. */
const SOURCES: Record<string, { main: (card: Element, dark: boolean) => Rgb | null; speck?: (card: Element) => Rgb | null; share?: number }> = {
  mbc: { main: (card, dark) => mellow(styled(card.querySelector('.sp-gauge-value'), 'stroke'), dark) },
  'simplepractice-redesign': {
    main: card => styled(card.querySelector('.spr-event.is-blue'), 'backgroundColor', '::before'),
    speck: card => styled(card.querySelector('.spr-event.is-green'), 'backgroundColor', '::before'),
    share: 0.14,
  },
  saywave: { main: card => strongest(card.querySelectorAll('canvas')) },
  // The chart's blue (Patrick, December 1, 2026), read from the card's stage, so it's there before the chart is drawn.
  'practice-simulator': { main: card => variable(card.querySelector('.demo-stage'), '--kc-bar-strong') },
  gummygrab: { main: card => styled(card.querySelector('.gg-button.gg-primary'), 'backgroundColor') },
};

let read = -1e9, readDark = false;
let held: ProjectAccent = null;
/** The last colour each project showed, so a moment with none (between Saywave's takes) holds it. */
const last = new Map<string, Rgb>();

/** The project colour for now, read again after 200 ms. */
export function projectAccent(now: number, dark: boolean): ProjectAccent {
  if (now - read < 200 && readDark === dark) return held;
  read = now;
  readDark = dark;
  held = sample(dark);
  return held;
}

function sample(dark: boolean): ProjectAccent {
  if (typeof document === 'undefined') return null;
  const page = document.querySelector('[data-music-project]');
  if (page) {
    const main = rgb(getComputedStyle(page).getPropertyValue('--music-project-color'));
    return main ? { main, speck: null, share: 0, exact: true } : null;
  }
  const cards = document.querySelectorAll<HTMLAnchorElement>('.home-work a[href^="/work/"]');
  let best: HTMLAnchorElement | null = null, most = 0.3;
  const tall = innerHeight;
  for (const card of cards) {
    const r = card.getBoundingClientRect();
    if (!r.height) continue;
    const seen = (Math.min(tall, r.bottom) - Math.max(0, r.top)) / Math.min(r.height, tall);
    if (seen > most) {
      most = seen;
      best = card;
    }
  }
  const slug = best?.getAttribute('href')?.slice('/work/'.length) ?? '';
  const source = SOURCES[slug];
  if (!best || !source) return null;
  const main = source.main(best, dark) ?? last.get(slug) ?? null;
  if (!main) return null;
  last.set(slug, main);
  return { main, speck: source.speck?.(best) ?? null, share: source.share ?? 0 };
}

/**
 * The colour eased: a new one arrives over about a third of a second, so a card
 * scrolling into view, a gauge changing zone or a page with no project colour (the
 * site's accent, `base`) never jumps. `step` gives the colour for this frame: on the
 * home page made stronger for the small shapes it lights (punch), on a project page
 * the project's own.
 */
export function easedAccent() {
  let tint: { main: Rgb; speck: Rgb; share: number } | null = null;
  return (now: number, dt: number, dark: boolean, instant: boolean, base: Rgb) => {
    const found = projectAccent(now, dark);
    const goal = { main: found?.main ?? base, speck: found?.speck ?? found?.main ?? base, share: found?.share ?? 0 };
    const k = instant || !tint ? 1 : 1 - Math.exp(-dt / 0.35);
    tint = tint ? { main: mixed(tint.main, goal.main, k), speck: mixed(tint.speck, goal.speck, k), share: tint.share + (goal.share - tint.share) * k } : goal;
    // A project page's colour is the project's own, the colour of its buttons, so it's shown as it is (Patrick, November
    // 25, 2026: the redesign's yellow read darker than its buttons). The home page's, read from the videos, are deepened.
    if (found?.exact) return { main: tint.main, speck: tint.speck, share: tint.share };
    return { main: punch(tint.main, dark), speck: punch(tint.speck, dark), share: tint.share };
  };
}

const mixed = (from: Rgb, to: Rgb, k: number): Rgb => [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, from[2] + (to[2] - from[2]) * k];

const swatch = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d', { willReadFrequently: true });

/** Any CSS colour as 0..1 RGB, through a canvas, so oklch and color-mix read too. */
function rgb(value: string): Rgb | null {
  if (!swatch || !value || value === 'none' || value === 'transparent') return null;
  swatch.clearRect(0, 0, 1, 1);
  swatch.fillStyle = '#000';
  swatch.fillStyle = value;
  swatch.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0, a = 0] = swatch.getImageData(0, 0, 1, 1).data;
  return a < 128 ? null : [r / 255, g / 255, b / 255];
}

function styled(el: Element | null, property: 'stroke' | 'backgroundColor', pseudo?: string): Rgb | null {
  return el ? rgb(getComputedStyle(el, pseudo)[property]) : null;
}

function variable(el: Element | null, name: string): Rgb | null {
  return el ? rgb(getComputedStyle(el).getPropertyValue(name).trim()) : null;
}

const shrink = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d', { willReadFrequently: true });

/** The most saturated colour on the card's visualizer, drawn small; none if it's all gray. */
function strongest(canvases: NodeListOf<HTMLCanvasElement>): Rgb | null {
  if (!shrink) return null;
  const w = 46, h = 12;
  shrink.canvas.width = w;
  shrink.canvas.height = h;
  let best: Rgb | null = null, most = 60;
  for (const canvas of canvases) {
    if (!canvas.width || !canvas.getBoundingClientRect().width) continue;
    shrink.clearRect(0, 0, w, h);
    try { shrink.drawImage(canvas, 0, 0, w, h); } catch { continue; }
    const d = shrink.getImageData(0, 0, w, h).data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i] ?? 0, g = d[i + 1] ?? 0, b = d[i + 2] ?? 0;
      if ((d[i + 3] ?? 0) < 128) continue;
      const s = Math.max(r, g, b) - Math.min(r, g, b);
      if (s > most) {
        most = s;
        best = [r / 255, g / 255, b / 255];
      }
    }
  }
  return best;
}

/**
 * MBC's yellows by day (Patrick, November 20, 2026: the lemon is hard to make out in
 * the button on white) turn to the amber zone's hue. Only the yellows move, by how
 * near the hue is to the lemon's, so the gauge's sweeps through the zones stay smooth.
 * At night the gauge's own colours read well.
 */
function mellow(colour: Rgb | null, dark: boolean): Rgb | null {
  if (!colour || dark) return colour;
  const [l, a, b] = toOklab(colour);
  const c = Math.hypot(a, b), hue = (Math.atan2(b, a) * 180) / Math.PI;
  // How yellow: full from 75 to 105 degrees, none by 60 (amber) or 120.
  const w = Math.max(0, Math.min(1, (hue - 60) / 15, (120 - hue) / 15)) * Math.min(1, c / 0.08);
  if (!w) return colour;
  const goal = { l: 0.76, c: Math.max(c, 0.17), h: 62 };
  const lightness = l + (goal.l - l) * w, chroma = c + (goal.c - c) * w, turn = ((hue + (goal.h - hue) * w) * Math.PI) / 180;
  return fromOklab([lightness, chroma * Math.cos(turn), chroma * Math.sin(turn)]);
}

/**
 * Stronger, for the button's small shapes (Patrick, November 20, 2026): by day deeper
 * and a little richer, so even the orange holds against white; at night a touch lighter.
 */
function punch(colour: Rgb, dark: boolean): Rgb {
  const [l, a, b] = toOklab(colour);
  const lightness = dark ? Math.max(l, 0.76) : Math.min(l, 0.64);
  const more = dark ? 1.08 : 1.15;
  return fromOklab([lightness, a * more, b * more]);
}

const linear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const gamma = (v: number) => Math.max(0, Math.min(1, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
function toOklab([r, g, b]: Rgb): Rgb {
  const [lr, lg, lb] = [linear(r), linear(g), linear(b)];
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function fromOklab([L, a, b]: Rgb): Rgb {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [gamma(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), gamma(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), gamma(-0.0041960863 * l - 0.7034186147 * m + 1.707699837 * s)];
}
