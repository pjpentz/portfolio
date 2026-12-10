import type { CSSProperties, ReactNode } from 'react';
import { cx, target } from '@portfolio/demo-engine/react';
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, ChevronUpIcon, PencilIcon, SparklesIcon, XIcon } from './icons.tsx';
import { csvExample, csvHeaders, goal, previewColumns, previewRows } from './sample.ts';

const none = () => false;
const STEPS = ['Data type', 'Data entry', 'Column config', 'Time ranges', 'Column availability'] as const;

export type WizardStep = 'entry' | 'columns' | 'review';
const NUMBER: Record<WizardStep, number> = { entry: 2, columns: 3, review: 5 };

export type DataWizardProps = {
  step: WizardStep;
  /** Data entry: what the CSV box holds, whether it has focus, and whether its caret shows. */
  csv?: string;
  focused?: boolean;
  caret?: boolean;
  /** Column config: how far the column list is scrolled, in pixels. */
  scroll?: number;
  hovered?: (name: string) => boolean;
  style?: CSSProperties;
};

/**
 * Configure data (DataConfigWizard.tsx): five steps from a pasted row to a
 * view's data. Drawn here are Data entry, Column config and the review on the
 * last step, whose button reads Generate views.
 *
 * Cursor targets: csv, continue, generate.
 */
export function DataWizard({ step, csv = '', focused = false, caret = false, scroll = 0, hovered = none, style }: DataWizardProps) {
  const current = NUMBER[step];
  const last = step === 'review';
  return (
    <div className="cb-wizard" style={style}>
      <div className="cb-wiz-head">
        <div className="cb-wiz-title">
          <span className="cb-wiz-spark"><SparklesIcon size={20} /></span>
          <div>
            <div className="cb-wiz-name">Configure data</div>
            <div className="cb-wiz-count">Step {current} of 5</div>
          </div>
        </div>
        <span className="cb-wiz-close"><XIcon size={20} /></span>
      </div>
      <div className="cb-wiz-band">
        <div className="cb-steps">
          {STEPS.map((label, i) => {
            const n = i + 1;
            const state = n < current ? 'is-done' : n === current ? 'is-now' : '';
            return (
              <span key={label} className={cx('cb-step', state)}>
                <span className="cb-step-dot">{n}</span>
                <span className="cb-step-label">{label}</span>
                {n < STEPS.length && <span className="cb-step-arrow"><ChevronRightIcon size={16} /></span>}
              </span>
            );
          })}
        </div>
      </div>
      <div className="cb-wiz-body">
        {step === 'entry' && <EntryStep csv={csv} focused={focused} caret={caret} />}
        {step === 'columns' && <ColumnsStep scroll={scroll} />}
        {step === 'review' && <ReviewStep />}
      </div>
      <div className="cb-wiz-foot">
        <span className="cb-wiz-back"><ChevronLeftIcon size={16} />Back</span>
        {last ? (
          <span className={cx('cb-wiz-next', 'is-generate', hovered('generate') && 'is-hover')} {...target('generate', 'pointingHand')}>
            <SparklesIcon size={16} />Generate views
          </span>
        ) : (
          <span className={cx('cb-wiz-next', hovered('continue') && 'is-hover')} {...target('continue', 'pointingHand')}>
            Continue<ChevronRightIcon size={16} />
          </span>
        )}
      </div>
    </div>
  );
}

/** Step 2: paste one header row and one data row. */
function EntryStep({ csv, focused, caret }: { csv: string; focused: boolean; caret: boolean }) {
  const lines = csv ? csv.split('\n') : [];
  return (
    <div className="cb-entry">
      <div>
        <div className="cb-step-title">Paste your data</div>
        <p className="cb-step-copy">Paste 1 header row + 1 data row (represents 2 years from today backward)</p>
      </div>
      <div className="cb-entry-field">
        <div className="cb-label">CSV data <span>(comma-separated values)</span></div>
        <div className={cx('cb-textarea', focused && 'is-focus')} {...target('csv', 'iBeam')}>
          {lines.length ? (
            lines.map((line, i) => (
              <div key={i} className="cb-textarea-line">
                {line}
                {caret && i === lines.length - 1 && <span className="cb-caret" />}
              </div>
            ))
          ) : (
            <div className="cb-textarea-placeholder">
              {caret && <span className="cb-caret is-start" />}
              {csvExample}
            </div>
          )}
        </div>
      </div>
      <div className="cb-example">
        <div className="cb-example-title">Example format:</div>
        <pre className="cb-example-csv">{csvExample}</pre>
        <p className="cb-example-note">Note: First column (date) will be auto-generated, so don't include it in your data.</p>
      </div>
    </div>
  );
}

function Radio({ on, children, small }: { on?: boolean; children: ReactNode; small?: boolean }) {
  return (
    <span className={cx('cb-radio-row', small && 'is-small')}>
      <span className={cx('cb-radio', on && 'is-on')} />
      <span>{children}</span>
    </span>
  );
}

function Select({ children }: { children: ReactNode }) {
  return (
    <span className="cb-select">
      <span>{children}</span>
      <ChevronDownIcon size={16} />
    </span>
  );
}

const TYPES = ['Raw data (distribute)', 'Constant', 'Linear (0 to target)', 'Calculated', 'Aggregate', 'Cumulative (running total)'] as const;
type ColumnType = (typeof TYPES)[number];

function ColumnCard({ name, type, rounding, children, nested }: { name: string; type: ColumnType; rounding?: 0 | 1 | 2; children?: ReactNode; nested?: ReactNode }) {
  return (
    <div className="cb-column">
      <div className="cb-column-head">
        <span className="cb-column-move"><ChevronUpIcon size={14} /><ChevronDownIcon size={14} /></span>
        <span className="cb-column-name">{name}</span>
        <span className="cb-column-rename"><PencilIcon size={16} /></span>
      </div>
      <div className="cb-column-types">
        {TYPES.map(t => (
          <div key={t}>
            <Radio on={t === type}>{t}</Radio>
            {t === type && children}
          </div>
        ))}
        {nested}
      </div>
      {rounding !== undefined && (
        <div className="cb-column-rounding">
          {['No rounding', 'Round to nearest tenth', 'Round to whole numbers'].map((label, i) => (
            <Radio key={label} on={i === rounding} small>{label}</Radio>
          ))}
        </div>
      )}
    </div>
  );
}

/** Step 3: how each column is worked out, beside a preview of the "All" range. */
function ColumnsStep({ scroll }: { scroll: number }) {
  return (
    <div className="cb-columns">
      <div className="cb-columns-list">
        <div className="cb-columns-scroll" style={{ transform: `translateY(${-scroll}px)` }}>
          <div>
            <div className="cb-step-title">Configure columns</div>
            <p className="cb-step-copy">Set how each column should be calculated</p>
          </div>
          <ColumnCard name={csvHeaders[0]} type="Raw data (distribute)" rounding={2}>
            <div className="cb-nested is-raw">
              <div className="cb-field-label">Available for dates:</div>
              <Select>Past dates only (before today + partial today)</Select>
              <p className="cb-hint">Values will appear for past dates and the portion of today that has already passed</p>
            </div>
          </ColumnCard>
          <ColumnCard name={csvHeaders[1]} type="Raw data (distribute)" rounding={0}>
            <div className="cb-nested is-raw">
              <div className="cb-field-label">Available for dates:</div>
              <Select>Past dates only (before today + partial today)</Select>
              <p className="cb-hint">Values will appear for past dates and the portion of today that has already passed</p>
            </div>
          </ColumnCard>
          <ColumnCard
            name={csvHeaders[2]}
            type="Calculated"
            rounding={0}
            nested={
              <div className="cb-nested is-calc">
                <div className="cb-field-label">Operation:</div>
                <Select>Divide (÷)</Select>
                <div className="cb-field-label is-gap">Numerator:</div>
                <Select>{csvHeaders[0]}</Select>
                <div className="cb-field-label is-gap">Denominator:</div>
                <Select>{csvHeaders[1]}</Select>
                <div className="cb-field-label is-gap">Multiplier (optional):</div>
                <span className="cb-input is-placeholder">e.g., 100 for percentage</span>
              </div>
            }
          />
          <ColumnCard name={csvHeaders[3]} type="Constant">
            <div className="cb-nested is-constant">
              <div className="cb-field-label">Value:</div>
              <span className="cb-input">{goal}</span>
              <p className="cb-hint">This value will remain constant across all dates</p>
              <div className="cb-field-label is-gap">Format:</div>
              <Select>Number</Select>
            </div>
          </ColumnCard>
        </div>
      </div>
      <div className="cb-preview">
        <div className="cb-step-title">Preview: "All" range</div>
        <p className="cb-step-copy is-spaced">This is how your data will look with the current configuration</p>
        <div className="cb-preview-box">
          <table className="cb-preview-table">
            <thead>
              <tr>{previewColumns.map(c => <th key={c}>{c}</th>)}</tr>
            </thead>
            <tbody>
              {previewRows.map(row => (
                <tr key={row[0]}>{row.map((cell, i) => <td key={previewColumns[i]}>{cell}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const REVIEW: readonly (readonly [string, string, string?])[] = [
  [csvHeaders[0], 'raw'],
  [csvHeaders[1], 'raw'],
  [csvHeaders[2], 'calculated', '(divide)'],
  [csvHeaders[3], 'constant'],
];

/** Step 5: the review before Generate views. */
function ReviewStep() {
  return (
    <div className="cb-review">
      <div>
        <div className="cb-step-title">Review configuration</div>
        <p className="cb-step-copy">Verify everything looks correct before generating views</p>
      </div>
      <div className="cb-review-cards">
        <div className="cb-review-card">
          <div className="cb-review-label">Data type</div>
          <p className="cb-review-text">Time-Series</p>
        </div>
        <div className="cb-review-card">
          <div className="cb-review-label">Source data</div>
          <p className="cb-review-text">4 columns × 1 rows</p>
        </div>
        <div className="cb-review-card">
          <div className="cb-review-label">Column configuration</div>
          {REVIEW.map(([name, type, note]) => (
            <div key={name} className="cb-review-row">
              <span className="cb-review-name">{name}:</span>
              <span className="cb-review-type">{type}</span>
              {note && <span className="cb-review-note">{note}</span>}
            </div>
          ))}
        </div>
        <div className="cb-review-card">
          <div className="cb-review-label">Enabled time ranges</div>
          {[['This quarter', 'month'], ['Last quarter', 'month'], ['This year', 'month'], ['Last year', 'month'], ['All', 'year']].map(([range, unit]) => (
            <div key={range} className="cb-review-row">
              <span className="cb-review-name">{range}</span>
              <span className="cb-review-unit">({unit})</span>
            </div>
          ))}
        </div>
      </div>
      <div className="cb-ready">✓ Ready to generate! Click "Generate views" to create your data configuration.</div>
    </div>
  );
}
