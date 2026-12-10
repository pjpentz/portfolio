import type { CSSProperties, ReactNode } from 'react';
import { cx, target } from '@portfolio/demo-engine/react';
import { ChevronDownIcon, CircleHelpIcon, EllipsisVerticalIcon, EyeIcon, GridIcon, ListIcon, PenLineIcon, PencilIcon, SaveIcon, Settings2Icon, XIcon } from './icons.tsx';

const none = () => false;

/**
 * A report page in edit mode: the builder's dark bar above the page (App.tsx,
 * ModeToggle.tsx), then the page.
 *
 * Cursor targets: cancel.
 */
export function BuilderPage({ hovered = none, style, children }: { hovered?: (name: string) => boolean; style?: CSSProperties; children?: ReactNode }) {
  return (
    <div className="cb-page" style={style}>
      <div className="cb-bar">
        <span className="cb-mode">
          <span className="cb-mode-btn"><EyeIcon size={14} /></span>
          <span className="cb-mode-btn is-on"><PencilIcon size={14} /></span>
        </span>
        <span className="cb-bar-actions">
          <span className={cx('cb-bar-btn', hovered('cancel') && 'is-hover')} {...target('cancel', 'pointingHand')}><XIcon size={14} />Cancel</span>
          <span className="cb-bar-btn is-save"><SaveIcon size={14} />Save</span>
        </span>
      </div>
      <div className="cb-main">{children}</div>
    </div>
  );
}

export type ChartCardProps = {
  title: string;
  /** The aggregate number under the title. Empty keeps its line, as before data. */
  value?: string;
  /** The context line, such as the goal. */
  context?: string;
  /**
   * 0..1: the edit buttons the tool shows while the pointer is over the card.
   * Pass 0 to keep them laid out but unseen, so a scene can aim at them before they fade in.
   */
  toolbar?: number;
  /** Edit mode: a pencil beside the number and the context line, as the tool draws them. */
  editing?: boolean;
  hovered?: (name: string) => boolean;
  children?: ReactNode;
  style?: CSSProperties;
};

/**
 * A chart card (ChartCard.tsx): title, number and context line, the help and
 * menu buttons, then the chart. In edit mode, hovering the card shows Grid,
 * Y-Scale, Legend and Configure Chart along its top.
 *
 * Cursor targets: configure.
 */
export function ChartCard({ title, value, context, toolbar, editing = false, hovered = none, children, style }: ChartCardProps) {
  return (
    <div className="cb-card cb-chart-card" style={style}>
      {toolbar !== undefined && (
        <div className="cb-toolbar" style={{ opacity: toolbar }}>
          <span className="cb-tool"><GridIcon size={16} />Grid</span>
          <span className="cb-tool is-small">Y-Scale: From zero</span>
          <span className="cb-tool"><ListIcon size={16} />Legend</span>
          <span className={cx('cb-tool', hovered('configure') && 'is-hover')} {...target('configure', 'pointingHand')}>
            <Settings2Icon size={16} />
            <span className="cb-tool-label">Configure Chart</span>
          </span>
        </div>
      )}
      <div className="cb-card-head">
        <div className="cb-card-text">
          <div className="cb-card-title">{title}</div>
          <div className="cb-card-line">
            <div className="cb-card-value">{value || '\u00a0'}</div>
            {editing && value && <span className="cb-card-edit"><PenLineIcon size={14} /></span>}
          </div>
          <div className="cb-card-line">
            <div className="cb-card-context">{context || '\u00a0'}</div>
            {editing && context && <span className="cb-card-edit"><PenLineIcon size={14} /></span>}
          </div>
        </div>
        <div className="cb-card-icons">
          <span className="cb-icon-btn"><CircleHelpIcon size={16} /></span>
          <span className="cb-icon-btn"><EllipsisVerticalIcon size={16} /></span>
        </div>
      </div>
      {children}
    </div>
  );
}

export type DataTableProps = {
  columns: readonly string[];
  rows: readonly (readonly string[])[];
  style?: CSSProperties;
};

/** The data under a chart (DataBreakdownTable.tsx): the first column left-aligned and pinned, numbers right-aligned. */
export function DataTable({ columns, rows, style }: DataTableProps) {
  return (
    <div className="cb-card cb-table-card" style={style}>
      <div className="cb-table-head">
        <span className="cb-table-title">Data</span>
        <span className="cb-export">Export<ChevronDownIcon size={12} /></span>
      </div>
      <table className="cb-table">
        <thead>
          <tr>{columns.map(c => <th key={c}>{c}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map(row => (
            <tr key={row[0]}>{row.map((cell, i) => <td key={columns[i]}>{cell}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The report's name at the top of the page. */
export function ReportTitle({ children }: { children: ReactNode }) {
  return <div className="cb-report">{children}</div>;
}

/** The dim layer under a modal, over the whole window. */
export function Overlay({ style }: { style?: CSSProperties }) {
  return <div className="cb-overlay" style={style} />;
}
