import type { CSSProperties, ReactNode } from 'react';
import { cx, target } from '@portfolio/demo-engine/react';
import { ProductIcon } from './icons.tsx';

/** The popup's parts outside the section list, top to bottom, for `assemble`. */
export type PopupPart = 'heading' | 'width' | 'note' | 'includeUrl' | 'keepResized' | 'splitLong' | 'buttons';

/** Controls that show keyboard focus. */
export type PopupFocus = 'width' | 'note' | 'includeUrl' | 'keepResized' | 'splitLong' | 'fullPage' | 'visible';

export type PopupProps = {
  /** Section names, top to bottom. */
  sections: readonly string[];
  /** The section whose radio is checked. */
  selectedSection?: string;
  /** A row being named after +: its index in `sections` and the text typed so far. */
  editing?: { index: number; text: string };
  /** A row opening after +, 0..1. The popup grows as it opens. */
  opening?: { index: number; progress: number };
  /**
   * Each section row's arrival, 0..1, top to bottom: the row rises 4px and fades
   * in. A scene staggers them to show a new set of sections arriving. Rows past
   * the end of the list, or all of them when it's left out, are at rest.
   */
  arrive?: readonly number[];
  /**
   * The other parts' arrival, 0..1, as `arrive` gives the sections': each rises
   * 4px and fades in. A part left out is at rest. Together with `arrive`, a
   * scene can build the whole popup top to bottom as it opens.
   */
  assemble?: Partial<Record<PopupPart, number>>;
  /** Width field value, such as '1440'. Empty shows the placeholder. */
  width?: string;
  /** Chrome's recent-values list under Width, drawn while it has entries. */
  recentWidths?: readonly number[];
  note?: string;
  includeUrl?: boolean;
  keepResized?: boolean;
  splitLong?: boolean;
  focus?: PopupFocus;
  /**
   * A full-page capture in progress. The popup swaps its controls for a spinner
   * and Cancel, as the extension does, and shrinks to fit them. `spin` is the
   * spinner's rotation in turns.
   */
  capturing?: { spin: number };
  /** The caret's blink phase. It shows in the row being named, or in the focused field. */
  caret?: boolean;
  /** Whether the cursor is over a target, by target name. */
  hovered?: (target: string) => boolean;
  /**
   * Draw the checkboxes' hover, as the extension does: with the pointer on a box
   * or its label, the box's border and the label darken, and a checked box takes
   * the darker blue. Off by default, so the videos Patrick approved keep their frames.
   */
  checkHover?: boolean;
  /** Whether the mouse button is held on a target. */
  pressed?: (target: string) => boolean;
  /** Placement. The popup is absolutely positioned, so pass left and top. */
  style?: CSSProperties;
};

const never = () => false;
/** Ease out: 1 - (1 - x)^3. */
const easeOut = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

/** A part partway through its arrival: risen from 4px lower and fading in. At rest, no style. */
const rise = (progress = 1): CSSProperties | undefined => {
  const k = easeOut(progress);
  return k < 1 ? { opacity: k, transform: `translateY(${4 * (1 - k)}px)` } : undefined;
};

/**
 * GummyGrab's extension popup at real size, 232px wide as in Chrome. It only
 * draws: everything it shows comes in as props, so any scene or thumbnail can
 * pose it. The popup is a floating layer (data-layer 1) and the width list sits
 * above it (2).
 *
 * Cursor targets: popup, sectionHeading, clearAll, addSection,
 * category:<section>, newSection (the row being named), width, widthMenu,
 * preset<width>, note, fullPage, visible, and for each checkbox its box and
 * label: box:includeUrl and includeUrl, box:keepResized and keepResized,
 * box:splitLong and splitLong. While capturing: popup and cancel.
 *
 * While capturing it sizes to its content, so place it by its right edge
 * (`style.right`) to keep Chrome's anchor under the toolbar button.
 */
export function Popup({
  sections,
  selectedSection,
  editing,
  opening,
  arrive,
  assemble,
  width = '',
  recentWidths,
  note = '',
  includeUrl = false,
  keepResized = false,
  splitLong = false,
  focus,
  capturing,
  caret = false,
  hovered = never,
  checkHover = false,
  pressed = never,
  style,
}: PopupProps) {
  if (capturing) {
    return (
      <div className="gg-popup is-capturing" data-layer="1" style={style} {...target('popup')}>
        <div className="gg-loading"><i className="gg-spinner" style={{ transform: `rotate(${capturing.spin * 360}deg)` }} /></div>
        <div className="gg-cancel-row">
          <span className={cx('gg-cancel', hovered('cancel') && 'is-hover')} {...target('cancel', 'pointingHand')}>Cancel</span>
        </div>
      </div>
    );
  }
  return (
    <div className="gg-popup" data-layer="1" style={style} {...target('popup')}>
      <div className="gg-main-inputs">
        <div className="gg-row">
          <ProductIcon name="section" className="gg-main-icon" style={rise(assemble?.heading)} />
          <div className="gg-category-list">
            <div className="gg-section-heading" style={rise(assemble?.heading)}>
              <span className="gg-heading" {...target('sectionHeading', 'pointingHand')}>Section</span>
              {/* The extension hides Clear all until a section exists. */}
              {sections.length > 0 && <span className={cx('gg-icon-button', 'gg-clear', hovered('clearAll') && 'is-hover')} {...target('clearAll', 'pointingHand')}><ProductIcon name="clearAll" /></span>}
              <span className={cx('gg-icon-button', hovered('addSection') && 'is-hover')} {...target('addSection', 'pointingHand')}><ProductIcon name="plus" /></span>
            </div>
            <ul className="gg-categories">
              {sections.map((name, i) => {
                const selected = name === selectedSection;
                const progress = opening?.index === i ? opening.progress : 1;
                // Clip only while the row opens; once open, the editing underline sits below the row.
                const reveal: CSSProperties | undefined =
                  progress < 1 ? { height: 24 * progress, opacity: progress, overflow: 'hidden' } : rise(arrive?.[i]);
                return (
                  <li key={name} style={reveal}>
                    {editing?.index === i ? (
                      <span className="gg-category is-editing">
                        <i className={cx('gg-radio', selected && 'is-checked', 'is-disabled')} />
                        <span className={cx('gg-category-name', selected && 'is-selected', 'is-editing')} {...target('newSection', 'iBeam')}>{editing.text}<Caret on={caret} /></span>
                      </span>
                    ) : (
                      <span className="gg-category" {...target(`category:${name}`, 'pointingHand')}>
                        <i className={cx('gg-radio', selected && 'is-checked')} />
                        <span className={cx('gg-category-name', selected && 'is-selected', !selected && hovered(`category:${name}`) && 'is-hover')}>{name}</span>
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
        <Field icon="width" name="width" placeholder="Width" value={width} focused={focus === 'width'} caret={caret} hovered={hovered('width')} style={rise(assemble?.width)}>
          {recentWidths?.length ? (
            // Modal, so crossing the gap between Width and the list doesn't flash the Note
            // underline. The pointer here is deliberate; Chrome shows an arrow.
            <span className="gg-datalist" data-layer="2" data-modal="" {...target('widthMenu', 'pointingHand')}>
              {recentWidths.map(value => (
                <span key={value} className={cx('gg-option', hovered(`preset${value}`) && 'is-hover')} {...target(`preset${value}`, 'pointingHand')}>{value}</span>
              ))}
            </span>
          ) : null}
        </Field>
        <Field icon="note" name="note" placeholder="Note" value={note} focused={focus === 'note'} caret={caret} hovered={hovered('note')} style={rise(assemble?.note)} />
      </div>
      <div className="gg-controls">
        <Check name="includeUrl" label="Include URL" checked={includeUrl} focused={focus === 'includeUrl'} hovered={checkHover && checkHovered(hovered, 'includeUrl')} style={rise(assemble?.includeUrl)} />
        <Check name="keepResized" label="Keep window resized" checked={keepResized} focused={focus === 'keepResized'} hovered={checkHover && checkHovered(hovered, 'keepResized')} style={rise(assemble?.keepResized)} />
        <Check name="splitLong" label="Split long shot" checked={splitLong} focused={focus === 'splitLong'} hovered={checkHover && checkHovered(hovered, 'splitLong')} style={rise(assemble?.splitLong)} help />
      </div>
      <div className="gg-capture-buttons" style={rise(assemble?.buttons)}>
        <span className={cx('gg-button', 'gg-primary', hovered('fullPage') && 'is-hover', pressed('fullPage') && 'is-pressed', focus === 'fullPage' && 'is-focus')} {...target('fullPage', 'pointingHand')}>Full page</span>
        <span className={cx('gg-button', 'gg-secondary', hovered('visible') && 'is-hover', pressed('visible') && 'is-pressed', focus === 'visible' && 'is-focus')} {...target('visible', 'pointingHand')}>Visible</span>
      </div>
    </div>
  );
}

function Caret({ on }: { on: boolean }) {
  return <i className="gg-caret" style={{ opacity: on ? 1 : 0 }} />;
}

type FieldProps = {
  icon: 'width' | 'note';
  name: string;
  placeholder: string;
  value: string;
  focused: boolean;
  caret: boolean;
  hovered: boolean;
  style?: CSSProperties | undefined;
  children?: ReactNode;
};

function Field({ icon, name, placeholder, value, focused, caret, hovered, style, children }: FieldProps) {
  const mark = <Caret on={focused && caret} />;
  return (
    <div className="gg-row" style={style}>
      <ProductIcon name={icon} className="gg-main-icon" />
      <span className={cx('gg-input', focused && 'is-focus', hovered && 'is-hover')} {...target(name, 'iBeam')}>
        {value ? <>{value}{mark}</> : <>{mark}<span className="gg-placeholder">{placeholder}</span></>}
        {children}
      </span>
    </div>
  );
}

/** A label hovers its checkbox too, as an HTML label does. */
const checkHovered = (hovered: (target: string) => boolean, name: string) => hovered(`box:${name}`) || hovered(name);

type CheckProps = { name: string; label: string; checked: boolean; focused: boolean; hovered: boolean; help?: boolean; style?: CSSProperties | undefined };

function Check({ name, label, checked, focused, hovered, help = false, style }: CheckProps) {
  return (
    <div className="gg-check" style={style}>
      <i className={cx('gg-checkbox', checked && 'is-checked', focused && 'is-focus', hovered && 'is-hover')} {...target(`box:${name}`, 'pointingHand')} />
      <span className={cx('gg-check-label', checked && 'is-checked', hovered && 'is-hover')} {...target(name, 'pointingHand')}>{label}</span>
      {help && <ProductIcon name="question" size={12} className="gg-help" />}
    </div>
  );
}
