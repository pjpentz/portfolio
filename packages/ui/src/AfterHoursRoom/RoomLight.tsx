import { useEffect, type RefObject } from 'react';
import { animate, domAnimation, LazyMotion, m, useMotionValue, useSpring, useTransform } from 'motion/react';
import { motionTokens, seconds, spring } from '@portfolio/tokens';
import { useReducedMotion } from '../behaviors/useMediaQuery.ts';

/** The light's size and the window of lines around it, in px: a pool 240 across its radius, the lines 200 (after-hours-room.css). */
const SPOT = 240, REVEAL = 200;
/** The lamp's lines repeat every 6 px; the window's lines line up with the room's. */
const LINE = 6;

const ease = (name: keyof typeof motionTokens.easing) => [...motionTokens.easing[name].value] as [number, number, number, number];

/**
 * After hours answering the pointer (Patrick, November 25, 2026): under a mouse or
 * pen, a soft light follows it a little behind, and a little more of the lamp's lines
 * show around it; both fade a while after the pointer leaves. The room's own lines and
 * lamp stay still. Both layers move by transform and fade by opacity, on Motion, so
 * nothing runs once they settle. Touch has no pointer to follow, and with reduced
 * motion there's no light at all.
 */
export function RoomLight({ room }: { room: RefObject<HTMLElement | null> }) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0), y = useMotionValue(0), near = useMotionValue(0);
  const followX = useSpring(x, spring('roomFollow')), followY = useSpring(y, spring('roomFollow'));
  const spotX = useTransform(followX, v => v - SPOT), spotY = useTransform(followY, v => v - SPOT);
  const windowX = useTransform(followX, v => v - REVEAL), windowY = useTransform(followY, v => v - REVEAL);
  // The window's lines move back by how far the window sits off the room's 6 px rhythm.
  const linesY = useTransform(windowY, v => -(((v % LINE) + LINE) % LINE));
  const light = useTransform(near, v => v * 0.5);

  useEffect(() => {
    const el = room.current;
    if (!el || reduce) return;
    let fading: ReturnType<typeof animate> | null = null, inside = false;
    const moved = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const box = el.getBoundingClientRect();
      const px = e.clientX - box.left, py = e.clientY - box.top;
      x.set(px);
      y.set(py);
      // Arriving, the light starts where the pointer is rather than gliding in from where it last was.
      if (near.get() < 0.01) {
        followX.jump(px);
        followY.jump(py);
      }
      if (!inside) {
        inside = true;
        fading?.stop();
        fading = animate(near, 1, { duration: seconds('roomLightIn'), ease: ease('enter') });
      }
    };
    const left = () => {
      inside = false;
      fading?.stop();
      fading = animate(near, 0, { duration: seconds('roomLightOut'), ease: ease('enter') });
    };
    el.addEventListener('pointermove', moved);
    el.addEventListener('pointerleave', left);
    return () => {
      fading?.stop();
      near.set(0);
      el.removeEventListener('pointermove', moved);
      el.removeEventListener('pointerleave', left);
    };
  }, [room, reduce, x, y, near, followX, followY]);

  if (reduce) return null;
  return (
    <LazyMotion features={domAnimation}>
      <span className="after-hours-light" aria-hidden="true">
        <m.span className="after-hours-spot" style={{ x: spotX, y: spotY, opacity: light }} />
        <m.span className="after-hours-reveal" style={{ x: windowX, y: windowY, opacity: light }}>
          <m.span className="after-hours-reveal-lines" style={{ y: linesY }} />
        </m.span>
      </span>
    </LazyMotion>
  );
}
