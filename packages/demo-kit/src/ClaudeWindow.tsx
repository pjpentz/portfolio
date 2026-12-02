import type { CSSProperties, ReactNode } from 'react';
import { cx, target } from '@portfolio/demo-engine/react';

/**
 * The Claude desktop app, drawn simply from Patrick's screenshot of it
 * (November 30, 2026): a sidebar with New and Search, projects and their
 * sessions, and the person at the foot; a thin top bar with the session's
 * title; a centered transcript; and the composer with the model under it.
 * Abstracted on purpose: it carries the shape and the grays, not every
 * control. It can hide the sidebar and open a preview pane beside the chat,
 * as the app does for a page it's running. Props only. Targets: `composer`,
 * `send`.
 */
export type ClaudeProject = { name: string; open?: boolean; sessions?: readonly string[] };

export type ClaudeWindowProps = {
  width: number;
  height: number;
  /** False hides the sidebar; the traffic lights move into the top bar. */
  sidebar?: boolean;
  projects: readonly ClaudeProject[];
  /** The session that's open, highlighted under its project. */
  session?: string;
  /** The top bar's title. */
  title?: string;
  composer: { text: string; placeholder: string; focused: boolean; caret: boolean; working: boolean; sendHovered?: boolean; sendPressed?: boolean };
  model: string;
  person: string;
  /** The transcript, already laid out: messages, steps and answers. */
  children?: ReactNode;
  /** Where the transcript starts, scrolled up by this much once it's long. */
  scroll?: number;
  /** The transcript and composer column's width. */
  column?: number;
  /** A preview pane on the right, with its own title bar. */
  pane?: { title: string; width: number; content: ReactNode };
  className?: string;
  style?: CSSProperties;
};

export function ClaudeWindow({ width, height, sidebar = true, projects, session, title, composer, model, person, children, scroll = 0, column = 640, pane, className, style }: ClaudeWindowProps) {
  const lights = <span className="kc-lights"><i /><i /><i /></span>;
  return (
    <div className={cx('kc-window kit-window', className)} style={{ ...style, width, height }}>
      {sidebar ? <aside className="kc-side">
        <div className="kc-side-top">{lights}</div>
        <div className="kc-nav"><PlusGlyph /><span>New</span></div>
        <div className="kc-nav"><SearchGlyph /><span>Search</span></div>
        <div className="kc-side-label">Projects</div>
        {projects.map(project => (
          <div key={project.name} className="kc-project">
            <div className={cx('kc-row', project.open && 'kc-row-open')}><FolderGlyph /><span>{project.name}</span><Chevron open={project.open} /></div>
            {project.open ? (project.sessions ?? []).map(s => <div key={s} className={cx('kc-row kc-session', s === session && 'kc-current')}><span>{s}</span></div>) : null}
          </div>
        ))}
        <div className="kc-person"><span className="kc-avatar">{person.slice(0, 1)}</span><span>{person}</span></div>
      </aside> : null}
      <main className="kc-main">
        <header className="kc-bar">{sidebar ? null : lights}{title ? <span className="kc-title">{title}</span> : null}</header>
        <div className="kc-transcript-clip">
          <div className="kc-transcript" style={{ width: column, transform: scroll ? `translateY(${(-scroll).toFixed(2)}px)` : undefined }}>{children}</div>
        </div>
        <div className="kc-composer-wrap" style={{ width: column }}>
          <div {...target('composer', 'iBeam')} className={cx('kc-composer', composer.focused && 'kc-focused')}>
            <span className={cx('kc-input', !composer.text && 'kc-placeholder')}>
              {composer.text || composer.placeholder}
              {composer.caret ? <i className="kc-caret" /> : null}
            </span>
            <span className="kc-composer-row">
              <PlusGlyph />
              <span
                {...target('send', 'pointingHand')}
                className={cx('kc-send', !composer.text && !composer.working && 'kc-idle', composer.sendHovered && 'kc-hover', composer.sendPressed && 'kc-pressed')}
              >
                {composer.working ? <i className="kc-stop" /> : <ArrowGlyph />}
              </span>
            </span>
          </div>
          <div className="kc-model">{model}</div>
        </div>
      </main>
      {pane ? (
        <section className="kc-pane" style={{ width: pane.width }}>
          <header className="kc-pane-bar"><span className="kc-pane-dot" />{pane.title}</header>
          <div className="kc-pane-body">{pane.content}</div>
        </section>
      ) : null}
    </div>
  );
}

export function UserMessage({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <div className="kc-user" style={style}>{children}</div>;
}

/** What Claude read or ran: one row each, each with a check once it's done, or one folded line. */
export function ToolSteps({ steps, folded, style }: { steps: readonly { verb: string; what: string; done: boolean; opacity?: number }[]; folded?: string; style?: CSSProperties }) {
  return (
    <div className="kc-steps" style={style}>
      {folded ? (
        <div className="kc-step"><CheckGlyph /><span>{folded}</span></div>
      ) : steps.map(s => (
        <div key={s.what} className="kc-step" style={{ opacity: s.opacity ?? 1 }}>
          {s.done ? <CheckGlyph /> : <i className="kc-pending" />}
          <span>{s.verb}</span>
          <code>{s.what}</code>
        </div>
      ))}
    </div>
  );
}

export type BarChart = { title: string; bars: readonly { label: string; value: number; share: number; emphasis?: boolean }[]; max: number };

/**
 * Claude's answer: a headline, what the records show, an optional chart and
 * what it would do next. Every part can be partly streamed in. No source
 * chips: the off-the-shelf app the workshop used didn't show them.
 */
export function Answer({ headline, label, findings, chart, chartOpacity = 1, next, style }: {
  headline: string;
  label?: string;
  findings: readonly { text: string }[];
  chart?: BarChart;
  chartOpacity?: number;
  next?: string;
  style?: CSSProperties;
}) {
  const PLOT = 64;
  return (
    <div className="kc-answer" style={style}>
      {headline ? <p className="kc-headline">{headline}</p> : null}
      {label && findings.some(f => f.text) ? <div className="kc-label">{label}</div> : null}
      {findings.some(f => f.text) ? (
        <ul className="kc-findings">
          {findings.map((f, i) => (f.text ? <li key={i}>{f.text}</li> : null))}
        </ul>
      ) : null}
      {chart ? (
        <div className="kc-chart" style={{ opacity: chartOpacity }}>
          <div className="kc-chart-head"><span className="kc-chart-title">{chart.title}</span></div>
          <div className="kc-plot" style={{ height: PLOT }}>
            {chart.bars.map(b => (
              <div key={b.label} className="kc-bar-col">
                <i className={cx('kc-column', b.emphasis && 'kc-column-strong')} style={{ height: (b.value / chart.max) * PLOT, transform: `scaleY(${(b.share / (b.value / chart.max) || 0).toFixed(4)})` }} />
                <span className="kc-bar-value" style={{ transform: `translateY(${(-b.share * PLOT).toFixed(2)}px)`, opacity: b.share > 0.02 ? 1 : 0 }}>{b.value}</span>
              </div>
            ))}
          </div>
          <div className="kc-axis">{chart.bars.map(b => <span key={b.label}>{b.label}</span>)}</div>
        </div>
      ) : null}
      {next ? <p className="kc-next">{next}</p> : null}
    </div>
  );
}

const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const Glyph = ({ children }: { children: ReactNode }) => <svg className="kc-ic" viewBox="0 0 24 24" aria-hidden="true" {...line}>{children}</svg>;
const PlusGlyph = () => <Glyph><path d="M12 5v14" /><path d="M5 12h14" /></Glyph>;
const SearchGlyph = () => <Glyph><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></Glyph>;
const FolderGlyph = () => <Glyph><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" /></Glyph>;
const CheckGlyph = () => <Glyph><path d="M20 6 9 17l-5-5" /></Glyph>;
const ArrowGlyph = () => <Glyph><path d="m5 12 7-7 7 7" /><path d="M12 19V5" /></Glyph>;
const Chevron = ({ open }: { open?: boolean }) => <svg className="kc-ic kc-chev" viewBox="0 0 24 24" aria-hidden="true" {...line}><path d={open ? 'm6 9 6 6 6-6' : 'm9 6 6 6-6 6'} /></svg>;
