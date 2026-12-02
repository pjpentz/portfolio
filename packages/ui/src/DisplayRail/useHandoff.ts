import { useEffect, useRef, type RefObject } from 'react';
import { motionTokens } from '@portfolio/tokens';
import { useReducedMotion } from '../behaviors/useMediaQuery.ts';

type Box = { left: number; top: number; width: number; height: number };

/**
 * Whether the handoff plays every time the visitor scrolls down past the hero with
 * music on, or once each time the music starts (Patrick, November 25, 2026: every
 * time, for now; he may want it once later).
 */
const EVERY_TIME = true;

/**
 * The sun's handoff into the display rail (Patrick, November 25, 2026): visitors
 * watching the middle never noticed the corner, so while music plays, as soon as they
 * scroll down from the top, the sun lifts out of the hero's Music button, crosses the
 * page to the bottom left and sets into the rail's Music button, which arrives to meet
 * it. The hero's buttons stay where they are, the Music one dark while the rail has
 * its sun, and scroll away with the page; scrolling back to the top, the rail goes as
 * it always has, and the sun rises in the hero's button again. Desktop only, where the
 * rail is; never with reduced motion.
 *
 * `active` is whether it may play: music on, on a desktop. `hold` keeps the rail on
 * screen (DisplayRail) while the hero's controls are still in view. `heroInView`
 * changes as a hero mounts or leaves, so a new one is taken up before its first scroll.
 */
export function useHandoff(rail: RefObject<HTMLElement | null>, visible: boolean, active: boolean, hold: (on: boolean) => void, heroInView: boolean) {
  const reduce = useReducedMotion();
  const shown = useRef(visible);
  const waiting = useRef<(() => void) | null>(null);
  const rebind = useRef<(() => void) | null>(null);
  shown.current = visible;
  // A trip that landed before the rail was due: the rail is due now.
  useEffect(() => { if (visible) waiting.current?.(); }, [visible]);
  // Reduced motion, even switched on mid-song, calls off any trip and stops watching.
  useEffect(() => {
    const host = rail.current;
    if (!active || !host || reduce) return;
    const watching = watch(host, hold, () => shown.current, swap => { waiting.current = swap; });
    rebind.current = watching.bind;
    return () => {
      rebind.current = null;
      watching.stop();
    };
  }, [active, rail, hold, reduce]);
  useEffect(() => { rebind.current?.(); }, [heroInView]);
}

const heroGroup = () => document.querySelector<HTMLElement>('.home-hero .display-controls');
const heroMusic = (hero: HTMLElement) => hero.querySelector<HTMLElement>(':scope > .music-control');
const railMusic = (host: HTMLElement) => host.querySelector<HTMLElement>(':scope > .music-control');
const box = (r: DOMRect): Box => ({ left: r.left, top: r.top, width: r.width, height: r.height });
/** A rail button's resting box, as laid out now, less whatever the rail's own slide in or out is doing. */
function slot(host: HTMLElement, el: HTMLElement): Box {
  const r = el.getBoundingClientRect();
  const moved = new DOMMatrixReadOnly(getComputedStyle(host).transform === 'none' ? undefined : getComputedStyle(host).transform);
  return { left: r.left - moved.m41, top: r.top - moved.m42, width: r.width, height: r.height };
}
const centre = (b: Box) => ({ x: b.left + b.width / 2, y: b.top + b.height / 2 });
/**
 * Where a button draws its sun (sun-shader.ts): its radius, its horizon on screen, and
 * how far its middle stands above the horizon, in the small buttons' a little higher.
 */
function sunOf(b: Box, small: boolean) {
  const r = Math.min(b.height * 0.5, b.width * 0.36);
  return { r, horizon: centre(b).y + Math.min(b.height * 0.21, r - b.height * 0.2), lift: small ? b.height * 0.065 : 0 };
}

/** The layer the sun travels in, over the page and under the header, as the rail is. */
function layer(host: HTMLElement) {
  const el = document.createElement('div');
  el.className = 'rail-handoff';
  el.setAttribute('aria-hidden', 'true');
  const theme = host.getAttribute('data-theme');
  if (theme) el.dataset.theme = theme;
  document.body.append(el);
  return el;
}

/** The rail takes over at once where the sun is, with no fade between them. */
function showRail(host: HTMLElement) {
  host.setAttribute('data-landed', '');
  host.removeAttribute('data-handoff');
  requestAnimationFrame(() => requestAnimationFrame(() => host.removeAttribute('data-landed')));
}

/**
 * Watches the scroll, and on the first scroll down from the top (24 px) sends the sun
 * to the corner, while the hero's button is still in view. It brings the rail with it,
 * held on screen while the hero's controls are still in view. Skipped when the page is
 * already moving fast or the controls went under the header in one jump: the trip
 * would start off screen, a circle from nowhere. Back above the line, it's called off
 * if still on its way, the hero's sun rises again and the rail goes.
 */
function watch(host: HTMLElement, hold: (on: boolean) => void, railShown: () => boolean, onWait: (swap: (() => void) | null) => void) {
  const header = document.querySelector<HTMLElement>('.site-header');
  // The hero on the page now. The rail stays across pages, so the hero is found again on each scroll: one that
  // mounted after the music started (from a project page to home), or a new one after leaving home and coming back.
  let hero: HTMLElement | null = null, music: HTMLElement | null = null;
  let line = 0, above = false, lastTop = 0, lastAt = 0;
  let stop: (() => void) | null = null, held = false, played = false;
  // The rail comes, held on screen; the hero's Music button stays, dark while the rail has its sun.
  const bring = () => {
    if (held || !music) return;
    held = true;
    music.setAttribute('data-sun-dark', '');
    hold(true);
  };
  const release = () => {
    if (!held) return;
    held = false;
    music?.removeAttribute('data-sun-dark');
    hold(false);
  };
  const end = () => {
    stop?.();
    stop = null;
    onWait(null);
  };
  /** Follows the hero on the page: lets go of one that left, and takes up one that arrived. */
  const bind = (): boolean => {
    const found = heroGroup();
    const button = found && heroMusic(found);
    if (found === hero && button === music) return !!hero;
    end();
    release();
    hero = found && button ? found : null;
    music = hero ? button : null;
    if (!hero) return false;
    const top = hero.getBoundingClientRect().top;
    // The line is 24 px down from where the controls rest at the top of the page.
    line = top + scrollY - 24;
    above = top <= line;
    lastTop = top;
    lastAt = performance.now();
    return true;
  };
  const scrolled = () => {
    if (!bind() || !hero || !music) return;
    const now = performance.now(), top = hero.getBoundingClientRect().top, past = top <= line;
    // How fast the page is moving, in px a millisecond.
    const speed = Math.abs(top - lastTop) / Math.max(1, now - lastAt);
    lastTop = top;
    lastAt = now;
    const fast = speed > 2.5 || top < (header?.offsetHeight ?? 64);
    if (past && !above && !stop && (EVERY_TIME || !played) && !fast) {
      const run = glide(host, hero, music, railShown, bring);
      if (run) {
        played = true;
        stop = run.cancel;
        run.landed.then(() => {
          // Called off or replaced while it landed: nothing more to do.
          if (stop !== run.cancel) return;
          bring();
          const swap = () => {
            onWait(null);
            run.finish();
            stop = null;
          };
          if (railShown()) swap();
          else onWait(swap);
        }, () => {});
      }
    }
    if (!past && above) {
      if (stop) end();
      release();
    }
    above = past;
  };
  bind();
  addEventListener('scroll', scrolled, { passive: true });
  return {
    bind,
    stop: () => {
      removeEventListener('scroll', scrolled);
      end();
      release();
    },
  };
}

/**
 * The sun's trip, one continuous move about a second long (motion token handoffSun):
 * it lifts out of the hero's button (drawn inside it, under its pause, so it scrolls
 * with it), and before it has finished rising it is already drifting toward the
 * corner, across leading and down following, so the path curves; before the trip is
 * over it is already sinking into the rail's horizon (inside the rail's button, under
 * its pause). Mid-way it comes a little toward the viewer, about 8%, and settles back;
 * at its fastest it lengthens a little along its path, at most 6%, and rounds as it
 * slows. The hero's light fades behind it as it leaves, and the rail's comes up under
 * it as it sets. Crisp, in the button's own colour (MusicSun sets --music-tint).
 *
 * It moves by transform only, frame by frame, and changes layer only when wholly in the
 * clear, so the change can't be seen; it leaves the hero's layer as soon as it has
 * risen, decided before it's placed, so a late frame can't leave it under the horizon.
 */
function glide(host: HTMLElement, hero: HTMLElement, source: HTMLElement, railShown: () => boolean, bring: () => void) {
  const target = railMusic(host);
  const tint = source.style.getPropertyValue('--music-tint');
  if (!target || !tint) return null;
  const ra = sunOf(box(source.getBoundingClientRect()), false).r;
  // Where the rail's button draws its sun, measured again each frame, so the sun sets exactly into it.
  const into = () => {
    const b = slot(host, target), sb = sunOf(b, true);
    return { b, sb, bx: centre(b).x, upB: sb.horizon - sb.r * 1.15, restB: sb.horizon - sb.lift };
  };
  host.setAttribute('data-handoff', '');
  // The hero's light fades behind the sun as it lifts.
  source.setAttribute('data-sun-fade', '');
  source.setAttribute('data-sun-away', '');
  const over = layer(host);
  const disc = document.createElement('div');
  disc.className = 'rail-handoff-disc';
  Object.assign(disc.style, { width: `${2 * ra}px`, height: `${2 * ra}px`, background: tint });
  // A horizon laid in `parent`: a box from the window's top left down to the line, so nothing shows below it. As wide
  // as the page, not the window, whose width counts the scrollbar: wider, it made the page scroll sideways.
  const horizon = (parent: HTMLElement, at: { left: number; top: number }, line: number) => {
    const clip = document.createElement('div');
    clip.className = 'rail-handoff-horizon';
    Object.assign(clip.style, { left: `${-at.left}px`, top: `${-at.top}px`, width: `${document.documentElement.clientWidth}px`, height: `${line}px` });
    parent.append(clip);
    return clip;
  };
  const first = box(source.getBoundingClientRect());
  let home: HTMLElement = horizon(source, first, sunOf(first, false).horizon);
  home.append(disc);
  const clips: HTMLElement[] = [home];
  const length = motionTokens.duration.handoffSun.value, fadeTime = motionTokens.duration.base.value;
  const ease = (x: number) => x * x * (3 - 2 * x), lead = (x: number) => 1 - (1 - x) ** 3;
  const span = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)));
  const start = performance.now();
  let frame = 0, settle = 0, cancelled = false, place: 'hero' | 'open' | 'rail' = 'hero', railUp = false, warmed = false, prev: { x: number; y: number; at: number } | null = null;
  let resolve = () => {};
  const landed = new Promise<void>(done => { resolve = done; });
  const overlaps = (x: number, y: number, r: number, k: Box) => x + r > k.left && x - r < k.left + k.width && y + r > k.top && y - r < k.top + k.height;
  const tick = (now: number) => {
    const t = Math.min(1, (now - start) / length);
    const a = box(source.getBoundingClientRect()), sa = sunOf(a, false), ax = centre(a).x;
    const { b, sb, bx, upB, restB } = into(), rb = sb.r;
    // In the button's colour now: the rail's once it's up, the hero's before (MusicSun keeps --music-tint current).
    disc.style.background = (railUp ? target : source).style.getPropertyValue('--music-tint') || tint;
    // Rise (0 to .36); across (.16 to .86), drifting while it still rises; down (.36 to .86), once it has cleared its
    // horizon, or it would dip back under it; set (.68 to 1), before the trip is over. Each overlaps the next.
    const u = ease(span(t, 0, 0.36)), w = span(t, 0.16, 0.86), fall = span(t, 0.36, 0.86), down = span(t, 0.68, 1);
    const hy = sa.horizon - ra * 1.15 * u, ry = upB + (restB - upB) * ease(down);
    const x = ax + (bx - ax) * lead(w), y = hy + (ry - hy) * ease(fall);
    const r = (ra + (rb - ra) * ease(w)) * (1 + 0.08 * Math.sin(Math.PI * w));
    // Into the open once risen, or sooner if clear of the hero's horizon and button.
    if (place === 'hero' && (u >= 0.999 || (y + r < sa.horizon - 1 && !overlaps(x, y, r, { left: a.left - 2, top: a.top - 2, width: a.width + 4, height: a.height + 4 })))) {
      place = 'open';
      over.append(disc);
    }
    // The rail comes once the sun is out in the open, its own sun held back until this one sets.
    if (place !== 'hero') bring();
    if (!railUp && place !== 'hero' && railShown()) {
      railUp = true;
      target.setAttribute('data-sun-away', '');
      showRail(host);
    }
    // Into the rail's button as it nears it.
    if (place === 'open' && (overlaps(x, y, r, { left: b.left - 4, top: b.top - 4, width: b.width + 8, height: b.height + 8 }) || y + r > sb.horizon - 1)) {
      place = 'rail';
      home = railUp ? horizon(target, b, sb.horizon) : horizon(over, { left: 0, top: 0 }, sb.horizon);
      clips.push(home);
      home.append(disc);
    }
    const holder = place === 'open' ? over : home;
    const at = holder.getBoundingClientRect();
    let shape = `scale(${r / ra})`;
    if (prev) {
      // Lengthened along its path at speed: px a millisecond to at most 6%.
      const dx = x - prev.x, dy = y - prev.y, speed = Math.hypot(dx, dy) / Math.max(1, now - prev.at);
      const k = Math.min(0.06, speed * 0.03), turn = Math.atan2(dy, dx);
      if (k > 0.002) shape = `rotate(${turn}rad) scale(${(r / ra) * (1 + k)}, ${(r / ra) / (1 + k)}) rotate(${-turn}rad)`;
    }
    prev = { x, y, at: now };
    disc.style.transform = `translate(${x - ra - at.left}px, ${y - ra - at.top}px) ${shape}`;
    // The rail's light comes up under it as it settles.
    if (!warmed && railUp && t > 0.88) {
      warmed = true;
      target.setAttribute('data-sun-fade', '');
      target.removeAttribute('data-sun-away');
    }
    if (t < 1) frame = requestAnimationFrame(tick);
    else settle = window.setTimeout(() => { if (!cancelled) resolve(); }, railUp ? fadeTime : 0);
  };
  frame = requestAnimationFrame(tick);
  const tidy = () => {
    cancelAnimationFrame(frame);
    window.clearTimeout(settle);
    clips.forEach(c => c.remove());
    disc.remove();
    over.remove();
    for (const el of [source, target]) {
      el.removeAttribute('data-sun-away');
      el.removeAttribute('data-sun-fade');
    }
  };
  return {
    landed,
    finish: () => {
      showRail(host);
      tidy();
    },
    cancel: () => {
      cancelled = true;
      tidy();
      host.removeAttribute('data-handoff');
    },
  };
}
