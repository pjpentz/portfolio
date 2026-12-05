import { lazy, useEffect, useId, useRef, useState, type CSSProperties, type FocusEvent } from 'react';
import { Action } from '../behaviors/Action.tsx';
import { OptionalEffect } from '../behaviors/OptionalEffect.tsx';
import { setRoomInView } from '../behaviors/useChrome.ts';
import { ArchiveBox, Camera, SlotMachineArt } from './RoomObjects.tsx';
import './after-hours-room.css';

// The light follows a mouse or pen, on Motion. Its code loads once the room comes within a screen.
const RoomLight = lazy(() => import('./RoomLight.tsx').then(module => ({ default: module.RoomLight })));

export type AfterHoursRoomId = 'archive' | 'side-projects' | 'photos';

export type AfterHoursRoomProps = {
  /** The open rooms, in shelf order. */
  rooms: { id: AfterHoursRoomId; name: string; href: string; meta: string }[];
  /** On a room's own page: that room, shown selected. */
  current?: AfterHoursRoomId;
};

/**
 * After hours, below the footer: the page lifts away to show a dark room
 * underneath (site.css), where line-drawn objects on a shelf lead to the Archive,
 * the Slop machine and Photos. Every page that has it shows the same room; on a
 * room's own page, that room is selected. The room keeps its own dark look in
 * both themes: it sets the dark theme on itself, so every token inside resolves
 * dark. Each time the pointer leaves an object, its next hover plays the next of
 * its three scenes.
 */
export function AfterHoursRoom({ rooms, current }: AfterHoursRoomProps) {
  const headingId = useId();
  const edge = useRef<HTMLSpanElement>(null);
  const room = useRef<HTMLElement>(null);
  // The light, only where a mouse or pen can move it. Where the room sticks under the
  // page it's inside the window from the start, so watch the edge above it instead.
  const [lightReady, setLightReady] = useState(false);
  useEffect(() => {
    const el = edge.current;
    if (!el || lightReady) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(any-pointer: fine)').matches) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setLightReady(true);
        observer.disconnect();
      }
    }, { rootMargin: '100% 0px' });
    observer.observe(el);
    return () => observer.disconnect();
  }, [lightReady]);
  // Each object plays the next of its hover scenes after every hover.
  const [turns, setTurns] = useState<Record<AfterHoursRoomId, number>>({ archive: 0, 'side-projects': 0, photos: 0 });

  // The display rail takes the room's dark look while the room is on screen. Where
  // the room sticks under the page it's always inside the window, just covered, so
  // read the edge above it instead: the room shows once that edge has risen above the
  // bottom of the window. Read on every scroll frame, so a jump with End or Home
  // lands right too.
  useEffect(() => {
    const el = edge.current;
    if (!el) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      setRoomInView(el.getBoundingClientRect().top < innerHeight);
    };
    const queue = () => { frame ||= requestAnimationFrame(read); };
    read();
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('scroll', queue);
      removeEventListener('resize', queue);
      setRoomInView(false);
    };
  }, []);

  // Keyboard focus can land on the room while the page still covers it. The link
  // is inside the window, so the browser sees nothing to scroll to; lift the page
  // away until the whole room shows.
  const uncover = (event: FocusEvent<HTMLElement>) => {
    const el = edge.current, section = room.current;
    if (!el || !section || !(event.target instanceof Element) || !event.target.matches(':focus-visible')) return;
    if (getComputedStyle(section).position !== 'sticky') return;
    const covered = el.getBoundingClientRect().top - (innerHeight - section.offsetHeight);
    if (covered <= 1) return;
    const instant = matchMedia('(prefers-reduced-motion: reduce)').matches;
    scrollBy({ top: covered, behavior: instant ? 'auto' : 'smooth' });
  };

  const art = (id: AfterHoursRoomId) => (id === 'archive' ? <ArchiveBox turn={turns.archive} /> : id === 'side-projects' ? <SlotMachineArt turn={turns['side-projects']} /> : <Camera turn={turns.photos} />);
  const nextTurn = (id: AfterHoursRoomId) => setTurns(t => ({ ...t, [id]: t[id] + 1 }));

  return (
    <>
      <span ref={edge} className="after-hours-edge" aria-hidden="true" />
      <section ref={room} className="after-hours" data-theme="dark" aria-labelledby={headingId} onFocus={uncover}>
        {lightReady && <OptionalEffect><RoomLight room={room} /></OptionalEffect>}
        <div className="after-hours-inner">
          <h2 id={headingId} className="after-hours-title type-mono-sm">After hours</h2>
          <ul className="after-hours-rooms" role="list" style={{ '--rooms': rooms.length } as CSSProperties}>
            {rooms.map(room => {
              const here = room.id === current;
              return (
                <li key={room.id}>
                  <Action
                    href={room.href}
                    className="after-hours-room"
                    data-room={room.id}
                    aria-current={here ? 'page' : undefined}
                    onPointerLeave={() => nextTurn(room.id)}
                    onBlur={() => nextTurn(room.id)}
                  >
                    <span className="after-hours-shelf">{art(room.id)}</span>
                    <span className="after-hours-name type-label-md">{room.name}</span>
                    <span className="after-hours-meta type-label-sm">{here ? 'You are here' : room.meta}</span>
                  </Action>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </>
  );
}

