import type { ReactNode } from 'react';
import {
  breakpoints, collection, collections, currentValue, cx, effectStyles, findVariable, formatValue, groupBy, labelOf, modeIndex, motion, SECTIONS, textStyles, variablesIn,
  type SectionId, type Variable,
} from './data.ts';
import { Item } from './inspect.tsx';
import { useInspect } from './InspectContext.ts';
import { sampleText, typeSummary } from './text.ts';
import { ColorVisual, EasingVisual, EffectVisual, MeasureVisual, ShapeVisual } from './visuals.tsx';

export function Section({ id, children }: { id: SectionId; children: ReactNode }) {
  const meta = SECTIONS.find(s => s.id === id);
  const title = meta?.title ?? 'Other';
  return (
    <section id={id} className="ds-section" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="type-heading-2">{title}</h2>
      <div className="ds-section-body">{children}</div>
    </section>
  );
}

/* Color ------------------------------------------------------------------ */

const ROLE_ORDER = ['surface', 'text', 'border', 'icon', 'focus', 'inspect'];

export function ColorSection({ table }: { table: boolean }) {
  // Roles in reading order, in the cards and the table alike; Figma's own order mixes them.
  const variables = variablesIn('color').toSorted((a, b) => rank(ROLE_ORDER, a.name.split('/')[1] ?? '') - rank(ROLE_ORDER, b.name.split('/')[1] ?? ''));
  return (
    <Section id="color">
      {table ? <TokenTables variables={variables} /> : groupBy(variables).map(([group, vars]) => (
        <Group key={group} title={labelOf(group, 0)}>
          {vars.map(v => (
            <Tile key={v.name} name={v.name} label={labelOf(v.name, 2)}>
              <ColorVisual variable={v} />
            </Tile>
          ))}
        </Group>
      ))}
    </Section>
  );
}

/** A titled grid of tiles. 'wide' fits larger previews; 'ramp' keeps a scale on one row. */
function Group({ title, layout, children }: { title?: string; layout?: 'wide' | 'ramp'; children: ReactNode }) {
  return (
    <div className="ds-group">
      {title && <h3 className="type-label-md">{title}</h3>}
      <div className={cx('ds-tiles', layout && `is-${layout}`)}>{children}</div>
    </div>
  );
}

/** A token as a tile: the visual, and its name under it. */
function Tile({ name, label, kind = 'variable', children }: { name: string; label: string; kind?: 'variable' | 'effect' | 'motion'; children: ReactNode }) {
  return (
    <Item target={{ kind, name }} label={name} className="ds-tile">
      {children}
      <span className="ds-tile-label ds-row-name type-label-sm">{label}</span>
    </Item>
  );
}

/* Typography ------------------------------------------------------------- */

export function TypographySection({ table, onTypeface }: { table: boolean; onTypeface: (value: string) => void }) {
  const { view } = useInspect();
  const typeface = collection('Typeface');
  const variables = variablesIn('typography');
  return (
    <Section id="typography">
      {table ? (
        <>
          <TypeTable />
          <TokenTables variables={variables} />
        </>
      ) : (
        <>
          <Sub title="Typefaces">
          <div className="ds-typefaces" role="group" aria-label="Typeface modes">
            {typeface.modes.map((mode, i) => {
              const family = (role: string) => findVariable(`font/${role}/family`)?.variable;
              const display = family('display');
              return (
                <button key={mode} type="button" className="ds-typeface" aria-pressed={view.typeface === typeface.modeValues[i]} onClick={() => onTypeface(typeface.modeValues[i] ?? '')}>
                  <span className="type-heading-1" style={{ fontFamily: display?.cssValues[i] }}>Aa</span>
                  <span className="ds-row-name type-label-sm">{mode}</span>
                  <span className="type-label-sm">
                    {['display', 'body', 'mono'].map(role => String(family(role)?.resolved[i] ?? '')).filter((f, j, all) => all.indexOf(f) === j).join(' · ')}
                  </span>
                </button>
              );
            })}
          </div>
          </Sub>
          <Sub title="Styles">
          <div className="ds-type-list">
            {textStyles.map(s => (
              <Item key={s.name} target={{ kind: 'text', name: s.name }} label={`Text style ${s.name}`} className="ds-type-row">
                <span className="ds-row-name type-label-sm">{labelOf(s.name, 0)}</span>
                <span className="ds-type-sample">
                  <span className={s.className}>{s.name === 'logo' ? <>pj.<span className="ds-muted">pentz</span></> : sampleText(s.name)}</span>
                  <span className="ds-type-meta type-mono-sm">{typeSummary(s, view)}</span>
                </span>
              </Item>
            ))}
          </div>
          </Sub>
        </>
      )}
    </Section>
  );
}

/* Spacing ---------------------------------------------------------------- */

export function SpacingSection({ table }: { table: boolean }) {
  const variables = variablesIn('spacing');
  return (
    <Section id="spacing">
      {table ? <TokenTables variables={variables} /> : (
        <div className="ds-list">
          {variables.map(v => (
            <Item key={v.name} target={{ kind: 'variable', name: v.name }} label={v.name} className="ds-space-row">
              <span className="type-mono-sm">{labelOf(v.name, 1)}</span>
              <MeasureVisual variable={v} />
            </Item>
          ))}
        </div>
      )}
    </Section>
  );
}

/* Layout ----------------------------------------------------------------- */

export function LayoutSection({ table }: { table: boolean }) {
  const { view } = useInspect();
  const variables = variablesIn('layout');
  const widths = variables.filter(v => v.name.startsWith('layout/width/'));
  const layout = collection('Layout');
  const measures = layout.variables.filter(v => !v.name.startsWith('layout/width/'));
  const active = modeIndex(layout, view);
  const widest = Math.max(...widths.map(w => Number(currentValue(w.name, view)) || 0), 1);
  const minWidth = (mode: string) => (mode === 'desktop' ? breakpoints.desktop : mode === 'tablet' ? breakpoints.tablet : 0);
  return (
    <Section id="layout">
      {table ? <TokenTables variables={variables} /> : (
        <>
          <Sub title="By breakpoint">
            <div className="ds-list">
              <div className="ds-measure-row ds-measure-head type-label-sm">
                <span className="ds-row-name">Breakpoint</span>
                {layout.modes.map((mode, i) => (
                  <span key={mode} data-active={i === active ? '' : undefined}>
                    {mode}
                    <span className="type-mono-sm">{minWidth(layout.modeValues[i] ?? '')}+</span>
                  </span>
                ))}
              </div>
              {measures.map(v => (
                <Item key={v.name} target={{ kind: 'variable', name: v.name }} label={v.name} className="ds-measure-row">
                  <span className="ds-row-name type-label-sm">{labelOf(v.name, 1)}</span>
                  {layout.modes.map((mode, i) => (
                    <span key={mode} className="type-mono-sm" data-active={i === active ? '' : undefined}>{String(v.resolved[i] ?? '')}</span>
                  ))}
                </Item>
              ))}
            </div>
          </Sub>
          <Sub title="Max widths">
            <div className="ds-list">
              {widths.map(v => {
                const value = Number(currentValue(v.name, view)) || 0;
                return (
                  <Item key={v.name} target={{ kind: 'variable', name: v.name }} label={v.name} className="ds-width-row">
                    <span className="ds-row-name type-label-sm">{labelOf(v.name, 2)}</span>
                    <span className="ds-width-track"><span className="ds-width-bar" style={{ width: `${(value / widest) * 100}%` }} /></span>
                    <span className="type-mono-sm">{value}</span>
                  </Item>
                );
              })}
            </div>
          </Sub>
        </>
      )}
    </Section>
  );
}

function Sub({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="ds-group">
      <h3 className="type-label-md">{title}</h3>
      {children}
    </div>
  );
}

/* Shape ------------------------------------------------------------------ */

export function ShapeSection({ table }: { table: boolean }) {
  const variables = variablesIn('shape');
  return (
    <Section id="shape">
      {table ? <TokenTables variables={variables} /> : groupBy(variables, 0).map(([kind, vars]) => (
        <Group key={kind} title={labelOf(kind, 0)}>
          {vars.map(v => (
            <Tile key={v.name} name={v.name} label={labelOf(v.name, 1)}>
              <span className="ds-tile-visual"><ShapeVisual variable={v} /></span>
            </Tile>
          ))}
        </Group>
      ))}
    </Section>
  );
}

/* Elevation -------------------------------------------------------------- */

export function ElevationSection({ table }: { table: boolean }) {
  const variables = variablesIn('elevation');
  return (
    <Section id="elevation">
      {table ? (
        <>
          <EffectTable />
          <TokenTables variables={variables} />
        </>
      ) : (
        [...new Set(effectStyles.map(s => s.name.split('/')[0] ?? ''))].map(kind => (
          <Group key={kind} title={labelOf(kind, 0)} layout="wide">
            {effectStyles.filter(s => s.name.split('/')[0] === kind).map(s => (
              <Tile key={s.name} kind="effect" name={s.name} label={labelOf(s.name, 1)}>
                <span className="ds-tile-visual is-tall" data-surface="card"><EffectVisual style={s} /></span>
              </Tile>
            ))}
          </Group>
        ))
      )}
    </Section>
  );
}

/* Motion ----------------------------------------------------------------- */

export function MotionSection({ table }: { table: boolean }) {
  const durations = motion.filter(m => m.group === 'duration');
  const longest = Math.max(...durations.map(m => m.ms ?? 0), 1);
  const timings = motion.filter(m => m.group === 'timing');
  const springs = motion.filter(m => m.group === 'spring');
  return (
    <Section id="motion">
      {table ? <MotionTable /> : (
        <>
          <Sub title="Duration">
            <div className="ds-list">
              {durations.map(m => (
                <Item key={m.name} target={{ kind: 'motion', name: m.name }} label={m.name} className="ds-width-row">
                  <span className="ds-row-name type-label-sm">{labelOf(m.name, 1)}</span>
                  <span className="ds-width-track"><span className="ds-width-bar" style={{ width: `${((m.ms ?? 0) / longest) * 100}%` }} /></span>
                  <span className="type-mono-sm">{m.value}</span>
                </Item>
              ))}
            </div>
          </Sub>
          {timings.length > 0 && (
            <Sub title="Stagger, smoothing and delay">
              <div className="ds-list">
                {timings.map(m => (
                  <Item key={m.name} target={{ kind: 'motion', name: m.name }} label={m.name} className="ds-value-row">
                    <span className="ds-row-name type-label-sm">{labelOf(m.name, 1)}</span>
                    <span className="type-mono-sm">{m.value}</span>
                  </Item>
                ))}
              </div>
            </Sub>
          )}
          <Group title="Easing">
            {motion.filter(m => m.curve).map(m => (
              <Tile key={m.name} kind="motion" name={m.name} label={labelOf(m.name, 1)}>
                <span className="ds-tile-visual">{m.curve && <EasingVisual curve={m.curve} />}</span>
              </Tile>
            ))}
          </Group>
          {springs.length > 0 && (
            <Sub title="Spring">
              <div className="ds-list">
                {springs.map(m => (
                  <Item key={m.name} target={{ kind: 'motion', name: m.name }} label={m.name} className="ds-value-row">
                    <span className="ds-row-name type-label-sm">{labelOf(m.name, 1)}</span>
                    <span className="type-mono-sm">{m.value}</span>
                  </Item>
                ))}
              </div>
            </Sub>
          )}
        </>
      )}
    </Section>
  );
}

/* Primitives ------------------------------------------------------------- */

export function PrimitivesSection({ table }: { table: boolean }) {
  const variables = variablesIn('primitives');
  return (
    <Section id="primitives">
      {table ? <TokenTables variables={variables} /> : groupBy(variables, 0).map(([hue, vars]) => (
        <Group key={hue} title={labelOf(hue, 0)} layout="ramp">
          {vars.map(v => (
            <Tile key={v.name} name={v.name} label={v.name.split('/').pop() ?? v.name}>
              <span className="ds-sample is-fill" style={{ background: `var(${v.css})` }} />
            </Tile>
          ))}
        </Group>
      ))}
    </Section>
  );
}

export function OtherSection() {
  const variables = variablesIn('other');
  if (!variables.length) return null;
  return <Section id="other"><TokenTables variables={variables} /></Section>;
}

/* Tables ---------------------------------------------------------------- */

/**
 * Every variable in full, one table per Figma collection, rows in the order given.
 * A section's only table drops its caption from view, since the heading says it.
 */
function TokenTables({ variables }: { variables: readonly Variable[] }) {
  const { view, inspect } = useInspect();
  return (
    <>
      {collections.map(c => {
        const rows = variables.filter(v => c.variables.includes(v));
        if (!rows.length) return null;
        const active = modeIndex(c, view);
        return (
          <div key={c.name} className="ds-table-wrap">
            <table className="ds-table">
              <caption className="type-label-sm">{c.name}</caption>
              <thead className="type-label-sm">
                <tr>
                  <th scope="col">Token</th>
                  {c.modes.map((mode, i) => <th key={mode} scope="col" data-active={c.modes.length > 1 && i === active ? '' : undefined}>{mode}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map(v => (
                  <tr key={v.name}>
                    <th scope="row">
                      <button type="button" className="ds-link type-label-md" onClick={e => inspect({ kind: 'variable', name: v.name }, e.currentTarget)}>{v.name}</button>
                      <code className="type-mono-sm">var({v.css})</code>
                      {v.description && <span className="type-label-sm">{v.description}</span>}
                    </th>
                    {c.modes.map((mode, i) => (
                      <td key={mode} className="type-mono-sm" data-active={c.modes.length > 1 && i === active ? '' : undefined}>
                        {v.type === 'color' && <span className="ds-dot" style={{ background: String(v.resolved[i]) }} />}
                        {formatValue(v, i)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </>
  );
}

function TypeTable() {
  const { view, inspect } = useInspect();
  return (
    <div className="ds-table-wrap">
      <table className="ds-table">
        <caption className="type-label-sm">Text styles</caption>
        <thead className="type-label-sm"><tr><th scope="col">Style</th><th scope="col">Class</th><th scope="col">Current typeface</th></tr></thead>
        <tbody>
          {textStyles.map(s => (
            <tr key={s.name}>
              <th scope="row">
                <button type="button" className="ds-link type-label-md" onClick={e => inspect({ kind: 'text', name: s.name }, e.currentTarget)}>{s.name}</button>
                {s.description && <span className="type-label-sm">{s.description}</span>}
              </th>
              <td className="type-mono-sm">.{s.className}</td>
              <td className="type-mono-sm">{typeSummary(s, view)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EffectTable() {
  const { inspect } = useInspect();
  return (
    <div className="ds-table-wrap">
      <table className="ds-table">
        <caption className="type-label-sm">Effect styles</caption>
        <thead className="type-label-sm"><tr><th scope="col">Style</th><th scope="col">CSS</th><th scope="col">Layers</th></tr></thead>
        <tbody>
          {effectStyles.map(s => (
            <tr key={s.name}>
              <th scope="row">
                <button type="button" className="ds-link type-label-md" onClick={e => inspect({ kind: 'effect', name: s.name }, e.currentTarget)}>{s.name}</button>
                {s.description && <span className="type-label-sm">{s.description}</span>}
              </th>
              <td className="type-mono-sm">var({s.css})</td>
              <td className="type-mono-sm">{s.effects.length}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MotionTable() {
  const { inspect } = useInspect();
  return (
    <div className="ds-table-wrap">
      <table className="ds-table">
        <caption className="type-label-sm">Motion</caption>
        <thead className="type-label-sm"><tr><th scope="col">Token</th><th scope="col">Value</th></tr></thead>
        <tbody>
          {motion.map(m => (
            <tr key={m.name}>
              <th scope="row">
                <button type="button" className="ds-link type-label-md" onClick={e => inspect({ kind: 'motion', name: m.name }, e.currentTarget)}>{m.name}</button>
                <code className="type-mono-sm">{m.css ? `var(${m.css})` : m.code}</code>
                <span className="type-label-sm">{m.description}</span>
              </th>
              <td className="type-mono-sm">{m.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function rank(order: string[], key: string) {
  const i = order.indexOf(key);
  return i === -1 ? order.length : i;
}
