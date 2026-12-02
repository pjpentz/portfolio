// The cover art split into the layers the itinerary moves, worked out once at
// load from ART_SVG. Each layer is a run of static markup and child layers, so
// a component can move a layer with a transform while its shapes stay plain
// SVG strings. The night palette and the lit windows follow the itinerary's
// own rules (offsite-itinerary.html, "Night colors" and "Buildings").
import { ART_SVG } from './art-svg.ts';

export type LayerId =
  | 'sun' | 'clouds' | 'balloon' | 'balloon-flame' | 'mtn-back' | 'mtn-front' | 'skyline' | 'station' | 'train'
  | 'butterfly' | 'butterfly-wings' | 'trees' | 'convention' | 'bear-clip' | 'bear' | 'bear-head' | 'bear-eyes'
  | 'bear-paws' | 'bear-arm' | 'bear-paw-shadow' | 'bear-paw-right' | 'trees-front' | 'ground';

/** A piece of a layer: plain markup, or a child layer drawn in its place. */
export type Chunk = { markup: string; night: string } | { layer: LayerId };
export type Layer = { id: LayerId; attrs: string; chunks: Chunk[] };

/** A window in the skyline or the station: drawn by the cover so its light can change. */
export type ArtWindow = { x: number; y: number; width: number; height: number; d?: string; day: string; lit: string; offDay: string; offNight: string };
/** A building in the skyline: its shapes, in order, with its windows among them. */
export type Building = { index: number; parts: ({ markup: string; night: string } | { window: number })[]; clock?: { cx: number; cy: number } };

/** After dark every color leans toward this deep blue. */
const NIGHT = [10, 28, 46] as const;
export function towardNight(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255];
  return '#' + c.map((v, i) => Math.round(v + ((NIGHT[i] ?? 0) - v) * k).toString(16).padStart(2, '0')).join('');
}

export const SNOW_NIGHT = '#DCE6F3';
const SNOW_SHADE_NIGHT = '#A6B9D1';
export const GROUND_NIGHT = towardNight('#9BE8A8', 0.5);
export const WIN_OFF = '#123333';
const WIN_OFF_NIGHT = '#0B1C24';

const PALE = new Set(['#E2ECEC', '#D5E6E6', '#E9F0F0', '#D9E5E5', '#D7E2E2']);

/** The night color for a fill, by the layers it sits in (outermost first). */
function nightFill(fill: string, path: readonly LayerId[], tag: string): string {
  const f = fill.toUpperCase();
  const inLayer = (id: LayerId) => path.includes(id);
  if (inLayer('sun') || inLayer('balloon-flame')) return f;
  if (inLayer('mtn-back') || inLayer('mtn-front')) {
    if (f === '#FFFFFF') return SNOW_NIGHT;
    if (PALE.has(f)) return SNOW_SHADE_NIGHT;
    return towardNight(f, 0.42);
  }
  if (inLayer('ground')) return GROUND_NIGHT;
  if (f === '#FFC600' && tag === 'circle') return f; // clock faces stay lit
  if (f === '#9FE3F9' && inLayer('train')) return '#FFD66B'; // lit carriages
  if (inLayer('trees') || inLayer('trees-front')) return towardNight(f, 0.42);
  return towardNight(f, 0.5);
}

const recolor = (markup: string, path: readonly LayerId[]) =>
  markup.replace(/<(\w+)([^>]*?)fill="(#[0-9A-Fa-f]{6})"/g, (_m, tag: string, mid: string, fill: string) => `<${tag}${mid}fill="${nightFill(fill, path, tag)}"`);

const nums = (s: string) => (s.match(/-?[\d.]+/g) ?? []).map(Number);
const attr = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

/** The box around a shape, from its own numbers. Handles the rect, circle and path shapes in the art. */
function box(tag: string): { x: number; y: number; width: number; height: number } {
  const name = tag.match(/^<(\w+)/)?.[1];
  if (name === 'rect') return { x: +(attr(tag, 'x') ?? 0), y: +(attr(tag, 'y') ?? 0), width: +(attr(tag, 'width') ?? 0), height: +(attr(tag, 'height') ?? 0) };
  if (name === 'circle') { const r = +(attr(tag, 'r') ?? 0); return { x: +(attr(tag, 'cx') ?? 0) - r, y: +(attr(tag, 'cy') ?? 0) - r, width: 2 * r, height: 2 * r }; }
  // Paths: absolute commands with relative h/v runs, as the art is written. Walk them for the extent.
  const d = attr(tag, 'd') ?? '';
  let x = 0, y = 0;
  const xs: number[] = [], ys: number[] = [];
  for (const [, cmd, args] of d.matchAll(/([MLHVQCZmlhvqcz])([^MLHVQCZmlhvqcz]*)/g)) {
    const a = nums(args ?? '');
    switch (cmd) {
      case 'M': case 'L': for (let i = 0; i + 1 < a.length; i += 2) { x = a[i] ?? x; y = a[i + 1] ?? y; xs.push(x); ys.push(y); } break;
      case 'm': case 'l': for (let i = 0; i + 1 < a.length; i += 2) { x += a[i] ?? 0; y += a[i + 1] ?? 0; xs.push(x); ys.push(y); } break;
      case 'H': for (const v of a) { x = v; xs.push(x); } break;
      case 'h': for (const v of a) { x += v; xs.push(x); } break;
      case 'V': for (const v of a) { y = v; ys.push(y); } break;
      case 'v': for (const v of a) { y += v; ys.push(y); } break;
      case 'Q': case 'C': for (let i = 0; i + 1 < a.length; i += 2) { xs.push(a[i] ?? x); ys.push(a[i + 1] ?? y); } x = a[a.length - 2] ?? x; y = a[a.length - 1] ?? y; break;
      default: break;
    }
  }
  if (!xs.length) return { x: 0, y: 0, width: 0, height: 0 };
  const x0 = Math.min(...xs), y0 = Math.min(...ys);
  return { x: x0, y: y0, width: Math.max(...xs) - x0, height: (ys.length ? Math.max(...ys) : y0) - y0 };
}

function parse() {
  const layers = new Map<LayerId, Layer>();
  const rootChunks: Chunk[] = [];
  let defs = '';
  // Each open <g>: a layer, or plain markup inside the current one.
  const stack: ({ kind: 'layer'; layer: Layer } | { kind: 'plain' })[] = [];
  const path: LayerId[] = [];
  let text = '';
  const current = () => { for (let i = stack.length - 1; i >= 0; i--) { const e = stack[i]; if (e?.kind === 'layer') return e.layer; } return null; };
  const flush = () => {
    if (!text) return;
    const target = current();
    const chunk: Chunk = { markup: text, night: recolor(text, path) };
    (target ? target.chunks : rootChunks).push(chunk);
    text = '';
  };
  const body = ART_SVG.replace(/<defs>[\s\S]*?<\/defs>/, m => { defs = m; return ''; });
  for (const [tok] of body.matchAll(/<[^>]+>|[^<]+/g)) {
    if (tok.startsWith('<g')) {
      const id = attr(tok, 'id') as LayerId | undefined;
      if (id) {
        flush();
        const layer: Layer = { id, attrs: tok.slice(2, -1).replace(/\sid="[^"]*"/, ''), chunks: [] };
        layers.set(id, layer);
        const parent = current();
        (parent ? parent.chunks : rootChunks).push({ layer: id });
        stack.push({ kind: 'layer', layer });
        path.push(id);
      } else { text += tok; stack.push({ kind: 'plain' }); }
    } else if (tok === '</g>') {
      const top = stack[stack.length - 1];
      if (top?.kind === 'layer') { flush(); stack.pop(); path.pop(); } else { stack.pop(); text += tok; }
    } else text += tok;
  }
  flush();
  return { layers, rootChunks, defs };
}

const parsed = parse();
export const artDefs = parsed.defs;
export const artRoot: readonly Chunk[] = parsed.rootChunks;
export function artLayer(id: LayerId): Layer {
  const layer = parsed.layers.get(id);
  if (!layer) throw new Error(`The cover art has no layer ${id}`);
  return layer;
}

/** Shapes in a run of markup, one tag each (the art has no nested shapes). */
const shapes = (markup: string) => [...markup.matchAll(/<(?:rect|path|circle|ellipse|polygon)\b[^>]*\/>/g)].map(m => m[0]);

/**
 * The skyline's buildings and their windows, as the itinerary finds them: a
 * building starts at each tall facade, and its small yellow or dark-teal
 * rects, or runs of "M x y h w v h h -w z" boxes, are its windows. Lights on a
 * yellow building burn paler so they show.
 */
function buildSkyline() {
  const windows: ArtWindow[] = [];
  const buildings: Building[] = [];
  const skyline = artLayer('skyline');
  const markup = skyline.chunks.map(c => ('markup' in c ? c.markup : '')).join('');
  let cur: Building | null = null;
  let face = '';
  const lead: string[] = [];
  for (const tag of shapes(markup)) {
    const b = box(tag);
    if (b.height >= 60 && b.width > 15) { cur = { index: buildings.length, parts: [] }; buildings.push(cur); face = (attr(tag, 'fill') ?? '').toUpperCase(); }
    if (!cur) { lead.push(tag); continue; }
    const fill = (attr(tag, 'fill') ?? '').toUpperCase();
    const isRect = tag.startsWith('<rect');
    const d = (attr(tag, 'd') ?? '').replace(/\s+/g, ' ');
    const windowish = (fill === '#FFC600' || fill === WIN_OFF) && (isRect ? b.width <= 10 : /^(M[\d. ]+h[\d.]+v[\d.]+h-[\d.]+z)+$/i.test(d));
    if (windowish) {
      const lit = face === '#FFC600' ? '#FFF4C2' : '#FFC600';
      const rects = isRect ? [b] : (d.match(/M[^M]+/g) ?? []).map(s => { const n = nums(s); return { x: n[0] ?? 0, y: n[1] ?? 0, width: n[2] ?? 0, height: n[3] ?? 0 }; });
      for (const r of rects) { cur.parts.push({ window: windows.length }); windows.push({ ...r, day: fill, lit, offDay: WIN_OFF, offNight: WIN_OFF_NIGHT }); }
    } else cur.parts.push({ markup: tag, night: recolor(tag, ['skyline']) });
    if (tag.startsWith('<circle') && cur.parts.every(p => !('window' in p))) cur.clock = { cx: +(attr(tag, 'cx') ?? 0), cy: +(attr(tag, 'cy') ?? 0) };
  }
  // A building with windows rings no bell.
  for (const b of buildings) if (b.parts.some(p => 'window' in p)) delete b.clock;
  const leading = lead.join('');
  return { windows, buildings, leading: { markup: leading, night: recolor(leading, ['skyline']) } };
}

export const skyline = buildSkyline();

/** The station's windows (pale blue panes) light up warm after dark. */
function buildStation() {
  const station = artLayer('station');
  const markup = station.chunks.map(c => ('markup' in c ? c.markup : '')).join('');
  const parts: ({ markup: string; night: string } | { pane: string; litD: string })[] = [];
  for (const tag of shapes(markup)) {
    if ((attr(tag, 'fill') ?? '').toUpperCase() === '#9FE3F9' && tag.startsWith('<path')) parts.push({ pane: attr(tag, 'd') ?? '', litD: '' });
    else parts.push({ markup: tag, night: recolor(tag, ['station']) });
  }
  return parts;
}
export const station = buildStation();
export const STATION_PANE = { day: '#9FE3F9', night: towardNight('#9FE3F9', 0.55), lit: '#FFD66B' } as const;

/** The sun's disc, where the moon rises at night. */
export const SUN = { cx: 335, cy: 138, r: 90 } as const;

/** The bear's open and sleeping eyes: the same arcs, curved the other way at night. */
export const bearEyes = (() => {
  const eyes = artLayer('bear-eyes').chunks.map(c => ('markup' in c ? c.markup : '')).join('');
  const sleeping = eyes.replace(/M(-?[\d.]+) (-?[\d.]+)Q(-?[\d.]+) (-?[\d.]+)/g, (_m, x: string, y: string, qx: string, qy: string) => `M${x} ${y}Q${qx} ${2 * +y - +qy}`);
  return { open: eyes, sleeping, sleepingNight: recolor(sleeping, ['bear', 'bear-head', 'bear-eyes']) };
})();
