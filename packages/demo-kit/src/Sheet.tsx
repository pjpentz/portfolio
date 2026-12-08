import type { CSSProperties } from 'react';

export type SheetColumn = {
  /** Width in px. Text past it is cut off, as a spreadsheet cuts a cell. */
  width: number;
};

export type SheetProps = {
  columns: readonly SheetColumn[];
  /** The cells, row by row; the first row is usually the CSV's header. */
  rows: readonly (readonly (string | number)[])[];
  /** How many of the last rows fade out inside the sheet, so it reads as running on past them. */
  fade?: number;
  /** Placement: left, top. The size follows the columns and rows. */
  style?: CSSProperties;
};

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/**
 * A spreadsheet with no app around it: column letters, row numbers and plain
 * cells, the way an imported CSV looks. It only draws; nothing in it is a
 * cursor target.
 */
export function Sheet({ columns, rows, fade = 0, style }: SheetProps) {
  const template = `var(--kit-sheet-gutter) ${columns.map(c => `${c.width}px`).join(' ')}`;
  return (
    <div className="kit-sheet" style={{ ...style, gridTemplateColumns: template }}>
      <span className="kit-sheet-corner" />
      {columns.map((_, i) => <span key={i} className="kit-sheet-letter">{LETTERS[i]}</span>)}
      {rows.map((row, r) => [
        <span key={`n${r}`} className="kit-sheet-number">{r + 1}</span>,
        ...columns.map((_, c) => <span key={`${r}-${c}`} className="kit-sheet-cell">{row[c] ?? ''}</span>),
      ])}
      {fade > 0 && <div className="kit-sheet-fade" style={{ '--kit-sheet-fade': fade } as CSSProperties} />}
    </div>
  );
}
