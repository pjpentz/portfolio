import type { CSSProperties, ReactNode } from 'react';
import { cx, type Variable } from './data.ts';
import { CheckIcon, CopyIcon, StarIcon } from './icons.tsx';

/**
 * How each kind of token is drawn. The page tiles and the inspector preview
 * both use these, so a token looks the same wherever it appears.
 */

/**
 * A color role as what it is: surfaces fill, text is text, borders outline a
 * card, icons are icons, focus is a ring. Drawn in whatever theme it sits in.
 */
export function ColorVisual({ variable }: { variable: Variable }) {
  const value = `var(${variable.css})`;
  const role = variable.name.split('/')[1] ?? '';
  // Inverse text is drawn on the inverse surface, where it's used; on the page it would vanish.
  if (role === 'text') return <span className={cx('ds-sample type-heading-2', variable.name.endsWith('/inverse') && 'is-on-inverse')} style={{ color: value }}>Aa</span>;
  if (role === 'icon') return <span className="ds-sample is-icons" style={{ color: value }}><StarIcon /><CheckIcon /><CopyIcon /></span>;
  if (role === 'border') return <span className="ds-sample is-border" style={{ borderColor: value }} />;
  if (role === 'focus') return <span className="ds-sample"><span className="ds-mark-focus" style={{ outlineColor: value }} /></span>;
  if (variable.name.endsWith('/measure')) return <span className="ds-sample"><span className="ds-mark-measure" style={{ color: value }} /></span>;
  return <span className="ds-sample is-fill" style={{ background: value }} />;
}

/** Radius as a rounded square, stroke as a line, size as the icon box. */
export function ShapeVisual({ variable }: { variable: Variable }) {
  const kind = variable.name.split('/')[0];
  const value = `var(${variable.css})`;
  const style: CSSProperties = kind === 'radius' ? { borderRadius: value } : kind === 'stroke' ? { borderTopWidth: value } : { width: value, height: value };
  return <span className={`ds-shape-${kind}`} style={style}>{kind === 'size' && <StarIcon />}</span>;
}

/** A measurement as a bar of that length. */
export function MeasureVisual({ variable }: { variable: Variable }) {
  return <span className="ds-space-bar" style={{ width: `var(${variable.css})` }} />;
}

export function EffectVisual({ style }: { style: { name: string; css: string } }) {
  if (style.name.startsWith('focus')) return <span className="ds-focus-sample type-label-sm" style={{ boxShadow: `var(${style.css})` }}>Button</span>;
  if (style.name.includes('panel')) return <span className="ds-panel-sample" style={{ boxShadow: `var(${style.css})` }} />;
  return (
    <span className="ds-window-sample" style={{ boxShadow: `var(${style.css})` }}>
      <span className="ds-window-bar"><i /><i /><i /></span>
    </span>
  );
}

/** An easing as its curve: time runs left to right, progress bottom to top, in a square. */
export function EasingVisual({ curve }: { curve: readonly [number, number, number, number] }) {
  const [x1, y1, x2, y2] = curve;
  const at = (n: number) => +(n * 48).toFixed(2);
  return (
    <svg className="ds-easing" width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect className="ds-easing-frame" x="0" y="0" width="48" height="48" />
      <path d={`M0 48C${at(x1)} ${48 - at(y1)} ${at(x2)} ${48 - at(y2)} 48 0`} />
    </svg>
  );
}

/** The visual for any variable, or null when a number says it best (widths, font names). */
export function TokenVisual({ variable }: { variable: Variable }): ReactNode {
  if (/^color\/(surface|text|border|icon|focus|inspect)\//.test(variable.name)) return <ColorVisual variable={variable} />;
  if (variable.type === 'color') return <span className="ds-sample is-fill" style={{ background: `var(${variable.css})` }} />;
  if (/^(radius|stroke|size)\//.test(variable.name)) return <ShapeVisual variable={variable} />;
  if (/^(space|layout)\//.test(variable.name) && !variable.name.startsWith('layout/width/') && variable.type === 'float') return <MeasureVisual variable={variable} />;
  return null;
}
