import { clamp01, mix, smooth, type Point, type Rect } from '@portfolio/demo-engine';
import { target, useDemo } from '@portfolio/demo-engine/react';
import { AppShell, ClientList, Logo, PageView, SidebarView, type Appearance } from '@portfolio/ui-simplepractice-redesign';
import { APP, ASIDE, REST, WINDOW } from './script.ts';
import { OPENING, productState, type AppState } from './state.ts';

const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
/** Quick through the middle, soft at both ends: the intro's snappier move. */
const easeQuint = (p: number) => (p < 0.5 ? 16 * p ** 5 : 1 - Math.pow(-2 * p + 2, 5) / 2);

const mixRect = (a: Rect, b: Rect, p: number): Rect => ({ x: mix(a.x, b.x, p), y: mix(a.y, b.y, p), width: mix(a.width, b.width, p), height: mix(a.height, b.height, p) });
/** Where an app sits inside its field: offset and scale, in field pixels. */
type Pose = { dx: number; dy: number; s: number };
const mixPose = (a: Pose, b: Pose, p: number): Pose => ({ dx: mix(a.dx, b.dx, p), dy: mix(a.dy, b.dy, p), s: mix(a.s, b.s, p) });

/*
 The collage, in window pixels: three rounded fields 24px apart, like the
 rebrand's touchpoints section. The brand's colors are the rebrand's own.
*/
const GAP = 24;
const LEFT_WIDTH = 672;
const TOP_HEIGHT = 498;
const SUN_FIELD: Rect = { x: 0, y: 0, width: LEFT_WIDTH, height: APP.height };
const SKY_FIELD: Rect = { x: LEFT_WIDTH + GAP, y: 0, width: APP.width - LEFT_WIDTH - GAP, height: TOP_HEIGHT };
const TEAL_FIELD: Rect = { x: SKY_FIELD.x, y: TOP_HEIGHT + GAP, width: SKY_FIELD.width, height: APP.height - TOP_HEIGHT - GAP };
const FULL: Rect = { x: 0, y: 0, width: APP.width, height: APP.height };
const COLORS = { sun: '#ffc700', sky: '#a5e1f6', teal: '#123333' };

/**
 * The app in the sky field at 140%: its top-left corner a little in from the
 * field's left edge, so the rail, the second tier and the start of Mason's
 * profile show and the field crops the rest.
 */
const TOUCH: Pose = { dx: 168, dy: 104, s: 1.4 };
const OPEN: Pose = { dx: 0, dy: 0, s: 1 };
/** The client list in the teal field: its top-right corner, where the yellow New button sits. */
const LIST_POSE: Pose = { dx: TEAL_FIELD.width - 40 - APP.width * 1.1, dy: 72, s: 1.1 };

const FIELD_RADIUS = 40;
const WINDOW_RADIUS = 10;

/** The logo as the rail draws it, in app pixels. */
const RAIL_LOGO = { x: 27.3, y: 16, width: 25.4 };
/** The butterfly as the brand shows it: large and white, centered on the Sun field. */
const BRAND_MARK = { width: 220, x: SUN_FIELD.width / 2 - 110, y: SUN_FIELD.height / 2 - 105 };
/** The mark's height over its width, from the Logo's 25.4 × 24 box. */
const MARK_RATIO = 24 / 25.4;

/** Where the butterfly is and how it's drawn: its box, its wings' openness, its tilt in degrees and how far its color has turned to the rail's. */
type Mark = { x: number; y: number; width: number; wings: number; tilt: number; ink: number };

/** 0 at a, 1 at b, eased at both ends. */
const between = (a: number, b: number, x: number) => smooth((x - a) / (b - a));
const lerpLog = (a: number, b: number, p: number) => Math.exp(mix(Math.log(a), Math.log(b), p));
const center = (m: { x: number; y: number; width: number }): Point => ({ x: m.x + m.width / 2, y: m.y + (m.width * MARK_RATIO) / 2 });

/**
 * The entrance, p 0..1 through the flight. It takes off and beats its
 * wings twice along a short arc that rises out of the Sun field and comes
 * down onto the logo from above, then glides the last stretch with its wings
 * open and lands at rest. It shrinks evenly as it goes, leans a little into
 * its path, and takes the rail's color as it leaves the yellow.
 */
function flight(p: number, from: Mark, to: Mark): Mark {
  // Even through the middle and at rest at both ends: the first beat lifts it off the yellow, the second carries it across.
  const u = smooth(p);
  const a = center(from);
  const b = center(to);
  // The arc's pull: above both ends, a little past halfway across.
  const c = { x: mix(a.x, b.x, 0.55), y: Math.min(a.y, b.y) - 110 };
  const along = (k: 'x' | 'y') => (1 - u) * (1 - u) * a[k] + 2 * u * (1 - u) * c[k] + u * u * b[k];
  const heading = (k: 'x' | 'y') => (1 - u) * (c[k] - a[k]) + u * (b[k] - c[k]);
  const width = lerpLog(from.width, to.width, u);
  // Two full beats in the first 68% of the flight, then wings open for the glide in.
  const beats = clamp01(p / 0.68) * 2;
  const wings = 1 - (0.8 * (1 - Math.cos(2 * Math.PI * beats))) / 2;
  // Lean into the path once it has taken off, and level out before it lands.
  // Level at both ends, so the opening frame matches the lift's last one.
  const tilt = ((Math.atan2(heading('y'), heading('x')) * 180) / Math.PI) * 0.35 * between(0, 0.2, p) * (1 - between(0.75, 1, p));
  const x = along('x');
  // White on the brand's field, the rail's ink in the product: it turns as it crosses the yellow's edge.
  const edge = SUN_FIELD.x + SUN_FIELD.width;
  const ink = between(edge - width * 0.4, edge + GAP + width * 0.4, x);
  return { x: x - width / 2, y: along('y') - (width * MARK_RATIO) / 2, width, wings, tilt, ink };
}

/**
 * The butterfly at the moment: on the Sun field, in flight, or gone into the
 * rail as its logo. `landing` and `lifting` are the progress of the entrance
 * and of the lift at the loop.
 */
function markAt(landing: number, lifting: number, logo: Mark): Mark {
  const brand: Mark = { ...BRAND_MARK, wings: 1, tilt: 0, ink: 0 };
  if (lifting <= 0) return flight(landing, brand, logo);
  // The lift Patrick likes: straight back to the Sun field, eased at both ends.
  const p = 1 - ease(lifting);
  return { x: mix(brand.x, logo.x, p), y: mix(brand.y, logo.y, p), width: mix(brand.width, logo.width, p), wings: 1, tilt: 0, ink: clamp01(p) };
}

/** The mark's body line, along its lower edge, and the point on it the wings fold toward, in the Logo's box. */
const BODY_ANGLE = -24.2;
const BODY_ORIGIN = '61% 87.5%';

/** Light gray, Patrick's pick, with the brand's yellow kept for the plus and the New button. */
const look = (mode: Appearance['mode']): Appearance => ({ mode, nav: 'light-gray', color: 'sun' });

export function World() {
  const { t, script, theme, hovered, pressed, probing } = useDemo();
  const progress = (id: string) => script.progress(id, t);
  const state = productState(script, t, { hovered, pressed, probing });

  const opened = probing ? 1 : easeQuint(progress('open')) * (1 - easeQuint(progress('fold')));
  const field = mixRect(SKY_FIELD, FULL, opened);
  const pose = mixPose(TOUCH, OPEN, opened);
  const fieldRadius = mix(FIELD_RADIUS, WINDOW_RADIUS, opened);

  // The butterfly flies from the Sun field onto the app's logo, and lifts back at the end.
  const landing = progress('land');
  const lifting = progress('lift');
  const flying = !probing && (landing < 1 || lifting > 0);
  const logo: Mark = { x: field.x + pose.dx + RAIL_LOGO.x * pose.s, y: field.y + pose.dy + RAIL_LOGO.y * pose.s, width: RAIL_LOGO.width * pose.s, wings: 1, tilt: 0, ink: 1 };
  const mark = markAt(landing, lifting, logo);
  // The butterfly becomes the logo: the rail has none until it lands, and none once it lifts off again.
  const railLogo = probing || !flying;
  // White on the Sun field, then the rail's own logo color as it lands.
  const railInk = theme === 'dark' ? 'oklch(0.94 0.006 195)' : 'oklch(0.297 0.038 195)';

  const app = (shown: AppState) => (
    <AppShell
      appearance={look(theme)}
      logo={railLogo}
      page={shown.page}
      pill={shown.pill}
      hover={shown.hover}
      pressed={shown.pressed}
      inboxQuiet={shown.quiet}
      // Going back to the list stays in Clients, so only Inbox brings in a new second tier.
      sidebar={<SidebarView page={shown.page} enter={shown.page === 'inbox' ? shown.enter : undefined} />}
    >
      <PageView page={shown.page} enter={shown.enter} props={{ profile: { chartIn: shown.chartIn, hover: shown.hover } }} />
    </AppShell>
  );

  return (
    <div className="spb-world">
      <div className="spb-collage" style={{ left: WINDOW.x, top: WINDOW.y, width: WINDOW.width, height: WINDOW.height }}>
        {!probing && opened < 1 && (
          <>
            <span className="spb-field" style={{ ...box(SUN_FIELD), borderRadius: FIELD_RADIUS, background: COLORS.sun }} />
            <span className="spb-field" style={{ ...box(TEAL_FIELD), borderRadius: FIELD_RADIUS, background: COLORS.teal }}>
              <span className="spb-app is-still" style={{ transform: transform(LIST_POSE), borderRadius: 14 }}>
                <AppShell appearance={look(theme)} page="clients"><ClientList /></AppShell>
              </span>
            </span>
          </>
        )}
        {/* The sky field holds the app and opens out into its window. */}
        <span className="spb-field is-window" style={{ ...box(field), borderRadius: fieldRadius, background: opened >= 1 ? 'transparent' : COLORS.sky, boxShadow: opened > 0 ? 'var(--demo-window-shadow)' : undefined }}>
          <span className="spb-app" style={{ transform: transform(pose), borderRadius: mix(14, WINDOW_RADIUS, opened) }}>
            {app(state.app)}
            {state.reset > 0 && (
              <span className="spb-reset" style={{ opacity: state.reset }}>
                {app(OPENING)}
              </span>
            )}
          </span>
        </span>
        {/* The rail's own logo takes over once the butterfly has landed. */}
        {flying && (
          <span
            className="spb-mark"
            style={{
              left: mark.x,
              top: mark.y,
              width: mark.width,
              color: `color-mix(in oklab, ${railInk} ${Math.round(clamp01(mark.ink) * 100)}%, #fff)`,
              // A wingbeat: both wings fold toward the body line and open again.
              ...(mark.wings < 1 || mark.tilt !== 0 ? { transform: `rotate(${mark.tilt + BODY_ANGLE}deg) scaleY(${mark.wings}) rotate(${-BODY_ANGLE}deg)`, transformOrigin: BODY_ORIGIN } : {}),
            }}
          >
            <Logo />
          </span>
        )}
      </div>
      <span className="spb-spot" style={{ left: REST.x - 4, top: REST.y - 4 }} {...target('rest')} />
      <span className="spb-spot" style={{ left: ASIDE.x - 4, top: ASIDE.y - 4 }} {...target('aside')} />
    </div>
  );
}

const box = (r: Rect) => ({ left: r.x, top: r.y, width: r.width, height: r.height });
const transform = (p: Pose) => `translate(${p.dx}px, ${p.dy}px) scale(${p.s})`;
