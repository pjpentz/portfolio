import '../behaviors/visually-hidden.css';
import { QuoteCard } from '../QuoteCard/QuoteCard.tsx';
import './outcomes.css';

type Result = { value: string; label: string };

export type OutcomesProps = {
  /** The headline result against its goal, such as "4×" "the adoption goal", and how many goals long its bar runs. */
  adoption: Result & { multiple: number };
  reach: Result;
  /** `spoken` replaces the shortened label for screen readers. */
  satisfaction: Result & { spoken: string };
  quote: { text: string; source: string };
};

/**
 * A project's results as a highlight: a small bento of cards in the page's own
 * type. The headline result leads, large, with its goal and itself as two bars on
 * one scale; the other two results sit under it, and a clinician's words fill the
 * column beside them. Built for MBC; the page passes the confirmed claims in from
 * content/. The cards rise with the page like every highlight; the bars
 * themselves hold still at their lengths (Patrick, December 2, 2026).
 */
export function Outcomes({ adoption, reach, satisfaction, quote }: OutcomesProps) {
  return (
    <figure className="outcomes">
      <div className="outcomes-card is-adoption">
        <p className="outcomes-result">
          <span className="outcomes-value type-display">{adoption.value}</span>
          <span className="outcomes-label type-body-lg">{adoption.label}</span>
        </p>
        {/* Two bars on one scale: the goal, and adoption four times as long. The number above says it. */}
        <div className="outcomes-chart" aria-hidden="true">
          <span className="outcomes-chart-label type-label-sm">Goal</span>
          <span className="outcomes-bar is-goal" style={{ width: `${100 / adoption.multiple}%` }}><i /></span>
          <span className="outcomes-chart-label type-label-sm">Adoption</span>
          <span className="outcomes-bar is-adoption"><i /></span>
        </div>
      </div>
      <p className="outcomes-card outcomes-result is-reach">
        <span className="outcomes-value type-heading-1">{reach.value}</span>
        <span className="outcomes-label type-body-lg">{reach.label}</span>
      </p>
      {/* The label shortens the survey's wording; screen readers hear the whole claim. */}
      <p className="outcomes-card outcomes-result is-satisfaction">
        <span className="outcomes-value type-heading-1">{satisfaction.value}</span>
        <span className="outcomes-label type-body-lg" aria-hidden="true">{satisfaction.label}</span>
        <span className="visually-hidden">{` ${satisfaction.spoken}`}</span>
      </p>
      <QuoteCard text={quote.text} source={quote.source} className="outcomes-quote" />
    </figure>
  );
}
