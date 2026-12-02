import { currentValue, type TextStyle, type View } from './data.ts';

/** "36 / 36 · Inter Regular" for the current typeface. */
export function typeSummary(style: TextStyle, view: View) {
  const size = Number(currentValue(style.bound.fontSize ?? '', view) ?? style.size);
  const lineHeight = currentValue(style.bound.lineHeight ?? '', view) ?? style.lineHeight;
  const family = currentValue(style.bound.fontFamily ?? '', view) ?? style.family;
  const weight = currentValue(style.bound.fontStyle ?? '', view) ?? style.style;
  return `${size} / ${String(lineHeight)} · ${String(family)} ${String(weight)}`;
}

/** Realistic copy for each text style, so the specimen reads like the site. */
export function sampleText(style: string) {
  const samples: Record<string, string> = {
    display: 'Designing calm tools for complex work',
    'heading/1': 'Made browser capture easier',
    'heading/2': 'Select work',
    'body/xl': 'Why full-page capture kept failing',
    'body/lg': 'Senior product designer',
    lead: 'A browser extension that captures exactly the part of a page you need, at the size you need it.',
    'body/prose': 'Most capture tools grab the whole page and leave the cropping to you. We started from the opposite end: pick the section first, then decide how much of it to keep.',
    'label/md': 'Next project',
    'label/sm': 'View project',
    'mono/md': '2024 – Present',
    'mono/sm': 'Oct 2026',
    logo: 'pj.pentz',
  };
  return samples[style] ?? 'The quick brown fox jumps over the lazy dog';
}
