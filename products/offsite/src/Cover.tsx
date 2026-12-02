import type { CSSProperties, ReactNode } from 'react';
import { target } from '@portfolio/demo-engine/react';
import {
  artDefs, artLayer, artRoot, bearEyes, GROUND_NIGHT, skyline, station, STATION_PANE, SUN,
  type Chunk, type LayerId,
} from './art.ts';
import { ART_VIEWBOX } from './art-svg.ts';
import { CalendarIcon, PinIcon } from './icons.tsx';

/** Spreads a cursor target unless the art is drawn without them. */
const tg = (p: CoverArtProps, name: string) => (p.targets === false ? {} : target(name, 'pointingHand'));

/** A layer's offset from where the art draws it. Rotation and scale turn about the layer's own origin (cover.css). */
export type Pose = { x?: number; y?: number; rotate?: number; scaleX?: number; scaleY?: number; opacity?: number };

export type Flake = { x: number; y: number; r: number; opacity: number };
export type Star = { x: number; y: number; size: number; opacity: number; sparkle?: boolean };

export type CoverArtProps = {
  night: boolean;
  /** False draws the art without cursor targets, for a second copy laid over the first (a scene's dusk). */
  targets?: boolean;
  /** Offsets for the layers that move. */
  poses?: Partial<Record<LayerId, Pose>>;
  /** Offsets for skyline buildings, by index: a bounce when its lights switch, a rock when the clock tower rings. */
  buildings?: Record<number, Pose>;
  /** Each skyline window: lit or not. Missing means its daytime state. */
  windows?: readonly boolean[];
  /** How far each window's light has come up, 0..1, for a dimmer-like fade. */
  windowGlow?: readonly number[];
  /** The station's panes, lit warm after dark. */
  stationLit?: boolean;
  /** The clock tower's rings, rippling out from its face. */
  rings?: readonly { scale: number; opacity: number }[];
  /** The rings' stroke in art units. The page draws 2 px on screen; a scene shown small can draw them heavier. */
  ringWidth?: number;
  flakes?: readonly Flake[];
  /** The sun's drop below the horizon (px) and its color on the way down. */
  sun?: { y: number; fill?: string };
  /** The moon's rise: 0 below the horizon, 1 where the sun was. */
  moon?: number;
  /** The bear's eyes closing for a blink, 0..1. */
  blink?: number;
  /** The balloon burner's flame. */
  flame?: { opacity: number; scale: number };
  /** The bear's open mouth: its scale, 0 when closed, for catching a flake. */
  mouth?: number;
  /** The waving arm: how far it's grown out of the roof, 0..1. */
  forearm?: number;
  /** The flake the bear catches, in art units. */
  caught?: { x: number; y: number; opacity: number } | null;
};

const T = (p: Pose | undefined): CSSProperties | undefined => {
  if (!p) return undefined;
  const parts: string[] = [];
  if (p.x || p.y) parts.push(`translate(${(p.x ?? 0).toFixed(2)}px, ${(p.y ?? 0).toFixed(2)}px)`);
  if (p.rotate) parts.push(`rotate(${p.rotate.toFixed(3)}deg)`);
  if ((p.scaleX ?? 1) !== 1 || (p.scaleY ?? 1) !== 1) parts.push(`scale(${(p.scaleX ?? 1).toFixed(4)}, ${(p.scaleY ?? 1).toFixed(4)})`);
  const style: CSSProperties = {};
  if (parts.length) style.transform = parts.join(' ');
  if (p.opacity !== undefined && p.opacity !== 1) style.opacity = p.opacity;
  return style;
};

/** The bear's smile: the head's one stroked, unfilled line. */
const SMILE = /<path [^>]*fill="none"[^>]*stroke=[^>]*\/>/;

function Markup({ markup, night, isNight }: { markup: string; night: string; isNight: boolean }) {
  return <g dangerouslySetInnerHTML={{ __html: isNight ? night : markup }} />;
}

/**
 * The Denver cover art, drawn from the itinerary's own SVG. Every layer is
 * still: the scene says where each one is through props. Targets: `bear`,
 * `balloon`, `train`, `sun` (the sun or the moon), `station`, and each
 * skyline building as `bldg<index>`.
 */
export function CoverArt(props: CoverArtProps) {
  const { night } = props;
  const layer = (id: LayerId): ReactNode => {
    const { attrs, chunks } = artLayer(id);
    const extra: Record<string, unknown> = {};
    for (const [, k, v] of attrs.matchAll(/([\w-]+)="([^"]*)"/g)) if (k && v !== undefined) extra[k === 'clip-path' ? 'clipPath' : k === 'class' ? 'className' : k] = v;
    const special = SPECIAL[id];
    if (special) return <g key={id} {...extra} className={`os-l os-${id}`} style={T(props.poses?.[id])}>{special(props)}</g>;
    if (id === 'balloon-flame') {
      const f = props.flame;
      return (
        <g key={id} className={`os-l os-${id}`} style={{ opacity: f?.opacity ?? 0, transform: f ? `scale(${f.scale.toFixed(3)})` : undefined }}>
          {chunks.map((c, i) => draw(c, i))}
        </g>
      );
    }
    const targets: Partial<Record<LayerId, string>> = { bear: 'bear', balloon: 'balloon', train: 'train' };
    const name = targets[id];
    // The forearm grows out of the roof under the waving paw, in the paw's own frame, as the itinerary draws it.
    const arm = id === 'bear-arm' && props.forearm ? (
      <rect
        key="forearm" className="os-forearm" x={-16} y={-56} width={32} height={78} rx={16} fill={night ? FOREARM_NIGHT : '#86D2E7'}
        style={{ transform: `rotate(${(23.2 * props.forearm).toFixed(2)}deg) scaleY(${props.forearm.toFixed(3)})` }}
      />
    ) : null;
    const mouth = id === 'bear-head' && props.mouth ? (
      <g key="mouth" className="os-mouth" style={{ transform: `scale(${props.mouth.toFixed(3)})` }}>
        <ellipse cx={1001} cy={281} rx={13} ry={15} fill="#123333" />
        <ellipse cx={1001} cy={289} rx={8} ry={5} fill="#FE9A9A" />
      </g>
    ) : null;
    // The open mouth takes the smile's place: the smile fades out over the first
    // quarter of the opening, so the two never show at once.
    const smile = id === 'bear-head' && props.mouth ? Math.max(0, 1 - props.mouth / 0.25) : 1;
    const drawHead = (c: Chunk, i: number): ReactNode => {
      if (smile === 1 || !('markup' in c) || !SMILE.test(c.markup)) return draw(c, i);
      const [day, dusk] = [c.markup.match(SMILE)?.[0] ?? '', c.night.match(SMILE)?.[0] ?? ''];
      return (
        <g key={i}>
          <Markup markup={c.markup.replace(SMILE, '')} night={c.night.replace(SMILE, '')} isNight={night} />
          {smile > 0 ? <g opacity={smile.toFixed(3)}><Markup markup={day} night={dusk} isNight={night} /></g> : null}
        </g>
      );
    };
    return (
      <g key={id} {...extra} {...(name ? tg(props, name) : {})} className={`os-l os-${id}`} style={T(props.poses?.[id])}>
        {arm}
        {chunks.map((c, i) => drawHead(c, i))}
        {mouth}
      </g>
    );
  };
  const draw = (c: Chunk, i: number): ReactNode => ('layer' in c ? layer(c.layer) : <Markup key={i} markup={c.markup} night={c.night} isNight={night} />);
  const vb = ART_VIEWBOX;
  return (
    <svg className="os-art" viewBox={`${vb.x} ${vb.y} ${vb.width} ${vb.height}`} aria-hidden="true" focusable="false">
      <defs dangerouslySetInnerHTML={{ __html: artDefs.replace(/^<defs>|<\/defs>$/g, '') + MOON_MASK }} />
      {artRoot.map((c, i) => draw(c, i))}
      {props.caught ? <Flake6 x={props.caught.x} y={props.caught.y} opacity={props.caught.opacity} /> : null}
      {props.flakes?.length ? (
        <g className="os-snow">
          {props.flakes.map((f, i) => <circle key={i} cx={f.x.toFixed(1)} cy={f.y.toFixed(1)} r={f.r.toFixed(2)} opacity={f.opacity.toFixed(3)} fill={night ? '#DCE6F3' : '#FFFFFF'} />)}
        </g>
      ) : null}
    </svg>
  );
}

const FOREARM_NIGHT = '#4C7D93';

const MOON_MASK = `<mask id="os-moon-bite"><rect x="${SUN.cx - 140}" y="${SUN.cy - 140}" width="280" height="280" fill="#fff"/><circle cx="${SUN.cx - 27}" cy="${SUN.cy - 22}" r="56" fill="#000"/></mask>`;

/** Layers the cover draws itself, rather than as the art's markup. */
const SPECIAL: Partial<Record<LayerId, (p: CoverArtProps) => ReactNode>> = {
  sun: p => {
    const moon = p.moon ?? (p.night ? 1 : 0);
    return (
      <>
        <g style={p.sun?.y ? { transform: `translateY(${p.sun.y.toFixed(2)}px)` } : undefined}>
          <circle cx={SUN.cx} cy={SUN.cy} r={SUN.r} fill={p.sun?.fill ?? '#FFC600'} opacity={p.night && !p.sun ? 0 : 1} />
        </g>
        {moon > 0 ? (
          <g style={{ transform: `translateY(${((1 - moon) * 320).toFixed(2)}px)`, opacity: Math.min(1, moon * 1.6) }}>
            <circle cx={SUN.cx} cy={SUN.cy} r="116" fill="#FFF6D9" opacity=".045" />
            <circle cx={SUN.cx} cy={SUN.cy} r="90" fill="#FFF6D9" opacity=".07" />
            <circle cx={SUN.cx} cy={SUN.cy} r="66" fill="#FFF1C4" mask="url(#os-moon-bite)" />
          </g>
        ) : null}
        {/* One target where the sun sits, sun or moon, so it stays put while either one sets (the itinerary's sunPad). */}
        <circle {...tg(p, 'sun')} cx={SUN.cx} cy={SUN.cy} r={104} fill="none" />
      </>
    );
  },
  skyline: p => {
    const { windows, buildings, leading } = skyline;
    const ringWidth = p.ringWidth ?? 2;
    return (
      <>
        {leading.markup ? <Markup markup={leading.markup} night={leading.night} isNight={p.night} /> : null}
        {buildings.map(b => (
          <g key={b.index} {...tg(p, `bldg${b.index}`)} className="os-bldg" style={T(p.buildings?.[b.index])}>
            {b.parts.map((part, i) => {
              if (!('window' in part)) return <Markup key={i} markup={part.markup} night={part.night} isNight={p.night} />;
              const w = windows[part.window];
              if (!w) return null;
              const on = p.windows?.[part.window] ?? w.day === '#FFC600';
              const glow = p.windowGlow?.[part.window] ?? (on ? 1 : 0);
              const off = p.night ? w.offNight : w.offDay;
              return (
                <rect
                  key={i} className="os-win" x={w.x} y={w.y} width={w.width} height={w.height}
                  fill={mixHex(off, w.lit, glow)} stroke={w.lit} strokeOpacity={p.night ? (0.32 * glow).toFixed(3) : 0}
                />
              );
            })}
            {b.clock && p.rings?.length ? p.rings.map((r, i) => (
              <circle key={`r${i}`} cx={b.clock?.cx} cy={b.clock?.cy} r={8 * r.scale} fill="none" stroke="#FFC600" strokeWidth={ringWidth} opacity={r.opacity.toFixed(3)} />
            )) : null}
          </g>
        ))}
      </>
    );
  },
  station: p => (
    <g {...tg(p, 'station')}>
      {station.map((part, i) =>
        'pane' in part
          ? <path key={i} className="os-win" d={part.pane} fill={p.stationLit ? STATION_PANE.lit : p.night ? STATION_PANE.night : STATION_PANE.day} stroke={STATION_PANE.lit} strokeOpacity={p.stationLit && p.night ? 0.32 : 0} />
          : <Markup key={i} markup={part.markup} night={part.night} isNight={p.night} />,
      )}
    </g>
  ),
  'bear-eyes': p => {
    const markup = p.night ? bearEyes.sleepingNight : bearEyes.open;
    return <g style={p.blink ? { transform: `scaleY(${(1 - 0.9 * p.blink).toFixed(3)})` } : undefined} className="os-eyes" dangerouslySetInnerHTML={{ __html: markup }} />;
  },
};

/** The bear's own snowflake: six arms with a faint dark edge, so it still shows on his white muzzle. */
function Flake6({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  const arms = [0, 60, 120].map(a => `M${(-7 * Math.cos((a * Math.PI) / 180)).toFixed(2)} ${(-7 * Math.sin((a * Math.PI) / 180)).toFixed(2)}L${(7 * Math.cos((a * Math.PI) / 180)).toFixed(2)} ${(7 * Math.sin((a * Math.PI) / 180)).toFixed(2)}`).join('');
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} opacity={opacity.toFixed(3)}>
      <path d={arms} stroke="#123333" strokeOpacity="0.25" strokeWidth="4" strokeLinecap="round" />
      <path d={arms} stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
    </g>
  );
}

/** A color partway from one hex to another. */
export function mixHex(a: string, b: string, k: number): string {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (n: number, s: number) => (n >> s) & 255;
  return '#' + [16, 8, 0].map(s => Math.round(ch(pa, s) + (ch(pb, s) - ch(pa, s)) * k).toString(16).padStart(2, '0')).join('');
}

export type Day = { date: string; title: string; note: string; color: 'sky' | 'mint' | 'sun' | 'coral' };

export type CoverProps = CoverArtProps & {
  eyebrow: string;
  title: string;
  dates: string;
  place: string;
  days: readonly Day[];
  /** The day card tagged Today. */
  today?: number;
  /** Phone width: two columns of day cards and a smaller title, as the itinerary lays out under 560 px. */
  compact?: boolean;
  /** The night sky's stars, in percent of the cover. */
  stars?: readonly Star[];
  /** The day card being pressed, for a tap. */
  pressedDay?: number;
  /** Width of the cover in px. */
  width: number;
  className?: string;
  style?: CSSProperties;
};

/**
 * The itinerary's cover: eyebrow, title, dates and hotel, the four day cards
 * and the Denver art over its ground band. Night (dark mode) deepens the
 * sky, recolors the art and brings out the stars. Targets: `day0`..`day3`,
 * plus the art's.
 */
export function Cover({ eyebrow, title, dates, place, days, today, compact, stars, pressedDay, width, className, style, ...art }: CoverProps) {
  const dayTarget = (i: number) => (art.targets === false ? {} : target(`day${i}`, 'pointingHand'));
  const artWidth = Math.min(width, 760);
  return (
    <div
      className={`os-cover${compact ? ' os-compact' : ''}${art.night ? ' os-night' : ''}${className ? ` ${className}` : ''}`}
      style={{ ...style, width, ['--os-ground-h' as string]: `${(artWidth * 36) / 1200}px`, ['--os-ground' as string]: art.night ? GROUND_NIGHT : '#9BE8A8' }}
    >
      {stars?.length ? (
        <div className="os-sky">
          {stars.map((s, i) => (
            <i key={i} className={s.sparkle ? 'os-sparkle' : undefined} style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.size, height: s.size, opacity: s.opacity }} />
          ))}
        </div>
      ) : null}
      <div className="os-wrap">
        <p className="os-eyebrow">{eyebrow}</p>
        <h1 className="os-title">{title}</h1>
        <p className="os-meta">
          <span className="os-pill"><CalendarIcon />{dates}</span>
          <span className="os-place"><PinIcon />{place}</span>
        </p>
        <div className="os-week">
          {days.map((d, i) => (
            <span
              key={d.date} {...dayTarget(i)}
              className={`os-day os-c-${d.color}${today === i ? ' os-today' : ''}${pressedDay === i ? ' os-pressed' : ''}`}
            >
              <span className="os-d">{d.date}</span>
              <span className="os-t">{d.title}</span>
              <span className="os-s">{d.note}</span>
            </span>
          ))}
        </div>
      </div>
      <div className="os-art-box" style={{ width: artWidth }}>
        <CoverArt {...art} />
      </div>
    </div>
  );
}
