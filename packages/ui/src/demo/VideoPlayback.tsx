import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useInView, useTabVisible, type Corner } from '@portfolio/demo-engine/react';
import { useReducedMotion } from '../behaviors/useMediaQuery.ts';
import { PlayerControls } from '../PlayerControls/PlayerControls.tsx';
import { useOptionalDisplaySettings } from '../settings/DisplaySettings.tsx';
import { usePlaybackCoordinator } from './PlaybackCoordinator.tsx';
import './demo-playback.css';

export type VideoPlaybackProps = {
  src: string;
  /** The first frame, shown before it plays and with reduced motion. */
  poster: string;
  /** Names the clip in its Play and Pause buttons. */
  label: string;
  /** What the recording shows, for screen readers: the clip's one image label. */
  description: string;
  /** The same clip recorded in dark mode, played while the page is dark. */
  dark?: { src: string; poster: string };
  corner?: Corner;
};

/**
 * A short, silent, looping recording that plays like the coded demos: while
 * it's mostly on screen and the tab is showing, within the coordinator's limit,
 * with PlayerControls to pause it. A visitor's pause survives scrolling away
 * and back. Reduced motion shows the poster until the visitor presses Play.
 *
 * A clip with a dark recording plays the one that matches the page's theme and
 * switches when the visitor switches. The prerendered page can't know the
 * theme, so until the page's code runs it shows the system theme's poster in a
 * <picture>, as DemoStill does, and the video waits for its file.
 */
export function VideoPlayback({ src, poster, label, description, dark, corner }: VideoPlaybackProps) {
  const id = useId();
  const theme = useOptionalDisplaySettings()?.resolvedTheme;
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const clip = dark && theme === 'dark' ? dark : { src, poster };
  // A themed clip has no file until the theme is known, so it never loads the wrong one.
  const known = !dark || hydrated;
  const host = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [inView, setInView] = useInView(host);
  const tabVisible = useTabVisible();
  const reduced = useReducedMotion();
  const { want, prioritize, allowed } = usePlaybackCoordinator();
  const [paused, setPaused] = useState(false);
  const [started, setStarted] = useState(false);
  const [remaining, setRemaining] = useState(0);
  // The browser refused to play it (autoplay blocked, as in an iPhone's Low
  // Power Mode) or the file failed to load. It shows the poster and Play, and
  // gives up its place so another clip can play, until the visitor presses Play.
  const [blocked, setBlocked] = useState(false);

  const wants = inView && !paused && !blocked && (!reduced || started);
  const playing = wants && tabVisible && allowed(id);
  useEffect(() => {
    want(id, wants);
  }, [want, id, wants]);
  useEffect(() => () => want(id, false), [want, id]);

  const start = useCallback((element: HTMLVideoElement) => {
    element.play().catch((error: unknown) => {
      // A pause before play() settles rejects with AbortError: that's ours, not a refusal.
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setBlocked(true);
    });
  }, []);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    if (playing) start(element);
    else element.pause();
  }, [playing, start, clip.src]);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    const failed = () => setBlocked(true);
    element.addEventListener('error', failed);
    return () => element.removeEventListener('error', failed);
  }, []);
  useEffect(() => setBlocked(false), [clip.src]);

  // The pill's countdown: whole seconds to the end of the loop. It's set as soon as
  // the clip's length is known, so a hover before it plays never reads 0s.
  useEffect(() => {
    const element = video.current;
    if (!element) return;
    const tick = () => setRemaining(Math.max(1, Math.ceil((element.duration || 0) - element.currentTime)));
    element.addEventListener('timeupdate', tick);
    element.addEventListener('loadedmetadata', tick);
    // Its length may be known already, read before this effect ran.
    if (element.readyState >= HTMLMediaElement.HAVE_METADATA) tick();
    return () => {
      element.removeEventListener('timeupdate', tick);
      element.removeEventListener('loadedmetadata', tick);
    };
  }, []);

  const toggle = useCallback(() => {
    if (playing) {
      setPaused(true);
      return;
    }
    // An explicit Play starts at once, even half on screen; scrolling away still pauses it.
    setPaused(false);
    setStarted(true);
    setInView(true);
    prioritize(id);
    const element = video.current;
    if (blocked && element) {
      // Try again inside the click, which a browser that blocks autoplay accepts.
      // A file that failed to load gets one fresh request first.
      setBlocked(false);
      if (element.error) element.load();
      start(element);
    }
  }, [playing, blocked, prioritize, id, setInView, start]);

  return (
    <div ref={host} className="demo-playback video-playback" data-player-host>
      <div className="video-playback-stage" role="img" aria-label={description}>
        <video ref={video} src={known ? clip.src : undefined} poster={known ? clip.poster : undefined} muted loop playsInline preload="metadata" aria-hidden="true" />
        {!known && dark && (
          <picture className="video-playback-poster video-playback-system-poster">
            <source media="(prefers-color-scheme: dark)" srcSet={dark.poster} />
            <img src={poster} alt="" decoding="async" />
          </picture>
        )}
        {blocked && <img className="video-playback-poster" src={clip.poster} alt="" />}
      </div>
      <PlayerControls playing={playing} paused={paused || blocked || (reduced && !started)} remaining={remaining} onToggle={toggle} label={label} corner={corner} />
    </div>
  );
}
