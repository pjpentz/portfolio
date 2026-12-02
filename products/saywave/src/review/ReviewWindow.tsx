import { target } from '@portfolio/demo-engine/react';
import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { at, type Tween } from '../motion.ts';
import { CopyButton } from './CopyButton.tsx';
import { placeSelectionToolbar } from './selectionToolbarPlacement.ts';
import { SelectionToolbar, type ToolbarTarget } from './SelectionToolbar.tsx';

/** The Review window's default size (WindowManager: BrowserWindow 700 × 500) and its 38 px header. */
export const REVIEW_WINDOW = { width: 700, height: 500, header: 38 } as const;

/**
 * The document, as the editor's DOM would hold it. SaywaveEditor renders it with
 * Lexical; here the scene lists the text runs, so no editor runs.
 */
export type ReviewText = {
  kind: 'text';
  text: string;
  bold?: boolean;
  italic?: boolean;
  /** Characters [from, to) drawn as the system's text selection. */
  selected?: readonly [number, number];
  /** Wraps the run in a cursor target, for scripts that aim at a word. Keep it to a single word, so the box stays tight. */
  target?: string;
};
/** The text caret, drawn between the runs around it. The scene blinks it. */
export type ReviewCaret = { kind: 'caret' };
export type ReviewBlock = { kind: 'paragraph' | 'bullet'; inline: readonly (ReviewText | ReviewCaret)[] };

/** Cursor targets. Scripts aim at these names; keep them stable. review.editor is the whole editing surface (I-beam). */
export type ReviewTarget = 'review.copy' | 'review.editor' | ToolbarTarget;

export type ReviewWindowProps = {
  blocks: readonly ReviewBlock[];
  /** SelectionToolbar is open. Needs a selected run to sit by. */
  toolbar: boolean;
  /** CopyButton shows its check. */
  copied: boolean;
  /** Hover on a control, by target name. */
  hover?: (name: ReviewTarget) => Tween;
  pressed?: (name: ReviewTarget) => boolean;
  /** The Copy button's "Copy text" tooltip. */
  copyTooltip?: Tween;
  /** Position, and the scene's opening and closing fade. */
  style?: CSSProperties;
};

/** The editor's selection highlight is macOS's, not CSS the app sets; see colors.css. */
const SELECTION = { background: 'rgb(var(--sw-selection))' } as const;

function Run({ run }: { run: ReviewText }) {
  // Lexical renders a text node as a span, or a <strong> and <em> pair when formatted.
  const selection = run.selected;
  const piece = (text: string, selected: boolean, key: string): ReactNode => {
    const style = selected ? SELECTION : undefined;
    const attrs = selected ? { 'data-sw-selected': '' } : {};
    if (run.bold && run.italic) {
      return (
        <strong key={key} className="font-medium" style={style} {...attrs}>
          <em className="italic" data-lexical-text="true">{text}</em>
        </strong>
      );
    }
    if (run.bold) return <strong key={key} className="font-medium" data-lexical-text="true" style={style} {...attrs}>{text}</strong>;
    if (run.italic) return <em key={key} className="italic" data-lexical-text="true" style={style} {...attrs}>{text}</em>;
    return <span key={key} data-lexical-text="true" style={style} {...attrs}>{text}</span>;
  };
  const from = selection ? Math.max(0, Math.min(selection[0], run.text.length)) : 0;
  const to = selection ? Math.max(from, Math.min(selection[1], run.text.length)) : 0;
  const pieces: ReactNode[] = [];
  if (!selection || from === to) pieces.push(piece(run.text, false, 'all'));
  else {
    if (from > 0) pieces.push(piece(run.text.slice(0, from), false, 'before'));
    pieces.push(piece(run.text.slice(from, to), true, 'selected'));
    if (to < run.text.length) pieces.push(piece(run.text.slice(to), false, 'after'));
  }
  return run.target ? <span {...target(run.target, 'iBeam')}>{pieces}</span> : <>{pieces}</>;
}

function Inline({ items }: { items: ReviewBlock['inline'] }) {
  return (
    <>
      {items.map((item, i) =>
        item.kind === 'caret' ? (
          // Zero width, so it never moves the text. Chromium's caret is 1 px and takes the text color.
          <span key={i} className="relative">
            <span className="absolute inset-y-0 left-0 w-px bg-text-icon-5" />
          </span>
        ) : (
          <Run key={i} run={item} />
        ),
      )}
    </>
  );
}

/** Lexical groups consecutive list items into one <ul>, with the theme's classes. */
function Blocks({ blocks }: { blocks: readonly ReviewBlock[] }) {
  const out: ReactNode[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    if (!block) continue;
    if (block.kind === 'paragraph') {
      out.push(
        <p key={i} dir="ltr">
          <Inline items={block.inline} />
        </p>,
      );
      continue;
    }
    const items: ReviewBlock[] = [];
    const first = i;
    while (blocks[i]?.kind === 'bullet') items.push(blocks[i++] as ReviewBlock);
    i--;
    out.push(
      <ul key={first} className="list-disc ml-6 my-2" dir="ltr">
        {items.map((item, n) => (
          <li key={n} value={n + 1} className="my-1" dir="ltr">
            <Inline items={item.inline} />
          </li>
        ))}
      </ul>,
    );
  }
  return <>{out}</>;
}

/**
 * Saywave's Review window (views/EditorWindow/EditorWindow.tsx with the markup of
 * components/functional/editor/SaywaveEditor.tsx), props-only: the 38 px header with
 * the title and Copy button, the editing surface, and the selection toolbar.
 *
 * The editor is drawn from `blocks`: Lexical's DOM and the app's theme classes,
 * with no Lexical running. `h-screen` becomes `h-full`, since the window is a
 * positioned box in the scene. The traffic lights are the native ones the app
 * leaves at their default place.
 *
 * Like the app, the toolbar sits above the selection unless that would overlap the
 * header, then below it (selectionToolbarPlacement.ts). That needs the selection's
 * box, which only the browser knows, so a layout effect measures the selected runs
 * and writes the toolbar's left and top straight to its element: no state, so
 * the hidden copies the studio measures targets from see the final position too.
 */
export function ReviewWindow({ blocks, toolbar, copied, hover, pressed, copyTooltip, style }: ReviewWindowProps) {
  const root = useRef<HTMLDivElement>(null);
  const editor = useRef<HTMLDivElement>(null);
  const popover = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const frameEl = root.current;
    const bar = popover.current;
    if (!frameEl || !bar) return;
    const selected = editor.current?.querySelectorAll('[data-sw-selected]');
    const first = selected?.[0];
    const last = selected?.[selected.length - 1];
    if (!first || !last) {
      bar.style.visibility = 'hidden';
      return;
    }
    const range = document.createRange();
    range.setStartBefore(first);
    range.setEndAfter(last);
    const box = range.getBoundingClientRect();
    const frame = frameEl.getBoundingClientRect();
    // The camera and the opening scale transform the window; offsetWidth ignores them.
    const k = frame.width / frameEl.offsetWidth || 1;
    const placed = placeSelectionToolbar({ left: (box.left - frame.left) / k, top: (box.top - frame.top) / k, width: box.width / k, height: box.height / k }, frameEl.offsetHeight);
    bar.style.visibility = placed ? '' : 'hidden';
    if (placed) {
      bar.style.left = `${placed.x}px`;
      bar.style.top = `${placed.y}px`;
    }
  });

  const hovered = (name: ReviewTarget) => hover?.(name) ?? at(false);
  const toolbarHover = (name: ToolbarTarget) => hovered(name);
  const empty = blocks.length === 0;

  return (
    <div
      ref={root}
      className="sw review-window"
      data-layer="1"
      inert
      style={{ position: 'absolute', width: REVIEW_WINDOW.width, height: REVIEW_WINDOW.height, ...style }}
    >
      <div className="flex h-full w-full flex-col overflow-hidden bg-container-1">
        {/* Header bar sized to the native traffic lights: a 38px band. */}
        <div className="relative h-[38px] shrink-0 flex items-center border-b border-border-1 draggable px-3 bg-container-1">
          {/* Left spacer clearing the native stop lights, which span x=12..66 */}
          <div className="w-16 flex-shrink-0"></div>
          <span className="review-lights" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>

          {/* Title (center) */}
          <span className="flex-1 text-center text-h1 font-medium text-text-icon-3 whitespace-nowrap pointer-events-none">Review</span>

          {/* Action buttons (right side) */}
          <div className="flex items-center gap-2 no-drag flex-shrink-0 relative">
            <CopyButton showCheck={copied} hover={hovered('review.copy')} pressed={pressed?.('review.copy')} tooltip={copyTooltip} />
          </div>
        </div>

        {/* Editor content area */}
        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden px-1 py-6">
          <div className="relative min-h-0 w-full flex-1">
            <div
              data-testid="review-editor-scroll"
              style={{ scrollbarGutter: 'stable both-edges' }}
              className="relative min-h-0 w-full rounded-md border border-border-2 bg-container-1 text-bodyR font-regular ring-offset-background h-full overflow-y-auto overscroll-contain h-full border-0 bg-transparent text-text-icon-5"
              {...target('review.editor', 'iBeam')}
            >
              <div
                ref={editor}
                data-lexical-editor="true"
                className="mx-auto w-full max-w-3xl px-3 py-2 outline-none text-text-icon-5 min-h-full"
                style={{ userSelect: 'text', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
              >
                <Blocks blocks={blocks} />
              </div>
              {empty && (
                <div className="pointer-events-none absolute left-1/2 top-0 w-full max-w-3xl -translate-x-1/2 select-none px-3 py-2 text-bodyR font-regular text-text-icon-3">Start typing...</div>
              )}
            </div>
          </div>
        </div>
      </div>
      {toolbar && <SelectionToolbar ref={popover} hover={toolbarHover} pressed={name => pressed?.(name) ?? false} />}
    </div>
  );
}
