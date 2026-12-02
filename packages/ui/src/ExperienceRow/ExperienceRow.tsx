import { useId, useState } from 'react';
import { ExperienceIndicator } from '../_ExperienceIndicator/ExperienceIndicator.tsx';
import './experience-row.css';

export type ExperienceRowProps = {
  company: string;
  role: string;
  dates: string;
  /** One bullet each. */
  details: string[];
  defaultExpanded?: boolean;
  /** The heading level that wraps the trigger; h3 under a section's h2. */
  level?: 3 | 4;
};

/**
 * One job as a disclosure. The heading's button owns aria-expanded, the focus
 * ring and Enter/Space; the details sit outside it. Rows open independently.
 * The last row drops its divider, so rows must be siblings in one list.
 */
export function ExperienceRow({ company, role, dates, details, defaultExpanded = false, level = 3 }: ExperienceRowProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const id = useId();
  const Heading = level === 3 ? 'h3' : 'h4';
  return (
    <div className="experience-row" data-expanded={expanded || undefined}>
      <Heading className="experience-row-heading">
        <button type="button" className="experience-row-trigger" aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(!expanded)}>
          {/* Spaces between the parts keep the button's name readable: "SimplePractice Senior Product Designer 2020–Now". */}
          <span className="experience-row-company type-lead">{company}</span>{' '}
          <span className="experience-row-role type-body-lg">{role}</span>{' '}
          <span className="experience-row-separator type-mono-md" aria-hidden="true">•</span>{' '}
          <span className="experience-row-dates type-mono-sm">{dates}</span>
          <ExperienceIndicator expanded={expanded} />
        </button>
      </Heading>
      <div id={id} className="experience-row-details" hidden={!expanded}>
        {/* role="list" keeps the list a list for VoiceOver, which drops it without markers. */}
        <ul className="experience-row-list" role="list">
          {details.map(text => <li key={text} className="type-lead">{text}</li>)}
        </ul>
      </div>
    </div>
  );
}
