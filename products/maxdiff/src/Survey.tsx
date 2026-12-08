import type { CSSProperties, ReactNode } from 'react';
import { cx, target } from '@portfolio/demo-engine/react';
import { ClockIcon, StarIcon, XIcon } from './icons.tsx';
import type { Metric } from './sample.ts';

const none = () => false;

/** The survey page as a desktop browser shows it: the header, then the gray body that holds one screen. */
export function SurveyPage({ style, children }: { style?: CSSProperties; children?: ReactNode }) {
  return (
    <div className="md-page" style={style}>
      <div className="md-header">SimplePractice: Analytics Survey</div>
      <div className="md-body">{children}</div>
    </div>
  );
}

export type WelcomeScreenProps = {
  hovered?: (name: string) => boolean;
  style?: CSSProperties;
};

/**
 * The first screen, with the tool's own copy (WelcomeScreen.tsx).
 *
 * Cursor targets: start.
 */
export function WelcomeScreen({ hovered = none, style }: WelcomeScreenProps) {
  return (
    <div className="md-screen" style={style}>
      <div className="md-card md-welcome">
        <div className="md-welcome-title">Help shape the Analytics features in SimplePractice</div>
        <div className="md-welcome-copy">
          <p>Tell us what’s most important to you. Your feedback will directly guide our product development.</p>
          <div className="md-time"><ClockIcon size={16} />Estimated time: 10 minutes</div>
        </div>
        <span className={cx('md-button', 'md-start', hovered('start') && 'is-hover')} {...target('start', 'pointingHand')}>Start survey</span>
      </div>
    </div>
  );
}

export type QuestionScreenProps = {
  /** Which question this is, and how many there are. */
  number: number;
  total: number;
  /** The four metrics, in the order this respondent saw them. */
  items: readonly Metric[];
  /** The rows picked as most and least important, by index. */
  most?: number;
  least?: number;
  /** The bar's fill, 0..1. The tool eases it over 0.3 s when the question changes; defaults to number / total. */
  progress?: number;
  hovered?: (name: string) => boolean;
  style?: CSSProperties;
};

/**
 * One MaxDiff question (QuestionCard.tsx): four metrics, Most on the left and
 * Least on the right of each, then the progress bar and Next. Picking one side
 * of a row turns its other side off. Next stays gray until both are picked.
 *
 * Cursor targets: most-0 … most-3, least-0 … least-3, next.
 */
export function QuestionScreen({ number, total, items, most, least, progress = number / total, hovered = none, style }: QuestionScreenProps) {
  const ready = most !== undefined && least !== undefined;
  return (
    <div className="md-screen" style={style}>
      <div className="md-card md-question">
        <div className="md-legend">Of the items below, which is <b>most and least important</b> to you?</div>
        <div className="md-items">
          {items.map((item, i) => (
            <div key={item.label} className="md-row">
              <Pick side="most" on={most === i} off={least === i} hover={hovered(`most-${i}`)} name={`most-${i}`} />
              <div className="md-item">
                <div className="md-item-label">{item.label}</div>
                <p className="md-item-copy">{item.description}</p>
              </div>
              <Pick side="least" on={least === i} off={most === i} hover={hovered(`least-${i}`)} name={`least-${i}`} />
            </div>
          ))}
        </div>
        <div className="md-footer">
          <div className="md-progress">
            <span className="md-count"> {number} of {total}</span>
            <span className="md-track"><span className="md-fill" style={{ width: `${(progress * 100).toFixed(2)}%` }} /></span>
          </div>
          <span className={cx('md-button', 'md-next', !ready && 'is-off', ready && hovered('next') && 'is-hover')} {...target('next', 'pointingHand')}>Next</span>
        </div>
      </div>
    </div>
  );
}

function Pick({ side, on, off, hover, name }: { side: 'most' | 'least'; on: boolean; off: boolean; hover: boolean; name: string }) {
  return (
    <span className={cx('md-pick', `md-${side}`, on && 'is-on', off && 'is-off', hover && !on && !off && 'is-hover')} {...target(name, 'pointingHand')}>
      {side === 'most' ? <StarIcon size={20} filled={on} /> : <XIcon size={20} />}
      <span>{side === 'most' ? 'Most' : 'Least'}</span>
    </span>
  );
}
