import { motionTokens } from '@portfolio/tokens';
import { useEffect, type RefObject } from 'react';

const ease = (name: keyof typeof motionTokens.easing) => `cubic-bezier(${motionTokens.easing[name].value.join(', ')})`;
const OPEN = { duration: motionTokens.duration.slow.value, easing: ease('enter') };
const CLOSE = { duration: motionTokens.duration.base.value, easing: ease('standard') };
/** The added part fades out this long before the control settles back. */
const FADE = { duration: motionTokens.duration.fast.value, easing: ease('standard') };

/** The x offset and x scale a computed transform holds, for a part caught mid-animation. */
function current(transform: string): { x: number; scale: number } {
  if (!transform || transform === 'none') return { x: 0, scale: 1 };
  const m = new DOMMatrixReadOnly(transform);
  return { x: m.e, scale: m.a };
}

/**
 * Stretch: a control that grows to show more on hover and keyboard focus, such
 * as the LinkedIn button taking an arrow after its label. The new size is laid
 * out at once (`data-open`), then every part is played from where it was drawn,
 * with transforms only: the surface (the control's ::before) stretches from its
 * old width, the content slides, the added part (`data-stretch-trail`) fades in,
 * and the neighbors in its row step aside. Where the row is aligned decides the
 * direction, so a right-aligned button grows to the left. Closing, the added
 * part fades first, then the rest settles back. Touch keeps the control as it
 * is, and reduced motion shows the new size at once. `pinned` holds it open
 * whatever the pointer does, such as a paused player keeping its Play icon.
 */
export function useStretch(ref: RefObject<HTMLElement | null>, enabled: boolean, pinned = false) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!enabled) {
      el.removeAttribute('data-open');
      return;
    }
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const trail = el.querySelector<HTMLElement>('[data-stretch-trail]');
    // A change of `pinned` runs this again: pick up the pointer and focus as they are.
    let hovered = matchMedia('(hover: hover)').matches && el.matches(':hover');
    let focused = el.matches(':focus-visible');
    let running: Animation[] = [];
    let fading: Animation | null = null;
    let closing = 0;

    const flip = (open: boolean) => {
      const row = [...(el.parentElement?.children ?? [el])].filter((n): n is HTMLElement => n instanceof HTMLElement);
      const parts = row.filter(n => n !== el).concat([...el.querySelectorAll<HTMLElement>('[data-stretch-part]')]);
      // First: where each part is drawn now, mid-animation included.
      const box = el.getBoundingClientRect();
      const surface = current(getComputedStyle(el, '::before').transform);
      const firstSurface = { left: box.left + surface.x, width: box.width * surface.scale };
      const first = new Map(parts.map(n => [n, n.getBoundingClientRect().left]));
      running.forEach(animation => animation.cancel());
      running = [];

      el.toggleAttribute('data-open', open);
      if (reduce.matches) return;

      // Last, then play each part from first to last.
      const timing = { ...(open ? OPEN : CLOSE), fill: 'backwards' as const };
      const last = el.getBoundingClientRect();
      if (last.width > 0) {
        running.push(el.animate(
          { transform: [`translateX(${firstSurface.left - last.left}px) scaleX(${firstSurface.width / last.width})`, 'none'] },
          { ...timing, pseudoElement: '::before' },
        ));
      }
      for (const part of parts) {
        const dx = (first.get(part) ?? 0) - part.getBoundingClientRect().left;
        if (Math.abs(dx) > 0.5) running.push(part.animate({ transform: [`translateX(${dx}px)`, 'none'] }, timing));
      }
      if (open && trail) running.push(trail.animate({ opacity: [0, 1], transform: ['translateX(-4px)', 'none'] }, timing));
    };

    const set = (open: boolean) => {
      window.clearTimeout(closing);
      fading?.cancel();
      fading = null;
      if (el.hasAttribute('data-open') === open) return;
      if (open || reduce.matches || !trail) { flip(open); return; }
      fading = trail.animate({ opacity: [1, 0] }, { ...FADE, fill: 'forwards' });
      closing = window.setTimeout(() => { fading?.cancel(); fading = null; flip(false); }, FADE.duration);
    };
    const update = () => set(pinned || hovered || focused);
    // Settle into that state without playing it: nothing moved under the pointer.
    el.toggleAttribute('data-open', pinned || hovered || focused);

    const enter = (e: PointerEvent) => { if (e.pointerType === 'mouse' || e.pointerType === 'pen') { hovered = true; update(); } };
    const leave = () => { hovered = false; update(); };
    const focus = () => { focused = el.matches(':focus-visible'); update(); };
    const blur = () => { focused = false; update(); };
    el.addEventListener('pointerenter', enter);
    el.addEventListener('pointerleave', leave);
    el.addEventListener('focus', focus);
    el.addEventListener('blur', blur);
    return () => {
      el.removeEventListener('pointerenter', enter);
      el.removeEventListener('pointerleave', leave);
      el.removeEventListener('focus', focus);
      el.removeEventListener('blur', blur);
      window.clearTimeout(closing);
      fading?.cancel();
      running.forEach(animation => animation.cancel());
    };
  }, [ref, enabled, pinned]);
}
