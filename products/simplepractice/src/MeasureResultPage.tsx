import type { ReactNode } from 'react';
import { cx, target } from '@portfolio/demo-engine/react';
import { Icon, type IconName } from './icons.tsx';
import { ScoreGauge } from './ScoreCard.tsx';
import type { Change, MeasureResult, SavedNote } from './types.ts';

const never = () => false;

/** The space a saved note takes at the top of the page: its card and the gap under it. */
const SAVED_NOTE_SPACE = 100 + 24;

export type MeasureResultPageProps = {
  result: MeasureResult;
  /** How far the page has scrolled under the client header, in pixels. */
  scroll?: number;
  /** How far the score gauge has swept to the score, 0..1, as it animates on load. */
  gauge?: number;
  /** A saved note at the top of the page; `reveal` 0..1 opens its space and fades it in. Once saved, the Note button goes. */
  saved?: { note: SavedNote; reveal: number };
  hovered?: (target: string) => boolean;
  pressed?: (target: string) => boolean;
};

/**
 * A completed measure's results page: the score gauge, its interpretation, every
 * answer with its change since last and since baseline, notes and sources. The
 * page scrolls under the client header, which the scene draws on top.
 *
 * The Note button opens the Add note flyout (NoteDrawer). A saved note sits at
 * the top, above the score, and moves everything else down to make room.
 *
 * Cursor targets: addNote, noteMenu, scoringGuide, print, download, delete,
 * row:<item number>.
 */
export function MeasureResultPage({ result, scroll = 0, gauge = 1, saved, hovered = never, pressed = never }: MeasureResultPageProps) {
  const reveal = saved?.reveal ?? 0;
  return (
    <div className="sp-record">
      <div className="sp-record-page" style={{ transform: `translateY(${-scroll}px)` }}>
        <div className="sp-record-title">
          <div>
            <div className="sp-record-name">{result.name}</div>
            <div className="sp-record-completed">Completed {result.completed}</div>
          </div>
          <span className="sp-record-actions">
            {!saved && (
              <span className={cx('sp-button', 'has-icon', hovered('addNote') && 'is-hover', pressed('addNote') && 'is-pressed')} {...target('addNote', 'pointingHand')}>
                <Icon name="plus" size={16} />Note
              </span>
            )}
            {(['print', 'download', 'delete'] as const).map(name => (
              <span key={name} className={cx('sp-icon-button', hovered(name) && 'is-hover')} {...target(name, 'pointingHand')}>
                <Icon name={name === 'delete' ? 'trash' : name} size={24} />
              </span>
            ))}
          </span>
        </div>

        {saved && reveal > 0 && (
          <div className="sp-saved-note" style={reveal < 1 ? { opacity: Math.max(0, (reveal - 0.35) / 0.65) } : undefined}>
            <div className="sp-saved-note-head">
              <b>Note</b>
              <span className={cx('sp-saved-note-action', hovered('noteMenu') && 'is-hover')} {...target('noteMenu', 'pointingHand')}><Icon name="more" size={20} /></span>
            </div>
            <p>{saved.note.text}</p>
            <div className="sp-saved-note-meta">{saved.note.author} · {saved.note.saved}</div>
          </div>
        )}

        <div className="sp-record-body" style={reveal > 0 ? { transform: `translateY(${SAVED_NOTE_SPACE * reveal}px)` } : undefined}>
          <div className="sp-score-card">
            <div className="sp-score-title">Score</div>
            <ScoreGauge
              value={result.score * gauge}
              share={(result.score * gauge) / result.max}
              tone={result.tone}
              max={result.max}
              label={result.severity}
              // The severity settles in as the sweep arrives.
              labelOpacity={gauge < 1 ? (gauge - 0.75) / 0.25 : 1}
            />
          </div>
          <div className="sp-interpretation">
            <div className="sp-interpretation-title">Scoring interpretation<Icon name="circleQuestion" size={12} /></div>
            {result.interpretation.map(line => <p key={line}>{rich(line)}</p>)}
            <span className={cx('sp-guide-link', hovered('scoringGuide') && 'is-hover', pressed('scoringGuide') && 'is-pressed')} {...target('scoringGuide', 'pointingHand')}>View scoring guide</span>
          </div>

          <div className="sp-answers">
            <div className="sp-answers-head">
              <span>Question</span><span>Response</span><span>Score</span><span>Since last</span><span>Since baseline</span>
            </div>
            <div className="sp-answers-prompt">{rich(result.prompt)}</div>
            {result.items.map(item => (
              <div key={item.number} className={cx('sp-answer', hovered(`row:${item.number}`) && 'is-hover')} {...target(`row:${item.number}`)}>
                <span className="sp-answer-number">{item.number}.</span>
                <span className="sp-answer-question">{item.question}</span>
                <span className="sp-answer-response">{item.response}</span>
                <span className="sp-answer-score">{item.score === null ? '-' : `${item.score} / ${item.max}`}</span>
                <ChangeCell value={item.sinceLast} />
                <ChangeCell value={item.sinceBaseline} />
              </div>
            ))}
          </div>

          <div className="sp-sources">
            <div className="sp-sources-title">Sources</div>
            {result.sources.map((source, i) => <p key={source}>{i + 1}. {source}</p>)}
            <i />
            <p className="sp-disclaimer">{result.disclaimer}</p>
          </div>
        </div>
      </div>
      {/* The client header stays put while the page scrolls under it. */}
      <div className="sp-record-band" />
    </div>
  );
}

/** Bold runs marked with **double asterisks**. */
function rich(text: string): ReactNode[] {
  return text.split('**').map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part));
}

/** Fewer symptoms (negative) read green with a down arrow; more read red with an up arrow. */
function ChangeCell({ value }: { value: Change }) {
  if (value === null || value === 0) return <span className="sp-answer-change">-</span>;
  const better = value < 0;
  return (
    <span className={cx('sp-answer-change', better ? 'is-better' : 'is-worse')}>
      <Icon name={better ? 'changeDown' : 'changeUp'} size={12} />{Math.abs(value)}
    </span>
  );
}

export type ScoringGuideProps = {
  guide: MeasureResult['guide'];
  /** 0..1: the drawer slides in from the right as the backdrop darkens. */
  progress: number;
  hovered?: (target: string) => boolean;
};

/**
 * The scoring guide drawer: severity bands for each score range and the
 * measure's citation, floating 8px inside the window's top, right and bottom
 * edges over a 25% black backdrop.
 *
 * Cursor targets: closeGuide, backdrop.
 */
export function ScoringGuide({ guide, progress, hovered = never }: ScoringGuideProps) {
  return (
    <>
      <div className="sp-backdrop" data-layer="1" style={{ opacity: progress }} {...target('backdrop')} />
      <div className="sp-drawer" data-layer="2" style={{ transform: `translateX(${(1 - progress) * 632}px)` }}>
        <div className="sp-drawer-head">
          {guide.title}
          <span className={cx('sp-drawer-close', hovered('closeGuide') && 'is-hover')} {...target('closeGuide', 'pointingHand')}><Icon name="close" size={24} /></span>
        </div>
        <div className="sp-guide-table">
          <div className="sp-guide-row is-head"><span>Score</span><span>{guide.heading}</span></div>
          {guide.bands.map(band => (
            <div key={band.label} className="sp-guide-row">
              <span><i className={`is-${band.tone}`} />{band.min}–{band.max}</span>
              <span>{band.label}</span>
            </div>
          ))}
        </div>
        <p className="sp-guide-citation">{guide.citation.before}<em>{guide.citation.journal}</em>{guide.citation.after}</p>
      </div>
    </>
  );
}

export type NoteDrawerProps = {
  /** 0..1: the flyout slides in from the right as the backdrop darkens. */
  progress: number;
  /** What's been typed so far. */
  text: string;
  /** The editor has focus, as it does as soon as the flyout opens, and whether its caret is on. */
  focused: boolean;
  caret: boolean;
  hovered?: (target: string) => boolean;
  pressed?: (target: string) => boolean;
};

/**
 * The Add note flyout, from SimplePractice's current product: the same drawer
 * frame as the scoring guide, a rich-text editor that takes focus on open, and
 * Save in the footer.
 *
 * Cursor targets: closeNote, noteEditor, saveNote.
 */
export function NoteDrawer({ progress, text, focused, caret, hovered = never, pressed = never }: NoteDrawerProps) {
  const tool = (name: IconName) => <Icon key={name} name={name} size={24} />;
  return (
    <>
      <div className="sp-backdrop" data-layer="1" style={{ opacity: progress }} />
      <div className="sp-drawer" data-layer="2" style={{ transform: `translateX(${(1 - progress) * 632}px)` }}>
        <div className="sp-drawer-head">
          Add note
          <span className={cx('sp-drawer-close', hovered('closeNote') && 'is-hover')} {...target('closeNote', 'pointingHand')}><Icon name="close" size={24} /></span>
        </div>
        <div className={cx('sp-note-editor', focused && 'is-focused')} {...target('noteEditor', 'iBeam')}>
          <span className="sp-editor-tools">
            {(['bold', 'italic', 'strike', 'bulletList', 'numberedList'] as const).map(tool)}<i />
            {(['link', 'rule'] as const).map(tool)}<i />
            {(['undo', 'redo'] as const).map(tool)}<i />
            {(['contactCard', 'bolt'] as const).map(tool)}
          </span>
          <div className="sp-note-editor-text">
            {text}
            {caret && <i className="sp-caret" />}
            {!text && <span className="sp-note-editor-placeholder">Begin typing here...</span>}
          </div>
        </div>
        <div className="sp-drawer-foot">
          <span className={cx('sp-button', 'is-primary', hovered('saveNote') && 'is-hover', pressed('saveNote') && 'is-pressed')} {...target('saveNote', 'pointingHand')}>Save</span>
        </div>
      </div>
    </>
  );
}
