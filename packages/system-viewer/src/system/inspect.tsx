import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { figmaUrl as componentFigmaUrl } from '@portfolio/ui';
import {
  changeFor, collection, cx, findComponent, findEffect, findMotion, findText, findVariable, formatValue, labelOf, modeIndex, titleOf, usedBy, valueParts,
  type Target, type View,
} from './data.ts';
import { CheckIcon, CloseIcon, CopyIcon, ExternalIcon } from './icons.tsx';
import { PREVIEWS } from './previews.tsx';
import { EasingVisual, EffectVisual, TokenVisual } from './visuals.tsx';
import { useMedia } from './useMedia.ts';
import { InspectContext, useInspect, type Inspect } from './InspectContext.ts';
import { sampleText, typeSummary } from './text.ts';

/**
 * Progressive disclosure. Every token on the page is an Item: hover or focus
 * shows a small card with its code name and value, and click opens the
 * inspector, a panel docked beside the page (the page reflows; nothing is covered).
 */

const same = (a: Target | null, b: Target | null) => Boolean(a && b && a.kind === b.kind && a.name === b.name && a.variant === b.variant);

export function InspectProvider({ view, changes, children }: { view: View; changes: boolean; children: ReactNode }) {
  const [hovered, setHovered] = useState<{ target: Target; rect: DOMRect } | null>(null);
  const [inspected, setInspected] = useState<Target | null>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { theme, typeface, device } = view;
  const keep = useCallback(() => { if (leaveTimer.current) clearTimeout(leaveTimer.current); }, []);
  useEffect(() => keep, [keep]);

  useEffect(() => {
    if (!hovered) return;
    const hide = () => setHovered(null);
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' && !event.defaultPrevented) hide(); };
    window.addEventListener('scroll', hide, { passive: true, capture: true });
    window.addEventListener('resize', hide);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('scroll', hide, { capture: true });
      window.removeEventListener('resize', hide);
      window.removeEventListener('keydown', onKey);
    };
  }, [Boolean(hovered)]);
  useEffect(() => setHovered(null), [theme, typeface, device]);

  const hover = useCallback((target: Target, element: HTMLElement) => {
    keep();
    setHovered({ target, rect: element.getBoundingClientRect() });
  }, [keep]);
  const leave = useCallback((immediate = false) => {
    keep();
    if (immediate) setHovered(null);
    else leaveTimer.current = setTimeout(() => setHovered(null), 150);
  }, [keep]);
  const inspect = useCallback((target: Target, element?: HTMLElement) => {
    keep();
    if (element) trigger.current = element;
    setHovered(null);
    setInspected(target);
  }, [keep]);
  const close = useCallback(() => {
    keep();
    setInspected(null);
    setHovered(null);
    if (trigger.current?.isConnected) trigger.current.focus({ preventScroll: true });
  }, [keep]);
  // Hovering a tile only updates its popover; it does not rerender every section and token.
  const value = useMemo<Inspect>(() => ({ view: { theme, typeface, device }, inspected, changes, hover, leave, inspect, close }), [theme, typeface, device, inspected, changes, hover, leave, inspect, close]);
  return (
    <InspectContext.Provider value={value}>
      {children}
      {hovered && !same(hovered.target, inspected) && <Popover target={hovered.target} rect={hovered.rect} view={view} onEnter={keep} onLeave={() => leave()} />}
    </InspectContext.Provider>
  );
}

/** A token on the page. Its children are the visual; the label names it for screen readers. */
export function Item({ target, label, className, children }: { target: Target; label: string; className?: string; children: ReactNode }) {
  const { view, hover, leave, inspect, inspected, changes } = useInspect();
  const changed = changes && changeFor(target);
  const summary = summarize(target, view);
  return (
    <button
      type="button"
      className={cx('ds-item', className)}
      aria-label={`${label}${changed ? ', changed in last sync' : ''}. Show details.`}
      aria-expanded={same(target, inspected)}
      aria-controls={same(target, inspected) ? 'ds-inspector' : undefined}
      aria-description={summary ? [summary.code, summary.value].filter(Boolean).join(': ') : undefined}
      data-changed={changed ? '' : undefined}
      onMouseEnter={e => hover(target, e.currentTarget)}
      onMouseLeave={() => leave()}
      onFocus={e => { if (e.currentTarget.matches(':focus-visible')) hover(target, e.currentTarget); }}
      onBlur={() => leave(true)}
      onClick={e => inspect(target, e.currentTarget)}
    >
      {children}
    </button>
  );
}

function Popover({ target, rect, view, onEnter, onLeave }: { target: Target; rect: DOMRect; view: View; onEnter: () => void; onLeave: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ top: rect.bottom + 8, left: rect.left });
  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    const { width, height } = element.getBoundingClientRect();
    const below = rect.bottom + 8 + height < innerHeight;
    setPosition({
      top: below ? rect.bottom + 8 : Math.max(8, rect.top - 8 - height),
      left: Math.max(8, Math.min(rect.left, innerWidth - width - 8)),
    });
  }, [rect]);
  const summary = summarize(target, view);
  if (!summary) return null;
  return (
    <div ref={box} className="ds-popover" role="tooltip" style={position} onMouseEnter={onEnter} onMouseLeave={onLeave}>
      <span className="type-label-sm">{target.kind === 'component' && target.variant ? `${target.name} · ${target.variant}` : target.name}</span>
      <code className="type-mono-sm">{summary.code}</code>
      {summary.value && <span className="ds-popover-value type-mono-sm">{summary.value}</span>}
    </div>
  );
}

/** The code name and current value a hover card shows. A component shows the code that draws its tile. */
function summarize(target: Target, view: View): { code: string; value?: string } | undefined {
  if (target.kind === 'component') {
    const meta = findComponent(target.name);
    return meta && { code: target.code ?? `<${meta.name}>` };
  }
  if (target.kind === 'variable') {
    const hit = findVariable(target.name);
    return hit && { code: `var(${hit.variable.css})`, value: formatValue(hit.variable, modeIndex(hit.collection, view)) };
  }
  if (target.kind === 'motion') {
    const token = findMotion(target.name);
    return token && { code: token.css ? `var(${token.css})` : token.code, value: token.value };
  }
  if (target.kind === 'text') {
    const style = findText(target.name);
    return style && { code: `.${style.className}`, value: typeSummary(style, view) };
  }
  const style = findEffect(target.name);
  return style && { code: `var(${style.css})`, value: `${style.effects.length} layers` };
}

/**
 * The docked inspector. Render it as the page's last column; it shows when
 * something is inspected. `figmaLinks` links components to the Figma file.
 */
export function InspectorPanel({ figmaLinks = true }: { figmaLinks?: boolean }) {
  const { inspected, view, close, changes } = useInspect();
  const overlay = useMedia('(max-width: 1099px)');
  const dialog = useRef<HTMLDialogElement>(null);
  const aside = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const dismiss = useCallback(() => { dialog.current?.close(); close(); }, [close]);
  const key = inspected ? `${inspected.kind}:${inspected.name}` : '';
  useLayoutEffect(() => {
    if (!key) return;
    if (overlay && !dialog.current?.open) dialog.current?.showModal();
    (overlay ? dialog.current : aside.current)?.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [key, overlay]);
  useEffect(() => {
    if (!key || overlay) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' && !event.defaultPrevented) dismiss(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [key, overlay, dismiss]);
  useEffect(() => {
    if (!key || !overlay) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [Boolean(key), overlay]);
  if (!inspected) return null;
  const { title, context } = inspected.kind === 'variable' || inspected.kind === 'motion' ? titleOf(inspected.name)
    : inspected.kind === 'component' ? { title: inspected.name, context: ['Component'] }
    : { title: labelOf(inspected.name, 0), context: [inspected.kind === 'text' ? 'Text style' : 'Effect style'] };
  const eyebrow = inspected.kind === 'variable' ? [findVariable(inspected.name)?.collection.name ?? '', ...context].filter((c, i, all) => c && all.indexOf(c) === i)
    : inspected.kind === 'motion' ? ['Motion', ...context]
    : context;
  const change = changes && changeFor(inspected);
  const contents = (
    <>
      <header className="ds-inspector-head">
        <div>
          <p className="type-label-sm">{eyebrow.join(' · ')}</p>
          <h2 id="ds-inspector-title" ref={heading} tabIndex={-1} className="type-heading-2">{title}</h2>
        </div>
        <button type="button" className="ds-icon-button" aria-label="Close details" onClick={dismiss}><CloseIcon /></button>
      </header>
      {inspected.kind === 'variable' && <VariableDetails key={key} name={inspected.name} view={view} />}
      {inspected.kind === 'text' && <TextDetails key={key} name={inspected.name} view={view} />}
      {inspected.kind === 'effect' && <EffectDetails key={key} name={inspected.name} />}
      {inspected.kind === 'motion' && <MotionDetails key={key} name={inspected.name} />}
      {inspected.kind === 'component' && <ComponentDetails key={key} name={inspected.name} figmaLinks={figmaLinks} />}
      {change && <p className="ds-inspector-change type-label-sm">Changed in the last sync: {change.detail}</p>}
    </>
  );
  // Native modal dialogs keep focus inside and make the covered page inert on narrow screens.
  return overlay
    ? <dialog ref={dialog} id="ds-inspector" className="ds-inspector" aria-labelledby="ds-inspector-title" onCancel={event => { event.preventDefault(); dismiss(); }}>{contents}</dialog>
    : <aside ref={aside} id="ds-inspector" className="ds-inspector" aria-labelledby="ds-inspector-title">{contents}</aside>;
}

function VariableDetails({ name, view }: { name: string; view: View }) {
  const { inspect } = useInspect();
  const hit = findVariable(name);
  if (!hit) return null;
  const { variable, collection: c } = hit;
  const active = modeIndex(c, view);
  const users = usedBy(name);
  return (
    <>
      {c.name === 'Color' ? (
        <ThemePreview>{() => <TokenVisual variable={variable} />}</ThemePreview>
      ) : (
        <Preview>{TokenVisual({ variable }) ?? <span className="type-heading-1">{valueParts(variable, active).value}</span>}</Preview>
      )}
      {variable.description && <p className="ds-inspector-description type-lead">{variable.description}</p>}
      <Block title={c.modes.length > 1 ? 'Values' : 'Value'}>
        <dl className="ds-values">
          {c.modes.map((mode, i) => {
            const { value, alias } = valueParts(variable, i);
            return (
              <div key={mode} data-active={c.modes.length > 1 && i === active ? '' : undefined}>
                <dt className="type-label-sm">{c.modes.length > 1 ? mode : 'Value'}</dt>
                <dd>
                  <span className="type-mono-sm">
                    {variable.type === 'color' && <span className="ds-dot" style={{ background: String(variable.resolved[i]) }} />}
                    {value}
                  </span>
                  {alias && <button type="button" className="ds-alias type-label-sm" onClick={() => inspect({ kind: 'variable', name: alias })}>{alias}</button>}
                </dd>
              </div>
            );
          })}
        </dl>
      </Block>
      <Block title="Code">
        <Copy label="CSS" text={`var(${variable.css})`} />
        <Copy label="TS" text={`cssVar('${variable.name}')`} />
        <Copy label="Figma" text={variable.name} />
      </Block>
      {users.length > 0 && (
        <Block title="Used by">
          <ul className="ds-used">
            {users.map(u => (
              <li key={`${u.kind}:${u.name}`}>
                <button type="button" className="ds-alias type-label-sm" onClick={() => inspect({ kind: u.kind, name: u.name })}>{u.name}</button>
                {u.kind !== 'variable' && <span className="type-label-sm">{u.kind === 'text' ? 'Text style' : 'Effect style'}</span>}
                {u.modes.length > 0 && <span className="type-label-sm">{u.modes.join(', ')}</span>}
              </li>
            ))}
          </ul>
        </Block>
      )}
    </>
  );
}

function TextDetails({ name, view }: { name: string; view: View }) {
  const { inspect } = useInspect();
  const style = findText(name);
  if (!style) return null;
  const typeface = collection('Typeface');
  const value = (key: string, i: number, fallback: string | number) => {
    const hit = findVariable(style.bound[key] ?? '');
    return hit ? hit.variable.resolved[i] ?? fallback : fallback;
  };
  return (
    <>
      <Preview><span className={style.className}>{sampleText(style.name)}</span></Preview>
      {style.description && <p className="ds-inspector-description type-lead">{style.description}</p>}
      <Block title="By typeface">
        <dl className="ds-values">
          {typeface.modes.map((mode, i) => {
            const size = Number(value('fontSize', i, style.size));
            const tracking = value('letterSpacing', i, style.tracking);
            const trackingText = typeof tracking === 'number' ? (tracking ? `${+(tracking / size).toFixed(4)}em` : '0') : `${+(parseFloat(String(tracking)) / 100).toFixed(4)}em`;
            return (
              <div key={mode} data-active={i === modeIndex(typeface, view) ? '' : undefined}>
                <dt className="type-label-sm">{mode}</dt>
                <dd>
                  <span className="type-mono-sm">{size} / {String(value('lineHeight', i, style.lineHeight))} · {trackingText}</span>
                  <span className="type-label-sm">{String(value('fontFamily', i, style.family))} {String(value('fontStyle', i, style.style))}</span>
                </dd>
              </div>
            );
          })}
        </dl>
      </Block>
      <Block title="Code">
        <Copy label="CSS" text={`.${style.className}`} />
        <Copy label="Figma" text={style.name} />
      </Block>
      <Block title="Built from">
        <ul className="ds-used">
          {Object.entries(style.bound).map(([property, variable]) => (
            <li key={property}>
              <button type="button" className="ds-alias type-label-sm" onClick={() => inspect({ kind: 'variable', name: variable })}>{variable}</button>
              <span className="type-label-sm">{property}</span>
            </li>
          ))}
        </ul>
      </Block>
    </>
  );
}

function EffectDetails({ name }: { name: string }) {
  const { inspect } = useInspect();
  const style = findEffect(name);
  if (!style) return null;
  return (
    <>
      <ThemePreview>{() => <EffectVisual style={style} />}</ThemePreview>
      {style.description && <p className="ds-inspector-description type-lead">{style.description}</p>}
      <Block title="Layers">
        <ol className="ds-used">
          {style.effects.map((e, i) => (
            <li key={i}>
              <span className="type-mono-sm">{e.inset ? 'inset ' : ''}{e.x} {e.y} {e.blur} {e.spread}</span>
              {Object.values(e.bound).map(v => (
                <button key={v} type="button" className="ds-alias type-label-sm" onClick={() => inspect({ kind: 'variable', name: v })}>{v}</button>
              ))}
            </li>
          ))}
        </ol>
      </Block>
      <Block title="Code">
        <Copy label="CSS" text={`var(${style.css})`} />
        <Copy label="Figma" text={style.name} />
      </Block>
    </>
  );
}

/** A motion token. It lives in code, so it has no Figma name; a spring exists only for Motion. */
function MotionDetails({ name }: { name: string }) {
  const token = findMotion(name);
  if (!token) return null;
  return (
    <>
      <Preview>{token.curve ? <EasingVisual curve={token.curve} /> : <span className="type-heading-1">{token.value}</span>}</Preview>
      <p className="ds-inspector-description type-lead">{token.description}</p>
      <Block title="Value">
        <p className="type-mono-sm">{token.value}</p>
      </Block>
      <Block title="Code">
        {token.css && <Copy label="CSS" text={`var(${token.css})`} />}
        <Copy label="TS" text={token.code} />
      </Block>
    </>
  );
}

/** A component: its live preview in both themes, what it's for, and how to use it. */
function ComponentDetails({ name, figmaLinks }: { name: string; figmaLinks: boolean }) {
  const meta = findComponent(name);
  const preview = PREVIEWS[name];
  if (!meta) return null;
  return (
    <>
      {preview && <ThemePreview>{preview}</ThemePreview>}
      <p className="ds-inspector-description type-lead">{meta.purpose}</p>
      <Block title="Use for">
        <ul className="ds-notes">{meta.use.map(text => <li key={text} className="type-label-sm">{text}</li>)}</ul>
      </Block>
      <Block title="Not for">
        <ul className="ds-notes">{meta.avoid.map(text => <li key={text} className="type-label-sm">{text}</li>)}</ul>
      </Block>
      {(meta.behaviors.length > 0 || (meta.uses?.length ?? 0) > 0) && (
        <Block title="Built on">
          <p className="ds-notes type-mono-sm">{[...meta.behaviors, ...(meta.uses ?? [])].join(' · ')}</p>
        </Block>
      )}
      <Block title="Code">
        <Copy label="Import" text={`import { ${meta.name} } from '@portfolio/ui'`} />
        <Copy label="Figma" text={meta.name} />
        {meta.figma && figmaLinks && (
          <a className="ds-inspector-link type-label-sm" href={componentFigmaUrl(meta.figma.node)} target="_blank" rel="noreferrer">
            Open in Figma <ExternalIcon />
          </a>
        )}
        {!meta.figma && <p className="ds-notes type-label-sm">Designed in code; not in Figma yet.</p>}
      </Block>
    </>
  );
}

function Preview({ children }: { children: ReactNode }) {
  return <div className="ds-preview">{children}</div>;
}

/** The same visual drawn in Light and in Dark, side by side, each labelled. */
function ThemePreview({ children }: { children: () => ReactNode }) {
  return (
    <div className="ds-preview is-split">
      {(['light', 'dark'] as const).map(theme => (
        <div key={theme} data-theme={theme} className="ds-preview-cell">
          {children()}
          <span className="ds-preview-theme type-label-sm">{theme === 'light' ? 'Light' : 'Dark'}</span>
        </div>
      ))}
    </div>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="ds-block">
      <h3 className="type-label-sm">{title}</h3>
      {children}
    </section>
  );
}

/** A code name you can copy. Click anywhere on the row. */
function Copy({ label, text }: { label: string; text: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const request = useRef(0);
  useEffect(() => () => { request.current++; }, [text]);
  useEffect(() => {
    setStatus('idle');
  }, [text]);
  useEffect(() => {
    if (status !== 'copied') return;
    const id = setTimeout(() => setStatus('idle'), 1200);
    return () => clearTimeout(id);
  }, [status]);
  const copy = async () => {
    const id = ++request.current;
    try {
      await navigator.clipboard.writeText(text);
      if (id === request.current) setStatus('copied');
    } catch {
      if (id === request.current) setStatus('failed');
    }
  };
  return (
    <>
      <button type="button" className="ds-copy" onClick={copy} aria-label={`Copy ${label}: ${text}`} data-copied={status === 'copied' ? '' : undefined}>
        <span className="type-label-sm">{label}</span>
        <code className="type-mono-sm">{text}</code>
        <span className="ds-copy-icon">{status === 'copied' ? <CheckIcon /> : <CopyIcon />}</span>
      </button>
      <span role="status" className={status === 'failed' ? 'ds-copy-error type-label-sm' : 'ds-sr-only'}>{status === 'copied' ? `${label} copied` : status === 'failed' ? 'Copy failed. Select the code above and copy it manually.' : ''}</span>
    </>
  );
}
