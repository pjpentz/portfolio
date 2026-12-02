import { useEffect, useRef, useState, type RefObject } from 'react';
import type { Corner } from '@portfolio/demo-engine/react';
import '../behaviors/touch-target.css';
import './player-controls.css';

export type PlayerControlsProps = {
  playing: boolean;
  /**
   * The visitor paused it, or reduced motion waits for Play: the pill stays,
   * showing Play. A demo held only because it scrolled away stays hidden.
   * Default: whenever it isn't playing.
   */
  paused?: boolean;
  /** Whole seconds left in the loop, shown while playing. */
  remaining: number;
  onToggle: () => void;
  /** What's playing, for the button's name: "Pause Made browser capture easier". */
  label: string;
  /** The corner it sits in, from the scene. Default bottom-right. */
  corner?: Corner;
};

/** How long a tap on a phone shows the pill. */
const TOUCH_REVEAL_MS = 3000;

/**
 * The pill over a playing demo, and the button that plays and pauses it
 * (Patrick, October 13, 2026). Hidden at rest, since a moving card already
 * says it's a video. Hovering the demo shows the pause icon and the time left
 * together, so the way to stop it is in sight at once (Patrick, November 30,
 * 2026). Keyboard focus shows it too. The visitor's pause keeps Play and
 * "Paused" visible so resuming stays discoverable. On a phone, a tap on the
 * demo shows the pill for a few seconds. Put it inside an element with
 * data-player-host, which supplies the hover and the tap; the host's
 * data-state="hover" draws that state at rest, for the design system.
 */
export function PlayerControls({ playing, paused = !playing, remaining, onToggle, label, corner = 'bottom-right' }: PlayerControlsProps) {
  const button = useRef<HTMLButtonElement>(null);
  const revealed = useTouchReveal(button);
  return (
    <div className="player-controls" data-corner={corner} data-paused={paused || undefined} data-revealed={revealed || undefined}>
      <button ref={button} type="button" className="player-controls-toggle touch-target" onClick={onToggle} aria-label={`${playing ? 'Pause' : 'Play'} ${label}`}>
        <span className="player-controls-icon" aria-hidden="true">
          <svg width="12" height="12" viewBox="0 0 12 12" focusable="false">
            {playing ? (
              <>
                <path d="M3.75 1.5H2.75C2.33579 1.5 2 1.83579 2 2.25V9.75C2 10.1642 2.33579 10.5 2.75 10.5H3.75C4.16421 10.5 4.5 10.1642 4.5 9.75V2.25C4.5 1.83579 4.16421 1.5 3.75 1.5Z" fill="currentColor" />
                <path d="M9.25 1.5H8.25C7.83579 1.5 7.5 1.83579 7.5 2.25V9.75C7.5 10.1642 7.83579 10.5 8.25 10.5H9.25C9.66421 10.5 10 10.1642 10 9.75V2.25C10 1.83579 9.66421 1.5 9.25 1.5Z" fill="currentColor" />
              </>
            ) : (
              <path d="M3 1.8V10.2C3 10.7 3.5 11 4 10.8L10.6 6.6C11 6.3 11 5.7 10.6 5.4L4 1.2C3.5 0.9 3 1.2 3 1.8Z" fill="currentColor" />
            )}
          </svg>
        </span>
        <span className="player-controls-time type-label-sm" aria-hidden="true">{playing ? `${remaining}s` : 'Paused'}</span>
      </button>
    </div>
  );
}

/**
 * Touch has no hover, so a tap on the demo shows the pill for a few seconds,
 * and each tap on it starts the count again. A drag that scrolls the page
 * doesn't count: it fires no click.
 */
function useTouchReveal(button: RefObject<HTMLButtonElement | null>) {
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    const host = button.current?.closest<HTMLElement>('[data-player-host]');
    if (!host) return;
    let touch = false;
    let timer = 0;
    const down = (event: PointerEvent) => {
      touch = event.pointerType === 'touch';
    };
    const click = () => {
      if (!touch) return;
      setRevealed(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setRevealed(false), TOUCH_REVEAL_MS);
    };
    host.addEventListener('pointerdown', down);
    host.addEventListener('click', click);
    return () => {
      host.removeEventListener('pointerdown', down);
      host.removeEventListener('click', click);
      window.clearTimeout(timer);
    };
  }, [button]);
  return revealed;
}
