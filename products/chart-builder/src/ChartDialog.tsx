import type { CSSProperties, ReactNode } from 'react';
import { cx, target } from '@portfolio/demo-engine/react';
import { ChartAreaIcon, ChartColumnIcon, ChartColumnIncreasingIcon, ChartLineIcon, ChartPieIcon } from './icons.tsx';
import { csvHeaders } from './sample.ts';

const none = () => false;

export type ChartType = 'line' | 'bar' | 'segmentedBar' | 'area' | 'pie';

const TYPES: readonly { type: ChartType; label: string; icon: ReactNode }[] = [
  { type: 'line', label: 'Line Chart', icon: <ChartLineIcon size={16} /> },
  { type: 'bar', label: 'Bar Chart', icon: <ChartColumnIcon size={16} /> },
  { type: 'segmentedBar', label: 'Segmented Bar', icon: <ChartColumnIncreasingIcon size={16} /> },
  { type: 'area', label: 'Area Chart', icon: <ChartAreaIcon size={16} /> },
  { type: 'pie', label: 'Pie Chart', icon: <ChartPieIcon size={16} /> },
];

export type ChartDialogProps = {
  /** The chart type picked so far. */
  selected: ChartType;
  hovered?: (name: string) => boolean;
  style?: CSSProperties;
};

/**
 * Configure Chart (ChartAxisConfig.tsx): the chart type, then the column for
 * the x-axis, with more settings further down the scrolling body.
 *
 * Cursor targets: type-line, type-bar, type-segmentedBar, type-area, type-pie, apply.
 */
export function ChartDialog({ selected, hovered = none, style }: ChartDialogProps) {
  return (
    <div className="cb-dialog" style={style}>
      <div className="cb-dialog-head">
        <div className="cb-dialog-title">Configure Chart</div>
        <p className="cb-dialog-copy">Select chart type and data columns</p>
      </div>
      <div className="cb-dialog-body">
        <div>
          <div className="cb-dialog-label">Chart Type</div>
          <div className="cb-types">
            {TYPES.map(({ type, label, icon }) => {
              const name = `type-${type}`;
              return (
                <span key={type} className={cx('cb-type', type === selected && 'is-on', type !== selected && hovered(name) && 'is-hover')} {...target(name, 'pointingHand')}>
                  {icon}
                  <span>{label}</span>
                </span>
              );
            })}
          </div>
        </div>
        <div>
          <div className="cb-dialog-label">X-Axis (Categories)</div>
          <div className="cb-axis-options">
            {['Month', ...csvHeaders].map((column, i) => (
              <span key={column} className="cb-axis-option">
                <span className={cx('cb-radio', i === 0 && 'is-on')} />
                <span>{column}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="cb-dialog-foot">
        <span className="cb-dialog-cancel">Cancel</span>
        <span className={cx('cb-dialog-apply', hovered('apply') && 'is-hover')} {...target('apply', 'pointingHand')}>Apply</span>
      </div>
    </div>
  );
}
