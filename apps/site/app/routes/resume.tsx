import { monthLabel, profile, resume, type ResumeRole, type ResumeText } from '@portfolio/content';
import { Action, Button, SectionHeading } from '@portfolio/ui';
import type { Route } from './+types/resume';
import './resume.css';
import { pageMeta } from '../share.ts';

// The resume as a page, where the header's and About's Resume links lead.
// tools/resume-pdf.ts prints it to the PDF its Download PDF button gives. One
// markup, two designs from Patrick's Figma file: the screen follows the Page
// frame (368:4300), print follows the PDF frame (328:1126). resume.css has both.
export function meta({ location }: Route.MetaArgs) {
  return pageMeta({ title: 'Resume · Patrick Pentz', description: `${resume.headline}. ${resume.summary}`, path: location.pathname });
}

// "Present", not the home page's "Now": it's the word resume readers and their software look for.
const dates = (role: ResumeRole) => `${monthLabel(role.start)} – ${role.end ? monthLabel(role.end) : 'Present'}`;

/** An outside link: a new tab on screen, a live link in the PDF. */
function Link({ href, children }: { href: string; children: string }) {
  return <Action className="resume-link" href={href} newTab>{children}</Action>;
}

/** A line with its links. A link still to come shows as plain words. */
function Text({ line }: { line: ResumeText }) {
  if (typeof line === 'string') return line;
  return line.map((part, i) => {
    if (typeof part === 'string') return part;
    return part.href ? <Link key={i} href={part.href}>{part.text}</Link> : part.text;
  });
}

/** A name with its years: one row on paper, the years in their own column on screen. */
function Item({ title, years, children }: { title: string; years: string; children: ResumeText }) {
  return (
    <li className="resume-item">
      <div className="resume-row">
        <h3 className="resume-item-title type-heading-3">{title}</h3>
        <p className="resume-dates type-mono-sm">{years}</p>
      </div>
      <p className="resume-text type-lead"><Text line={children} /></p>
    </li>
  );
}

export default function Resume() {
  return (
    <main id="content" tabIndex={-1} className="resume">
      <header className="resume-header">
        <div className="resume-id">
          <h1 className="resume-name type-heading-1">{profile.name}</h1>
          <p className="resume-headline type-mono-md">{resume.headline}</p>
        </div>
        <ul className="resume-contact type-label-sm" role="list">
          <li><Link href={resume.locationHref}>{resume.location}</Link></li>
          <li><a className="resume-link" href={`mailto:${resume.email}`}>{resume.email}</a></li>
          <li><Link href={profile.linkedin}>{resume.linkedin}</Link></li>
        </ul>
        <div className="resume-corner">
          {/* On paper, the portfolio's address once it has one; on screen, the PDF. */}
          {resume.portfolio && (
            <Action className="resume-portfolio" href={`https://${resume.portfolio}`} newTab>
              <span className="resume-link">Portfolio</span>
              {/* Drawn, not typed: the site's Inter has no ↗, and a fallback font's arrow sits low. */}
              <svg className="resume-arrow" width="7" height="7" viewBox="0 0 7 7" aria-hidden="true">
                <path d="M0.6 6.4 6.2 0.8M1.6 0.6H6.4V5.4" fill="none" stroke="currentColor" strokeWidth="1.1" />
              </svg>
            </Action>
          )}
          <Button className="resume-download" href={profile.resume} download={profile.resumeFile} icon="download" label="Download PDF" appearance="outline" size="regular" />
        </div>
        <p className="resume-summary type-body-lg">{resume.summary}</p>
      </header>

      <div className="resume-body">
        <section className="resume-section resume-main" aria-labelledby="resume-experience">
          <SectionHeading id="resume-experience" title="Experience" className="resume-heading" />
          <div className="resume-companies">
            {resume.companies.map(({ company, about, roles }) => (
              <div key={company} className="resume-company">
                {/* The space keeps name and descriptor apart in the PDF's text. */}
                <div className="resume-company-name">
                  <h3 className="resume-company-title type-heading-3">{company}</h3>{' '}
                  <p className="resume-about type-label-sm">{about}</p>
                </div>
                <ul className="resume-roles" role="list">
                  {roles.map(role => (
                    <li key={role.role} className="resume-role">
                      <div className="resume-row">
                        <h4 className="resume-role-title type-heading-4">{role.role}</h4>
                        <p className="resume-dates type-mono-sm">{dates(role)}</p>
                      </div>
                      <ul className="resume-bullets type-lead">
                        {role.highlights.map((line, i) => <li key={i}><Text line={line} /></li>)}
                      </ul>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <div className="resume-side">
          <section className="resume-section" aria-labelledby="resume-projects">
            <SectionHeading id="resume-projects" title="Projects" className="resume-heading" />
            <ul className="resume-items" role="list">
              {resume.projects.map(project => <Item key={project.name} title={project.name} years={project.years}>{project.text}</Item>)}
            </ul>
          </section>

          <section className="resume-section" aria-labelledby="resume-skills">
            <SectionHeading id="resume-skills" title="Skills" className="resume-heading" />
            <div className="resume-skill-rows">
              {resume.skills.map(({ label, items }) => (
                <div key={label} className="resume-skill">
                  <h3 className="resume-item-title type-heading-3">{label}</h3>
                  <ul className="resume-skills type-lead" role="list">
                    {items.map(item => <li key={item}>{item}</li>)}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <section className="resume-section" aria-labelledby="resume-earlier">
            <SectionHeading id="resume-earlier" title="Earlier" className="resume-heading" />
            <ul className="resume-items" role="list">
              <Item title={resume.earlier.title} years={resume.earlier.years}>{resume.earlier.text}</Item>
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}
