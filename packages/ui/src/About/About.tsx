import { useId, useRef, useState, type PointerEvent } from 'react';
import { FileIcon } from '../Icon/drawn.tsx';
import { Link } from '../Link/Link.tsx';
import { SectionHeading } from '../SectionHeading/SectionHeading.tsx';
import './about.css';

export type AboutProps = {
  /** Three short lines, as in Figma's Bio line 1, 2 and 3. */
  bio: string[];
  /** darkSrc is Patrick's night edit from Figma, with its highlights brought down. */
  portrait: { src: string; darkSrc?: string; alt: string };
  /** Photos of the people who matter to Patrick. Each hover on the portrait shows the next one. */
  moments?: readonly string[];
  linkedinHref: string;
  resumeHref: string;
};

/**
 * The home bio: portrait, three lines and the Resume and LinkedIn links. Beside the
 * bio, each link sits on the baseline of a bio line; phones put them in a row
 * under the profile.
 *
 * The portrait hides an Easter egg: hovering it pulls the next of `moments` into
 * focus, and leaving lets the portrait come back. Each hover shows a different
 * one, in order. Mouse and pen only; the moments are decoration, so screen readers
 * and touch keep the portrait.
 */
export function About({ bio, portrait, moments = [], linkedinHref, resumeHref }: AboutProps) {
  const headingId = useId();
  const [moment, setMoment] = useState<{ index: number; on: boolean }>({ index: 0, on: false });
  const next = useRef(0);
  const fine = (e: PointerEvent) => e.pointerType === 'mouse' || e.pointerType === 'pen';
  // The next photo starts loading as the pointer comes near, so it's ready by the hover.
  const preload = () => {
    const src = moments[next.current];
    if (src) new Image().src = src;
  };
  const show = (e: PointerEvent) => {
    if (!fine(e) || moments.length === 0) return;
    setMoment({ index: next.current, on: true });
    next.current = (next.current + 1) % moments.length;
  };
  const hide = () => setMoment(m => ({ ...m, on: false }));

  return (
    <section className="about" aria-labelledby={headingId} onPointerEnter={moments.length ? preload : undefined}>
      <SectionHeading id={headingId} title="About" />
      <div className="about-content">
        <div className="about-profile">
          <div className="about-portrait" data-moment={moment.on || undefined} onPointerEnter={show} onPointerLeave={hide}>
            <img className="about-portrait-image" data-theme-only={portrait.darkSrc ? 'light' : undefined} src={portrait.src} alt={portrait.alt} width={112} height={112} loading="lazy" fetchPriority="low" decoding="async" />
            {portrait.darkSrc && (
              <img className="about-portrait-image" data-theme-only="dark" src={portrait.darkSrc} alt={portrait.alt} width={112} height={112} loading="lazy" fetchPriority="low" decoding="async" />
            )}
            {moments.length > 0 && (
              <img className="about-portrait-moment" src={moments[moment.index]} alt="" aria-hidden="true" width={112} height={112} loading="lazy" fetchPriority="low" decoding="async" />
            )}
          </div>
          <div className="about-bio type-body-lg">
            {bio.map(line => <p key={line}>{line}</p>)}
          </div>
        </div>
        <div className="about-links">
          <Link href={resumeHref} art={<FileIcon />} label="Resume" />
          <Link href={linkedinHref} icon="linkedin" label="LinkedIn" newTab />
        </div>
      </div>
    </section>
  );
}
