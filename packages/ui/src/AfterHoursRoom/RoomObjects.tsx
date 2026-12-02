import { useId } from 'react';

// The three line-drawn objects of the After hours room: a card-file box for the
// Archive, a slot machine for the Slop machine and a camera for Photos. 160 × 180
// units each, standing on the shelf at y 178, drawn in currentColor on the room's
// own grays. The room's CSS moves them on hover and keyboard focus
// (after-hours-room.css); they never move alone.
//
// Each has a little life of its own, and every hover shows the next of three
// small scenes (`turn`). The archive box's folders rise and it gathers a cobweb
// with a small red spider, a different one each time. The slot machine pulls its lever
// and pays out a coin, flickers its SLOP sign on like neon, or pays out three
// coins. The camera closes its aperture, catches a glint across its lens, or
// turns its focus ring. The bodies stay clear, with no shading on hover (Patrick,
// November 25, 2026: the room's own lines are texture enough).

type Point = readonly [number, number];
const f = (n: number) => +n.toFixed(1);


/**
 * A corner web: threads fanning out from `corner` between two angles (degrees,
 * 0 along +x, 90 straight up), and rings of silk that sag toward the corner
 * between them. `r` is the longest thread.
 */
function cornerWeb(corner: Point, r: number, from: number, to: number, threads = 6, rings = 4) {
  const [cx, cy] = corner;
  const angles = Array.from({ length: threads }, (_, i) => ((from + ((to - from) * i) / (threads - 1)) * Math.PI) / 180);
  const at = (a: number, d: number): Point => [cx + Math.cos(a) * d, cy - Math.sin(a) * d];
  const radials = angles.map(a => {
    const [x, y] = at(a, r);
    return `M${cx} ${cy}L${f(x)} ${f(y)}`;
  });
  const silk = Array.from({ length: rings }, (_, k) => {
    const d = (r * (k + 1.4)) / (rings + 0.6);
    return angles.slice(1).reduce((path, a, i) => {
      const prev = angles[i] ?? a;
      const [x, y] = at(a, d), mid = at((a + prev) / 2, d * 0.86);
      return `${path}Q${f(mid[0])} ${f(mid[1])} ${f(x)} ${f(y)}`;
    }, `M${f(at(angles[0] ?? 0, d)[0])} ${f(at(angles[0] ?? 0, d)[1])}`);
  });
  return [...radials, ...silk];
}

/** A small orb web: spokes round a centre and a few rings, for a spider to sit in, tied down to `anchors`. */
function orbWeb(center: Point, r: number, anchors: readonly Point[] = [], spokes = 8, rings = 3) {
  const [cx, cy] = center;
  const at = (i: number, d: number): Point => {
    const a = (i / spokes) * Math.PI * 2 + 0.3;
    return [cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.9];
  };
  const out = Array.from({ length: spokes }, (_, i) => `M${cx} ${cy}L${f(at(i, r)[0])} ${f(at(i, r)[1])}`);
  for (let k = 1; k <= rings; k++) {
    const d = (r * k) / (rings + 0.4);
    out.push(`${Array.from({ length: spokes + 1 }, (_, i) => `${i ? 'L' : 'M'}${f(at(i % spokes, d)[0])} ${f(at(i % spokes, d)[1])}`).join('')}`);
  }
  // Each anchor ties the nearest spoke's end down to something solid.
  anchors.forEach(([ax, ay]) => {
    const ends = Array.from({ length: spokes }, (_, i) => at(i, r));
    const [ex, ey] = ends.reduce((a, b) => (Math.hypot(b[0] - ax, b[1] - ay) < Math.hypot(a[0] - ax, a[1] - ay) ? b : a));
    out.push(`M${f(ex)} ${f(ey)}L${ax} ${ay}`);
  });
  return out;
}

/**
 * A small spider, round and red, with two white eyes. Drawn round its middle; the
 * room's CSS lowers it on its thread and lets it bob.
 */
function Spider({ x, y, scale = 1.6, thread }: { x: number; y: number; scale?: number; thread?: number }) {
  return (
    <g className="room-spider" style={{ transformOrigin: `${x}px ${y - (thread ?? 0)}px` }}>
      {thread ? <path className="room-thread" d={`M${x} ${y - thread}V${y - 2.6 * scale}`} /> : null}
      <g transform={`translate(${x} ${y}) scale(${scale})`}>
        <path className="room-spider-legs" d="M-1.3-1.1l-2.3-1.9-.7-1.7M-1.7-.1l-3.1-.7-1.1-1.4M-1.7 1l-3 1.2-.8 1.8M-1.3 2.1l-2.2 2.3-.3 1.7M1.3-1.1l2.3-1.9.7-1.7M1.7-.1l3.1-.7 1.1-1.4M1.7 1l3 1.2.8 1.8M1.3 2.1l2.2 2.3.3 1.7" />
        <circle className="room-spider-body" cx="0" cy="1.3" r="2.3" />
        <circle className="room-spider-body" cx="0" cy="-1.5" r="1.5" />
        <circle className="room-spider-eye" cx="-.55" cy="-1.7" r=".45" />
        <circle className="room-spider-eye" cx=".55" cy="-1.7" r=".45" />
      </g>
    </g>
  );
}

type Scene = { origin: string; threads: readonly string[]; dew: readonly Point[]; spider: { x: number; y: number; thread?: number; scale?: number } };

/** Which of an object's three hover scenes shows. */
const sceneOf = (turn: number) => turn % 3;

/** The cabinet's cobweb for this turn: the silk spreading from its origin, its dew, and the spider. */
function Web({ turn }: { turn: number }) {
  const scene = WEBS[sceneOf(turn)] ?? WEBS[0];
  if (!scene) return null;
  return (
    <g key={turn} className="room-web">
      <g className="room-silk" style={{ transformOrigin: scene.origin }}>
        {scene.threads.map((d, i) => <path key={i} d={d} />)}
        {scene.dew.map(([x, y], i) => <circle key={i} className="room-dew" cx={x} cy={y} r="1.1" />)}
      </g>
      <Spider {...scene.spider} />
    </g>
  );
}

// The archive box's three cobweb scenes, one per hover, in turn. Each is the
// web's threads, where it grows from, the dew that catches the light, and where
// the spider is. The first is the half web in the right-hand corner with the
// spider dropping beside it, Patrick's favorite. Only the archive gathers webs
// (Patrick, October 10, 2026).
const WEBS: readonly Scene[] = [
  // The corner between the box's right side and the shelf, the spider dropping from the box's top corner.
  { origin: '130px 178px', threads: cornerWeb([130, 178], 38, 0, 90), dew: [[152, 167], [141, 156], [161, 172]] as Point[], spider: { x: 135, y: 140, thread: 22 } },
  // The corner on the left, the spider dangling from the drawer's handle.
  { origin: '30px 178px', threads: cornerWeb([30, 178], 36, 90, 180), dew: [[12, 168], [22, 158], [8, 174]] as Point[], spider: { x: 80, y: 160, thread: 8 } },
  // A small orb web strung above the folders, tied to their two tabs, the spider sitting in the middle.
  { origin: '82px 90px', threads: orbWeb([82, 60], 16, [[59, 86], [104, 96]], 9, 4), dew: [[70, 53], [94, 66], [77, 72]] as Point[], spider: { x: 82, y: 60, scale: 1.2 } },
];

/**
 * The Archive as a card-file box (Patrick, October 16, 2026): one drawer with its
 * label holder and handle, and two folders standing in it, the back one taller
 * with its tab on the left and the front one with its tab on the right, clear of
 * each other. The folders run deep into the box so they still stand in it when
 * they rise on hover. `turn` picks the cobweb.
 */
export function ArchiveBox({ turn = 0 }: { turn?: number }) {
  return (
    <svg className="room-art" viewBox="0 0 160 180" aria-hidden="true" focusable="false">
      <g className="room-lift">
        <path className="room-folder" d="M42 132V90h10l2-4h10l2 4h36v42" />
        <g className="room-folder is-second">
          <path d="M50 132V100h46l2-4h12l2 4h6v32" />
          <rect className="room-accent" x="99.5" y="97" width="9" height="2.5" rx="1" />
        </g>
        <rect className="room-body" x="30" y="118" width="100" height="60" rx="4" />
        <rect x="72" y="132" width="16" height="6" rx="1" />
        <rect x="66" y="148" width="28" height="4" rx="2" />
        <Web turn={turn} />
      </g>
    </svg>
  );
}

/**
 * Three reels of plain glyphs under a SLOP sign. `turn` picks the hover: the lever
 * pulls, the reels spin once and a coin drops; the sign flickers on like neon;
 * or the lever pulls and three coins drop, a jackpot.
 */
export function SlotMachineArt({ turn = 0 }: { turn?: number }) {
  const window = useId();
  return (
    <svg className="room-art" viewBox="0 0 160 180" aria-hidden="true" focusable="false" data-turn={sceneOf(turn)}>
      <defs>
        <clipPath id={window}><rect x="38" y="80" width="84" height="40" rx="4" /></clipPath>
      </defs>
      <g className="room-lift">
        <path d="M136 116h10" />
        <path className="room-arm" d="M146 116V62" />
        <circle className="room-knob" cx="146" cy="56" r="6" />
        <path className="room-body" d="M30 66c0-32 100-32 100 0" />
        <circle className="room-lamp" cx="80" cy="37" r="3.5" />
        {/* Half a letter space right of centre: the spacing trails the last letter. */}
        <text className="room-sign" x="81.4" y="60" textAnchor="middle">SLOP</text>
        {/* The neon: the sign again in the accent, flickering on over the muted one. */}
        <text className="room-sign room-neon" x="81.4" y="60" textAnchor="middle">SLOP</text>
        <rect className="room-body" x="24" y="64" width="112" height="114" rx="10" />
        <rect className="room-window" x="38" y="80" width="84" height="40" rx="4" />
        <g clipPath={`url(#${window})`} className="room-reels">
          <g className="room-reel">
            <circle cx="52" cy="100" r="7" /><path d="M45 140h14M52 133v14" /><circle cx="52" cy="180" r="7" />
          </g>
          <g className="room-reel is-second">
            <rect x="73" y="93" width="14" height="14" rx="2" /><circle cx="80" cy="140" r="7" /><rect x="73" y="173" width="14" height="14" rx="2" />
          </g>
          <g className="room-reel is-third">
            <path d="M101 107l7-14 7 14z" /><rect x="101" y="133" width="14" height="14" rx="2" /><path d="M101 187l7-14 7 14z" />
          </g>
        </g>
        <path className="room-window-rule" d="M66 80v40M94 80v40" />
        <rect x="38" y="80" width="84" height="40" rx="4" />
        <rect x="72" y="132" width="16" height="4" rx="2" />
        <circle className="room-coin" cx="92" cy="150" r="3.5" />
        {/* The jackpot's other two coins, landing either side of the first. */}
        <circle className="room-coin is-second" cx="84" cy="150" r="3.5" />
        <circle className="room-coin is-third" cx="88" cy="146" r="3.5" />
        <path className="room-tray" d="M48 152h64v8a6 6 0 0 1-6 6H54a6 6 0 0 1-6-6z" />
      </g>
    </svg>
  );
}

/**
 * A rangefinder. `turn` picks the hover: the aperture closes, as if taking the
 * picture; a glint crosses the lens; or the focus ring turns.
 */
export function Camera({ turn = 0 }: { turn?: number }) {
  const lens = useId();
  return (
    <svg className="room-art" viewBox="0 0 160 180" aria-hidden="true" focusable="false" data-turn={sceneOf(turn)}>
      <defs>
        <clipPath id={lens}><circle cx="80" cy="140" r="26" /></clipPath>
      </defs>
      <g className="room-lift">
        <path className="room-body" d="M58 100l7-14h30l7 14" />
        <rect className="room-body" x="108" y="92" width="14" height="8" rx="2" />
        <rect className="room-body" x="30" y="100" width="100" height="78" rx="8" />
        <rect x="38" y="108" width="12" height="7" rx="1.5" />
        <circle className="room-lens" cx="80" cy="140" r="26" />
        <circle cx="80" cy="140" r="18" />
        <circle className="room-aperture room-accent" cx="80" cy="140" r="10" />
        {/* The focus ring's mark, which turns as if focusing. */}
        <path className="room-focus" d="M80 114v4" />
        {/* A soft band of light that sweeps across the glass. */}
        <g clipPath={`url(#${lens})`}>
          <path className="room-glint" d="M64 108l-14 64h10l14-64z" />
        </g>
      </g>
    </svg>
  );
}
