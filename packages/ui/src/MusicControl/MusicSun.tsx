import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../behaviors/useMediaQuery.ts';
import { analyse, interludeWeight } from '../music/analysis.ts';
import { easedAccent } from './project-accent.ts';
import { SUN_FRAGMENT } from './sun-shader.ts';
import { closeCanvas, colourReader, isDark, onThemeChange, openCanvas, setBands, type Rgb } from './webgl.ts';

/** How far the sun comes up while it waits for the first sound: just over the horizon. */
const WAITING_RISE = 0.3;

/**
 * The Music button's light while music plays: a sun with the pause inside it, rising
 * on play and setting on a pause (sun-shader.ts says what it draws). The canvas sits
 * under the button's frame and reaches 24 px past it, for the edge's glow.
 *
 * Its colour is the project's in view (project-accent.ts), handed on to the hero's
 * headline (`--music-project`) and to the handoff into the rail (`--music-tint`), so
 * they match. A button whose sun is away or left dark by the handoff (useHandoff:
 * `data-sun-away`, `data-sun-dark`) holds it below the horizon, so it rises again when
 * it comes back; in the rail it stays risen, since the handoff brings it in risen. Music
 * started on the rail's own button rises there, as the hero's does (Patrick,
 * December 1, 2026).
 *
 * Pressed before the first track makes a sound (`waiting`), the sun comes up only a
 * little and holds low on the horizon, then rises with the music.
 *
 * With reduced motion the sun is drawn risen and still, or low while it waits. Nothing draws off screen, in
 * a hidden tab or while the control is put away. The canvas is kept once made, and
 * hidden when there's nothing to show, since tearing a WebGL canvas down flashes.
 */
export function MusicSun({ on, waiting = false, shown = true }: { on: boolean; waiting?: boolean; shown?: boolean }) {
  const host = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const live = useRef({ on, waiting, shown });
  live.current = { on, waiting, shown };
  /** Something changed: starts the frames again. */
  const wake = useRef<() => void>(() => {});
  useEffect(() => wake.current(), [on, waiting, shown]);
  const [losses, setLosses] = useState(0);

  useEffect(() => {
    const holder = host.current;
    const control = holder?.closest<HTMLElement>('.music-control');
    const opened = holder && control ? openCanvas(holder, SUN_FRAGMENT) : null;
    if (!holder || !control || !opened) return;
    const { el, gl, uniform } = opened;
    const at = {
      size: uniform('uSize'), dpr: uniform('uDpr'), box: uniform('uBox'), radius: uniform('uRadius'), on: uniform('uOn'), time: uniform('uTime'),
      beat: uniform('uBeat'), bass: uniform('uBass'), hover: uniform('uHover'), rise: uniform('uRise'), small: uniform('uSmall'),
      moment: uniform('uMoment'), momentK: uniform('uMomentK'), ink: uniform('uInk'), accent: uniform('uAccent'),
    };
    const colours = colourReader(holder);
    let ink: Rgb = [0, 0, 0], base: Rgb = [0, 0, 0], dark = false, themed = false;
    const accent = easedAccent();
    let start = () => {};
    const stopTheme = onThemeChange(() => {
      themed = false;
      start();
    });
    // The rail and the phone's header have the small button.
    const small = control.dataset.place === 'rail';
    const inRail = !!control.closest('.display-rail');
    // The home hero this button sits in, if it does, for its headline's light.
    const heroHost = holder.closest<HTMLElement>('.home-hero');
    let width = 0, height = 0, dpr = 1;
    const size = () => {
      width = holder.offsetWidth;
      height = holder.offsetHeight;
      dpr = Math.min(2, devicePixelRatio || 1);
      const w = Math.round(width * dpr), h = Math.round(height * dpr);
      if (el.width !== w || el.height !== h) {
        el.width = w;
        el.height = h;
      }
      gl.viewport(0, 0, el.width, el.height);
      start();
    };
    const resize = new ResizeObserver(size);

    let hovered = false;
    const over = (e: PointerEvent) => { if (e.pointerType !== 'touch') { hovered = true; start(); } };
    const away = () => { hovered = false; start(); };
    control.addEventListener('pointerenter', over);
    control.addEventListener('pointerleave', away);
    let visible = true;
    const view = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      start();
    });
    // How far the light is up, the pointer over the button, the sun's clock and how far it has come up.
    let fade = 0, hover = 0, flow = 0, rise = 0, frame = 0, running = false, last = 0, dead = false;
    // When the music was paused, and how far the light and the sun were up then, so a pause that happened off screen
    // has already finished fading when the button is seen again. Below 0 while music plays.
    let pausedAt = -1, fadeAtPause = 0, riseAtPause = 0, was = live.current.on;
    // Music started on this button while it was on show and its own: its sun rises, even in the rail. The sun is first
    // made on the first play, so a button on show then has just been pressed.
    const ownSun = () => live.current.shown && !control.hasAttribute('data-sun-away') && !control.hasAttribute('data-sun-dark');
    let rising = was && ownSun();
    let tinted = '', shared = '';
    const returned = () => {
      // A light that went out while the tab was hidden never shows on the way back.
      if (!document.hidden && !live.current.on) fade = 0;
      start();
    };
    document.addEventListener('visibilitychange', returned);
    const bands = new Array<number>(12).fill(0);

    const tick = (now: number) => {
      const { on: playing, waiting, shown: showing } = live.current;
      if (dead || !visible || document.hidden || !showing) {
        // Put away or off screen it shows nothing, so it never comes back showing an old frame.
        el.style.visibility = 'hidden';
        running = false;
        return;
      }
      // A frame's own time can be a touch before the moment the frames were started.
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const ease = (from: number, to: number, seconds: number) => (reduce || Math.abs(to - from) < 0.003 ? to : from + (to - from) * (1 - Math.exp(-dt / seconds)));
      // Paused, the light and the sun go down by the time since the pause, however many frames were drawn.
      const out = pausedAt < 0 ? -1 : (now - pausedAt) / 1000;
      if (out >= 0) fade = reduce ? 0 : fadeAtPause * Math.exp(-out / 0.3);
      else fade = ease(fade, playing ? 1 : 0, 0.16);
      // Under 1% it's gone: nothing left to draw.
      if (fade < 0.01 && !playing) fade = 0;
      hover = ease(hover, hovered ? 1 : 0, 0.1);
      const heard = reduce ? null : analyse(now);
      // With reduced motion the sun's clock stands still: its redraws only follow the colour.
      if (!reduce) flow += dt * (0.7 + 0.9 * (heard?.bass ?? 0));
      // The moments come with the music's interludes: in over most of a second, held, out over a second.
      const interlude = heard?.interlude ?? { kind: 0, since: -1e9 };
      const weight = interludeWeight(now, interlude);
      const smooth = (x: number) => x * x * (3 - 2 * x);
      const up = waiting ? WAITING_RISE : 1;
      rise = reduce ? up : !playing && fade <= 0.003 ? 0 : out >= 0 ? riseAtPause * Math.exp(-out / 0.22) : ease(rise, playing ? up : 0, 0.42);
      // A sun the handoff takes away comes back risen, so it no longer rises on its own.
      if (control.hasAttribute('data-sun-away') || control.hasAttribute('data-sun-dark')) {
        rise = 0;
        rising = false;
      }
      if (inRail && playing && !rising) rise = 1;
      // With reduced motion the sun's rise never moves, so it draws once per change (wake) and on the still timer.
      running = (!reduce && playing) || fade !== (playing ? 1 : 0) || hover !== (hovered ? 1 : 0);
      if (running) frame = requestAnimationFrame(tick);

      if (!themed) {
        dark = isDark(colours.read('var(--color-surface-page)'));
        ink = colours.read('var(--color-text-primary)');
        base = colours.read('var(--music-accent)');
        themed = true;
      }
      const tint = accent(now, dt, dark, reduce, base);
      const css = `rgb(${tint.main.map(v => Math.round(v * 255)).join(' ')})`;
      // The handoff's sun takes this colour; the hero's headline light does too.
      if (css !== tinted) control.style.setProperty('--music-tint', (tinted = css));
      if (heroHost && css !== shared) heroHost.style.setProperty('--music-project', (shared = css));

      const here = holder.getBoundingClientRect(), box = control.getBoundingClientRect();
      // Measured on screen, so an ancestor's scale (the studio's frames) is taken back out.
      const zoom = width ? here.width / width || 1 : 1;
      for (let i = 0; i < 12; i++) bands[i] = heard ? heard.bands[i] ?? 0 : 0.45;
      gl.uniform2f(at.size, width, height);
      gl.uniform1f(at.dpr, dpr);
      gl.uniform4f(at.box, (box.left - here.left) / zoom, (box.top - here.top) / zoom, box.width / zoom, box.height / zoom);
      gl.uniform1f(at.radius, parseFloat(getComputedStyle(control.querySelector('.music-frame') ?? control).borderTopLeftRadius) || 0);
      gl.uniform1f(at.on, smooth(fade));
      gl.uniform1f(at.time, flow);
      gl.uniform1f(at.beat, heard?.beat ?? 0);
      gl.uniform1f(at.bass, heard?.bass ?? 0.4);
      gl.uniform1f(at.hover, hover);
      gl.uniform1f(at.rise, smooth(rise));
      gl.uniform1f(at.small, small ? 1 : 0);
      // The interludes in turn: the rings, the eclipse, then the water.
      gl.uniform1f(at.moment, [0, 2, 3, 1][interlude.kind] ?? 0);
      gl.uniform1f(at.momentK, !reduce && !small ? weight : 0);
      gl.uniform3f(at.ink, ...ink);
      gl.uniform3f(at.accent, ...tint.main);
      setBands(gl, uniform, bands);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const show = fade > 0;
      if (show) gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      el.style.visibility = show ? '' : 'hidden';
    };
    start = () => {
      if (running || dead) return;
      running = true;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    wake.current = () => {
      const playing = live.current.on;
      if (!playing && was) {
        pausedAt = performance.now();
        fadeAtPause = fade;
        riseAtPause = rise;
      }
      if (playing) pausedAt = -1;
      if (playing && !was) rising = ownSun();
      was = playing;
      start();
    };
    // With reduced motion the sun is drawn still, once; a still frame now and then keeps its colour with the project in view.
    const still = reduce ? window.setInterval(() => { if (live.current.on) start(); }, 500) : 0;
    const lost = (e: Event) => {
      e.preventDefault();
      dead = true;
      el.style.visibility = 'hidden';
      cancelAnimationFrame(frame);
      running = false;
      setLosses(n => (n < 3 ? n + 1 : n));
    };
    el.addEventListener('webglcontextlost', lost);
    size();
    resize.observe(holder);
    // The button itself, not its canvas, which reaches 24 px past it: the phone header's slides away leaving 8 px of the
    // canvas in view, and nothing there needs drawing.
    view.observe(control);

    return () => {
      wake.current = () => {};
      window.clearInterval(still);
      cancelAnimationFrame(frame);
      resize.disconnect();
      view.disconnect();
      stopTheme();
      document.removeEventListener('visibilitychange', returned);
      control.removeEventListener('pointerenter', over);
      control.removeEventListener('pointerleave', away);
      heroHost?.style.removeProperty('--music-project');
      colours.dispose();
      el.removeEventListener('webglcontextlost', lost);
      closeCanvas(el, gl);
    };
  }, [reduce, losses]);

  return <span ref={host} className="music-field" aria-hidden="true" />;
}
