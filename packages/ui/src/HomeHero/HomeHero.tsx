import { lazy, useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode, type RefObject } from 'react';
import { motionTokens } from '@portfolio/tokens';
import { OptionalEffect } from '../behaviors/OptionalEffect.tsx';
import { useMediaQuery, useReducedMotion } from '../behaviors/useMediaQuery.ts';
import { DisplayControls } from '../DisplayControls/DisplayControls.tsx';
import { music } from '../music/music.ts';
import { useMusic, useNowPlaying } from '../music/useMusic.ts';
import { useOptionalDisplaySettings } from '../settings/DisplaySettings.tsx';
import { createPluck, type Pluck } from './pluck.ts';
import '../behaviors/visually-hidden.css';
import './home-hero.css';

// The palms' WebGL code loads on the first Music press, on screens wide enough for palms.
const loadPalms = () => import('./HeroPalms.tsx');
const HeroPalms = lazy(() => loadPalms().then(module => ({ default: module.HeroPalms })));

export type HomeHeroProps = {
  /** The primary statement. Line breaks (\n) set each phrase on its own line. */
  title: string;
  /** The muted statement after it. */
  subtitle: string;
  /** The muted statement while music plays. Lines that differ from `subtitle` roll into place. */
  musicSubtitle?: string;
  /** What sits under the headline: the display controls, unless the studio tries others. */
  controls?: ReactNode;
  /** Changing it sweeps the light again while music plays, for the studio. */
  sweepAgain?: number;
};

/**
 * The home headline, two statements in one h1, then the display controls.
 *
 * The type is something to play with. Every line is a string: the pointer presses
 * the letters aside and the line rings back (pluck.ts). With music off the string is
 * tight, so the letters hold together. Music starting changes the last words, a
 * light sweeps across the type once, and each line the pointer meets sounds a note of
 * the chord that's playing. Mouse and pen only; touch and reduced motion get still
 * type. Screen readers hear one sentence, since each letter box is hidden from them
 * beside the words it spells.
 */
export function HomeHero({ title, subtitle, musicSubtitle = subtitle, controls = <DisplayControls />, sweepAgain = 0 }: HomeHeroProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const typeface = useOptionalDisplaySettings()?.typeface ?? 'functional';
  // The headline changes when the music is heard, not on the click: a recorded track
  // can take a moment to load. Synthesized music is heard at once.
  const { on: musicOn } = useMusic();
  const now = useNowPlaying();
  const on = musicOn && !(now?.loading ?? false);
  // The palms behind the hero, once music has been heard, and kept from then on, since tearing a WebGL canvas
  // down flashes. Phones have none (palms-layout.ts), so they never open one.
  const [heard, setHeard] = useState(on);
  useEffect(() => { if (on) setHeard(true); }, [on]);
  const palmsFit = useMediaQuery('(min-width: 600px)');
  // Start their download on the press, while a recorded track is still loading.
  useEffect(() => { if (musicOn && palmsFit) loadPalms().catch(() => {}); }, [musicOn, palmsFit]);
  const ringing = useRef(on);
  ringing.current = on;
  const pluck = useRef<Pluck | null>(null);
  const titleLines = title.split('\n');
  const restLines = subtitle.split('\n');
  const playLines = musicSubtitle.split('\n');

  useKerning(wrap, `${typeface} ${on}`);

  useEffect(() => {
    const el = wrap.current;
    if (!el || reduce) return;
    const driver = createPluck(el, () => ringing.current, (line, strength, x) => music.pluck(line, strength, x));
    pluck.current = driver;
    return () => { driver.destroy(); pluck.current = null; };
  }, [reduce]);

  // Music changes the string's tuning, so a settled line moves again to match.
  useEffect(() => { pluck.current?.wake(); }, [on]);

  useSweep(wrap, on, reduce, sweepAgain);

  const fine = (e: PointerEvent) => e.pointerType === 'mouse' || e.pointerType === 'pen';
  const move = (e: PointerEvent<HTMLElement>) => {
    const box = wrap.current?.getBoundingClientRect();
    if (box && fine(e)) pluck.current?.move(e.clientX - box.left, e.clientY - box.top);
  };

  const words = (mirror: boolean) => (
    <>
      <span className="home-hero-title">
        {titleLines.map((line, i) => <Line key={i} text={line} first={i === 0} mirror={mirror} />)}
      </span>{' '}
      <span className="home-hero-subtitle">
        {restLines.map((line, i) => {
          const playing = playLines[i] ?? line;
          return line === playing
            ? <Line key={i} text={line} first={i === 0} mirror={mirror} />
            : <SwapLine key={i} words={[line, playing]} index={on ? 1 : 0} first={i === 0} mirror={mirror} onSettle={() => pluck.current?.remeasure()} />;
        })}
      </span>
    </>
  );

  return (
    <div className="home-hero">
      {heard && palmsFit && <OptionalEffect><HeroPalms on={on} /></OptionalEffect>}
      <div ref={wrap} className="home-hero-type" onPointerMove={move} onPointerLeave={() => pluck.current?.leave()}>
        <h1 className="home-hero-headline type-display">{words(false)}</h1>
        {/* The light: a copy of the type in the music's colour, shown only inside the band that sweeps across. */}
        <div className="home-hero-light" aria-hidden="true" data-pluck-mirror="">
          <div className="home-hero-light-type home-hero-headline type-display">{words(true)}</div>
        </div>
      </div>
      {controls}
    </div>
  );
}

/**
 * One line of the headline: a letter box per character, hidden from screen readers
 * beside the words, which stay readable. The space before each break keeps the
 * headline a sentence for search and copy; layout drops it.
 */
function Line({ text, first, mirror }: { text: string; first: boolean; mirror: boolean }) {
  return (
    <>
      {!first && <>{' '}<br /></>}
      {!mirror && <span className="visually-hidden">{text}</span>}
      <span className="home-hero-line" data-pluck-line="" aria-hidden="true">
        {[...text].map((ch, i) => <span key={i} className="home-hero-letter" data-pluck="">{ch}</span>)}
      </span>
    </>
  );
}

/**
 * A line whose words change with the music. Both versions share one place; the old
 * letters leave upward one after another, and the new ones rise in a beat later.
 * Screen readers get the current words whole. `onSettle` hears when the new letters
 * have landed.
 */
function SwapLine({ words, index, first, mirror, onSettle }: { words: readonly string[]; index: number; first: boolean; mirror: boolean; onSettle: () => void }) {
  const ref = useRef<HTMLSpanElement>(null);
  const previous = useRef(index);
  const settle = useRef(onSettle);
  settle.current = onSettle;
  const reduce = useReducedMotion();

  useLayoutEffect(() => {
    const prior = previous.current;
    previous.current = index;
    const groups = ref.current?.querySelectorAll('.home-hero-swap-words');
    if (prior === index || !groups || reduce) return;
    const letters = (n: number) => [...(groups[n]?.querySelectorAll<HTMLElement>('.home-hero-swap-letter') ?? [])];
    const { settle: arrive, base: leave, fast, letterLeave, letterArrive } = motionTokens.duration;
    const ease = (name: keyof typeof motionTokens.easing) => `cubic-bezier(${motionTokens.easing[name].value.join(', ')})`;
    const leaving = letters(prior).map((el, i) => el.animate(
      [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-110%)', opacity: 0 }],
      { duration: leave.value, delay: i * letterLeave.value, easing: ease('exit'), fill: 'backwards' },
    ));
    const arriving = letters(index).map((el, i) => el.animate(
      [{ transform: 'translateY(110%)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }],
      { duration: arrive.value, delay: fast.value + i * letterArrive.value, easing: ease('enter'), fill: 'backwards' },
    ));
    const line = ref.current;
    line?.setAttribute('data-rolling', '');
    let landing = true;
    Promise.all(arriving.map(a => a.finished)).then(() => {
      if (!landing) return;
      line?.removeAttribute('data-rolling');
      settle.current();
    }, () => {});
    // A newer change or leaving the page: the letters stop where they are, and the
    // stylesheet shows the current words.
    return () => {
      landing = false;
      line?.removeAttribute('data-rolling');
      [...leaving, ...arriving].forEach(a => a.cancel());
    };
  }, [index, reduce]);

  return (
    <>
      {!first && <>{' '}<br /></>}
      {!mirror && <span className="visually-hidden">{words[index]}</span>}
      <span ref={ref} className="home-hero-swap" aria-hidden="true">
        {words.map((word, w) => (
          <span key={w} className="home-hero-swap-words" data-on={w === index} {...(w === index ? { 'data-pluck-line': '' } : {})}>
            {[...word].map((ch, i) => (
              <span key={i} className="home-hero-swap-letter">
                <span className="home-hero-letter" data-pluck="">{ch}</span>
              </span>
            ))}
          </span>
        ))}
      </span>
    </>
  );
}

/**
 * Separate letter boxes lose the font's pair kerning. Measure each pair with and
 * without its neighbour and give the first letter the difference as a margin.
 * Runs again when the typeface or the words change, and whenever fonts finish
 * loading, as a typeface's web font does the first time it's chosen.
 */
function useKerning(root: RefObject<HTMLElement | null>, key: string) {
  useEffect(() => {
    const ctx = document.createElement('canvas').getContext('2d');
    const run = () => {
      root.current?.querySelectorAll<HTMLElement>('.home-hero-line, .home-hero-swap-words').forEach(group => {
        const letters = [...group.querySelectorAll<HTMLElement>('.home-hero-letter')];
        const first = letters[0];
        if (!first || !ctx) return;
        const cs = getComputedStyle(first);
        ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const w = (t: string) => ctx.measureText(t).width;
        letters.forEach((el, i) => {
          const a = el.textContent ?? '', b = letters[i + 1]?.textContent ?? '';
          el.style.marginRight = a.trim() && b.trim() ? `${(w(a + b) - w(a) - w(b)).toFixed(2)}px` : '';
        });
      });
    };
    let live = true;
    const raf = requestAnimationFrame(run);
    document.fonts?.ready.then(() => { if (live) run(); }).catch(() => {});
    document.fonts?.addEventListener('loadingdone', run);
    return () => {
      live = false;
      cancelAnimationFrame(raf);
      document.fonts?.removeEventListener('loadingdone', run);
    };
  }, [root, key]);
}

/**
 * The light that sweeps across the headline once when music starts, so the type
 * reads as something to play with. Only where it can be seen: not with reduced
 * motion, and not when music started from somewhere the headline isn't in view.
 * The band (.home-hero-light) moves by transform; the copy of the type inside it
 * moves the opposite way, so it stays on the letters. A new `again` sweeps it once
 * more while music plays.
 *
 * The band is shown only while it travels. It holds its last place past the type
 * when it arrives, and it's hidden before it's let go, at the end or when music
 * stops partway, so it never shows for a frame back at its resting place over the
 * first letters (Patrick, October 23, 2026: a flash at the left edge after the sweep).
 */
function useSweep(wrap: RefObject<HTMLElement | null>, on: boolean, reduce: boolean, again: number) {
  const seen = useRef(false);
  const was = useRef(on);
  const swept = useRef(again);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => { seen.current = entry?.isIntersecting ?? false; });
    observer.observe(el);
    return () => observer.disconnect();
  }, [wrap]);
  useEffect(() => {
    const started = on && (!was.current || again !== swept.current);
    was.current = on;
    swept.current = again;
    const el = wrap.current;
    const band = el?.querySelector<HTMLElement>('.home-hero-light');
    const type = band?.firstElementChild as HTMLElement | null | undefined;
    if (!started || reduce || !seen.current || !el || !band || !type) return;
    // The band's centre travels from just before the first letter to just past the
    // longest line, so the letters light one after another.
    const half = band.offsetWidth / 2;
    const from = -half, to = el.getBoundingClientRect().width + half;
    const timing: KeyframeAnimationOptions = {
      duration: motionTokens.duration.sweep.value,
      easing: `cubic-bezier(${motionTokens.easing.coast.value.join(', ')})`,
      fill: 'forwards',
    };
    band.style.visibility = 'visible';
    const light = band.animate([{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }], timing);
    const copy = type.animate([{ transform: `translateX(${-from}px)` }, { transform: `translateX(${-to}px)` }], timing);
    let ended = false;
    const end = () => {
      if (ended) return;
      ended = true;
      band.style.visibility = '';
      light.cancel();
      copy.cancel();
    };
    light.finished.then(end, () => {});
    return end;
  }, [on, reduce, wrap, again]);
}
