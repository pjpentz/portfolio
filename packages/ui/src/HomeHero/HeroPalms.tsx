import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../behaviors/useMediaQuery.ts';
import { analyse, interludeWeight } from '../music/analysis.ts';
import { easedAccent } from '../MusicControl/project-accent.ts';
import { closeCanvas, colourReader, isDark, onThemeChange, openCanvas, setBands, type Rgb } from '../MusicControl/webgl.ts';
import { clearance, compose } from './palms-layout.ts';
import { PALMS_FRAGMENT } from './palms-shader.ts';

/** The grid's pitch, in px: the crosses' size. */
const PITCH = 12;
/** Seconds: how slowly the palms come in when music starts (all but in after three of these, about six), and go on a pause. */
const REVEAL = 2;
const LEAVE = 0.8;
/** The breeze's clock against the music's: a calm half speed. */
const CALM = 0.5;
/** Milliseconds: drawn every other frame, half the work, the time a skipped frame would have had going to the next. */
const FRAME = 28;

/**
 * Palms behind the home hero while music plays (palms-shader.ts says what it draws),
 * from the top of the page to below the hero, edge to edge, behind the type and the
 * controls. They arrive as a wave from the hero's Music button over about six seconds,
 * brighter at first, then settle quiet for as long as the music plays, and fade on a
 * pause. Where they stand is composed for each width (palms-layout.ts).
 *
 * Kept light on the GPU: drawn at no more than 1.25 device pixels a CSS pixel, every
 * other frame, the palms worked out once a cell into a small texture before the marks
 * are drawn from it, and nothing at all off screen, in a hidden tab, or with no music.
 * With reduced motion there are no palms.
 */
export function HeroPalms({ on }: { on: boolean }) {
  const host = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const live = useRef(on);
  live.current = on;
  /** Something changed: starts the frames again. */
  const wake = useRef<() => void>(() => {});
  useEffect(() => wake.current(), [on]);
  const [losses, setLosses] = useState(0);

  useEffect(() => {
    const holder = host.current;
    const heroBox = holder?.parentElement;
    const control = heroBox?.querySelector<HTMLElement>('.display-controls .music-control');
    const opened = holder && heroBox && control && !reduce ? openCanvas(holder, PALMS_FRAGMENT) : null;
    if (!holder || !heroBox || !control || !opened) return;
    const { el, gl, uniform } = opened;
    const u = (name: string) => uniform(name);
    const at = {
      size: u('uSize'), dpr: u('uDpr'), box: u('uBox'), pitch: u('uPitch'), on: u('uOn'), time: u('uTime'), beat: u('uBeat'), swell: u('uSwell'),
      ages: u('uAges'), rung: u('uRung'), level: u('uLevel'), front: u('uFront'), content: u('uContent'), clear: u('uClear'), pointer: u('uPointer'),
      top: u('uTop'), floor: u('uFloor'), trees: u('uTrees'), treeB: u('uTreeB'), treeN: u('uTreeN'), parts: u('uParts'), gust: u('uGust'),
      trail: u('uTrail'), trailAge: u('uTrailAge'), click: u('uClick'), inks: [u('uP1'), u('uP2'), u('uP3'), u('uP4')], accent: u('uAccent'),
      accent2: u('uAccent2'), speck: u('uSpeck'), pass: u('uPass'), lo: u('uLo'), grid: u('uGrid'),
    };
    gl.uniform1i(u('uCells'), 1);
    // Each cell of the grid worked out once into a small texture, then the marks drawn from it.
    const cells = gl.createTexture(), cellBuffer = gl.createFramebuffer();
    let gridW = 0, gridH = 0;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, cells);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.activeTexture(gl.TEXTURE0);
    const trees = new Float32Array(40), treeB = new Float32Array(40);

    const colours = colourReader(holder);
    let grays: Rgb[] = [], base: Rgb = [0, 0, 0], dark = false, themed = false;
    const accent = easedAccent();
    let start = () => {};
    const stopTheme = onThemeChange(() => {
      themed = false;
      start();
    });

    // What the palms keep clear of: the headline and the controls; the header; Select work below.
    const header = document.querySelector<HTMLElement>('.site-header');
    const kept = [heroBox.querySelector<HTMLElement>('.home-hero-type'), heroBox.querySelector<HTMLElement>('.display-controls')].filter(e => e !== null);
    let divider: HTMLElement | null = null;
    const findDivider = () => (divider ??= document.querySelector<HTMLElement>('.home-work')?.querySelector<HTMLElement>('h2, .section-heading') ?? null);
    let width = 0, height = 0, dpr = 1;
    const size = () => {
      // From the top of the page and edge to edge, whatever column the hero sits in.
      const box = heroBox.getBoundingClientRect();
      holder.style.left = `${-box.left}px`;
      holder.style.width = `${document.documentElement.clientWidth}px`;
      holder.style.top = `${-(box.top + scrollY)}px`;
      width = holder.offsetWidth;
      height = holder.offsetHeight;
      dpr = Math.min(1.25, devicePixelRatio || 1);
      const w = Math.round(width * dpr), h = Math.round(height * dpr);
      if (el.width !== w || el.height !== h) {
        el.width = w;
        el.height = h;
      }
      gl.viewport(0, 0, el.width, el.height);
      start();
    };
    const resize = new ResizeObserver(size);
    addEventListener('resize', size);

    // Where a mouse or pen last was, and when, and its speed in px a second, a little smoothed.
    const pointer = { x: 0, y: 0, at: -1e9, vx: 0, vy: 0 };
    // The brush's wake: where the pointer passed and how fast, kept about every 30 ms, the last eight.
    const trail: { x: number; y: number; vx: number; vy: number; at: number }[] = [];
    const wakeA = new Float32Array(32), wakeAge = new Float32Array(8);
    const moved = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const now = performance.now(), gap = Math.max(8, now - pointer.at);
      if (gap < 120) {
        pointer.vx += ((e.clientX - pointer.x) / gap * 1000 - pointer.vx) * 0.5;
        pointer.vy += ((e.clientY - pointer.y) / gap * 1000 - pointer.vy) * 0.5;
      }
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.at = now;
      const lastMark = trail[trail.length - 1];
      if (!lastMark || now - lastMark.at > 30) {
        trail.push({ x: e.clientX, y: e.clientY, vx: pointer.vx, vy: pointer.vy, at: now });
        if (trail.length > 8) trail.shift();
      }
    };
    // The last click or tap among the palms that wasn't on a link or a button.
    const click = { x: 0, y: 0, at: -1e9 };
    const clicked = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target instanceof Element && e.target.closest('a, button, input, textarea, select, [role="button"], [role="radio"]'))) return;
      click.x = e.clientX;
      click.y = e.clientY;
      click.at = performance.now();
      start();
    };
    addEventListener('pointermove', moved, { passive: true });
    addEventListener('pointerdown', clicked, { passive: true });

    let visible = true;
    const view = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      start();
    });
    let fade = 0, swell = 0, flow = 0, frame = 0, running = false, last = 0, dead = false;
    // The pointer as the shader has it: eased, and how much it stirs.
    const stir = { x: 0, y: 0, amount: 0 };
    // When the music was last heard starting, or never. The palms first mount as music is heard, so that's a start too.
    let was = live.current, born = live.current ? performance.now() : -1;
    // When the music was paused and how far the palms were in then, so a pause off screen has finished fading by the time
    // they're seen again. Below 0 while music plays.
    let pausedAt = -1, fadeAtPause = 0;
    // The parts of the music the palms answer, eased: the kick, the middle, the highs.
    const parts = { kick: 0, mid: 0, high: 0 };
    const returned = () => {
      // Palms that went out while the tab was hidden never show on the way back.
      if (!document.hidden && !live.current) fade = 0;
      start();
    };
    document.addEventListener('visibilitychange', returned);
    const bands = new Array<number>(12).fill(0);

    const tick = (now: number) => {
      const playing = live.current;
      if (dead || !visible || document.hidden) {
        // Off screen it shows nothing, so it never comes back showing an old frame.
        el.style.visibility = 'hidden';
        running = false;
        return;
      }
      if (now - last < FRAME) {
        frame = requestAnimationFrame(tick);
        return;
      }
      // A frame's own time can be a touch before the moment the frames were started.
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const ease = (from: number, to: number, seconds: number) => (Math.abs(to - from) < 0.003 ? to : from + (to - from) * (1 - Math.exp(-dt / seconds)));
      if (pausedAt >= 0) {
        fade = fadeAtPause * Math.exp(-(now - pausedAt) / 1000 / LEAVE);
        // Under 1% it's gone: nothing left to draw.
        if (fade < 0.01) fade = 0;
      } else fade = ease(fade, playing ? 1 : 0, REVEAL);
      const heard = analyse(now);
      swell = ease(swell, heard.bass, 0.8);
      flow += dt * (0.7 + 0.9 * heard.bass) * CALM;
      // The music's interludes: the wave sends a gust across the stand, the rings carry on out through it.
      const interlude = heard.interlude;
      const since = (now - interlude.since) / 1000;
      const smooth = (x: number) => x * x * (3 - 2 * x);
      const weight = interludeWeight(now, interlude);
      parts.kick = ease(parts.kick, heard.beat, heard.beat > parts.kick ? 0.06 : 0.4);
      parts.mid = ease(parts.mid, heard.mid, 0.25);
      parts.high = ease(parts.high, heard.high, 0.14);
      // Seconds since the music started; brighter for a few seconds, then quiet, stretched with the slow reveal.
      const age = born < 0 ? 1e9 : (now - born) / 1000;
      const level = 0.55 + 0.45 * Math.exp(-age / (3.5 * (REVEAL / LEAVE)));
      running = playing || fade > 0;
      if (running) frame = requestAnimationFrame(tick);

      if (!themed) {
        dark = isDark(colours.read('var(--color-surface-page)'));
        grays = [1, 2, 3, 4].map(n => colours.read(`var(--music-gray-${n})`));
        base = colours.read('var(--music-accent)');
        themed = true;
      }
      const tint = accent(now, dt, dark, false, base);

      const here = holder.getBoundingClientRect(), box = control.getBoundingClientRect();
      // Measured on screen, so an ancestor's scale (the studio's frames) is taken back out.
      const zoom = width ? here.width / width || 1 : 1;
      const rel = (r: { left: number; top: number; width: number; height: number }) => [(r.left - here.left) / zoom, (r.top - here.top) / zoom, r.width / zoom, r.height / zoom] as const;
      for (let i = 0; i < 12; i++) bands[i] = heard.bands[i] ?? 0;
      const ago = (time: number) => Math.min(9, now / 1000 - time);
      const [bx, by, bw, bh] = rel(box);
      // The pointer, eased, stirring while it moves and settling a second or so after.
      const px = (pointer.x - here.left) / zoom, py = (pointer.y - here.top) / zoom;
      const stirring = now - pointer.at < 1200 && px > 0 && py > 0 && px < width && py < height;
      stir.x = stir.amount < 0.01 ? px : ease(stir.x, px, 0.18);
      stir.y = stir.amount < 0.01 ? py : ease(stir.y, py, 0.18);
      stir.amount = ease(stir.amount, stirring ? 1 : 0, stirring ? 0.3 : 1.2);
      // The headline and the controls, as one box.
      const keep = kept.map(e => e.getBoundingClientRect()).reduce<{ left: number; top: number; right: number; bottom: number } | null>(
        (all, r) => (all ? { left: Math.min(all.left, r.left), top: Math.min(all.top, r.top), right: Math.max(all.right, r.right), bottom: Math.max(all.bottom, r.bottom) } : { left: r.left, top: r.top, right: r.right, bottom: r.bottom }), null);
      const [kx, ky, kw, kh] = keep ? rel({ left: keep.left, top: keep.top, width: keep.right - keep.left, height: keep.bottom - keep.top }) : [0, 0, 0, 0];

      gl.uniform2f(at.size, width, height);
      gl.uniform1f(at.dpr, dpr);
      gl.uniform4f(at.box, bx, by, bw, bh);
      gl.uniform1f(at.pitch, PITCH);
      gl.uniform1f(at.on, smooth(fade));
      gl.uniform1f(at.time, flow);
      gl.uniform1f(at.beat, heard.beat);
      gl.uniform1f(at.swell, swell);
      setBands(gl, uniform, bands);
      gl.uniform3f(at.ages, ago(heard.beats[0] ?? -99), ago(heard.beats[1] ?? -99), ago(heard.beats[2] ?? -99));
      gl.uniform1f(at.rung, interlude.kind === 2 ? weight : 0);
      gl.uniform1f(at.level, level);
      // The first wave's front, out from the button.
      gl.uniform1f(at.front, Math.min(4000, age * 900));
      gl.uniform4f(at.content, kx, ky, kw, kh);
      gl.uniform1f(at.clear, clearance(width, { x: kx, w: kw }));
      gl.uniform3f(at.pointer, stir.x, stir.y, stir.amount);
      // Where the header's background ends while it has one, so the palms fade out before it rather than being cut by it.
      gl.uniform1f(at.top, header && !header.hasAttribute('data-top') && !header.hasAttribute('data-away') ? (header.getBoundingClientRect().bottom - here.top) / zoom : -1e4);
      const line = findDivider()?.getBoundingClientRect();
      gl.uniform1f(at.floor, line ? rel(line)[1] + line.height / zoom : -1);
      const stand = compose(width, height, { x: kx, w: kw }, header?.offsetHeight ?? 64);
      stand.forEach((palm, i) => {
        trees.set([palm.x, palm.h, palm.lean, palm.seed], i * 4);
        treeB.set([palm.weight, palm.far, palm.part, 0], i * 4);
      });
      gl.uniform4fv(at.trees, trees);
      gl.uniform4fv(at.treeB, treeB);
      gl.uniform1f(at.treeN, stand.length);
      gl.uniform3f(at.parts, parts.kick, parts.mid, parts.high);
      // A gust crosses the stand, left to right, with the music's wave.
      gl.uniform2f(at.gust, width * (-0.25 + 1.5 * Math.min(1, Math.max(0, since / 3.9))), interlude.kind === 1 ? weight : 0);
      // The brush's wake, in the canvas, with each mark's age in seconds.
      for (let i = 0; i < 8; i++) {
        const w = trail[i];
        wakeA.set(w ? [(w.x - here.left) / zoom, (w.y - here.top) / zoom, w.vx, w.vy] : [0, 0, 0, 0], i * 4);
        wakeAge[i] = w ? (now - w.at) / 1000 : 99;
      }
      gl.uniform4fv(at.trail, wakeA);
      gl.uniform1fv(at.trailAge, wakeAge);
      const clickAge = (now - click.at) / 1000;
      gl.uniform4f(at.click, (click.x - here.left) / zoom, (click.y - here.top) / zoom, clickAge, clickAge < 4 ? 1 : 0);
      // Still moving after the music stops: a brush's wake or a click's ring.
      const brushing = trail.length > 0 && now - (trail[trail.length - 1]?.at ?? 0) < 2000;
      if (!running && fade > 0 && (clickAge < 4 || brushing)) {
        running = true;
        frame = requestAnimationFrame(tick);
      }
      grays.forEach((gray, i) => gl.uniform3f(at.inks[i] ?? null, ...gray));
      gl.uniform3f(at.accent, ...tint.main);
      gl.uniform3f(at.accent2, ...tint.speck);
      gl.uniform1f(at.speck, tint.share);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const show = fade > 0;
      if (show) {
        // The grid's cells over the canvas, from the button's origin (as the shader has it).
        const ox = bx + (((bw % PITCH) + PITCH) % PITCH) / 2, oy = by + (((bh % PITCH) + PITCH) % PITCH) / 2;
        const lx = Math.floor(-ox / PITCH), ly = Math.floor(-oy / PITCH);
        const w = Math.floor((width - ox) / PITCH) - lx + 1, h = Math.floor((height - oy) / PITCH) - ly + 1;
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, cellBuffer);
        if (w !== gridW || h !== gridH) {
          gl.bindTexture(gl.TEXTURE_2D, cells);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
          gl.bindTexture(gl.TEXTURE_2D, null);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, cells, 0);
          gridW = w;
          gridH = h;
        }
        gl.uniform2f(at.lo, lx, ly);
        gl.uniform2f(at.grid, w, h);
        gl.viewport(0, 0, w, h);
        gl.uniform1f(at.pass, 1);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, el.width, el.height);
        gl.bindTexture(gl.TEXTURE_2D, cells);
        gl.activeTexture(gl.TEXTURE0);
        gl.uniform1f(at.pass, 2);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      el.style.visibility = show ? '' : 'hidden';
    };
    start = () => {
      if (running || dead) return;
      running = true;
      last = performance.now() - FRAME;
      frame = requestAnimationFrame(tick);
    };
    wake.current = () => {
      size();
      const playing = live.current;
      if (playing && !was) born = performance.now();
      if (!playing && was) {
        pausedAt = performance.now();
        fadeAtPause = fade;
      }
      if (playing) pausedAt = -1;
      was = playing;
      start();
    };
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
    resize.observe(heroBox);
    view.observe(el);

    return () => {
      wake.current = () => {};
      cancelAnimationFrame(frame);
      resize.disconnect();
      removeEventListener('resize', size);
      removeEventListener('pointermove', moved);
      removeEventListener('pointerdown', clicked);
      view.disconnect();
      stopTheme();
      document.removeEventListener('visibilitychange', returned);
      colours.dispose();
      el.removeEventListener('webglcontextlost', lost);
      closeCanvas(el, gl);
    };
  }, [reduce, losses]);

  return <span ref={host} className="hero-palms" aria-hidden="true" />;
}
