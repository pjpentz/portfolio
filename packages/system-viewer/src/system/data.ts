import { motionTokens, tokens, type Spring } from '@portfolio/tokens';
import { manifest } from '@portfolio/ui/manifest';

/**
 * Typed views of @portfolio/tokens for the design system page, plus the lookups
 * it needs. Nothing here holds a token value; it all comes from Figma.
 */

export type Value = string | number | boolean;
export type Variable = { name: string; css: string; type: string; description: string; values: readonly Value[]; cssValues: readonly string[]; resolved: readonly Value[] };
export type Collection = { name: string; modes: readonly string[]; attribute: string | null; modeValues: readonly string[]; variables: readonly Variable[] };
export type TextStyle = { name: string; description: string; family: string; style: string; size: number; lineHeight: number | string; tracking: number | string; bound: Readonly<Record<string, string>>; className: string };
export type Effect = { inset: boolean; x: number; y: number; blur: number; spread: number; color: string; bound: Readonly<Record<string, string>> };
export type EffectStyle = { name: string; description: string; css: string; effects: readonly Effect[] };
export type Change = { kind: 'variable' | 'text' | 'effect'; name: string; change: 'added' | 'changed' | 'removed'; detail: string };
/**
 * Something on the page that can be hovered and inspected: a token, or a
 * component, whose tile also names its variant and the code that draws it.
 */
export type Target = { kind: Change['kind'] | 'motion' | 'component'; name: string; variant?: string; code?: string };

export const collections: readonly Collection[] = tokens.collections;
export const textStyles: readonly TextStyle[] = tokens.textStyles;
export const effectStyles: readonly EffectStyle[] = tokens.effectStyles;
export const lastSync: { date: string; changes: readonly Change[] } | null = tokens.lastSync;
export const breakpoints = tokens.breakpoints;
export const figmaUrl = tokens.figmaFile ? `https://www.figma.com/design/${tokens.figmaFile}` : null;

const empty: Collection = { name: '', modes: [], attribute: null, modeValues: [], variables: [] };
export const collection = (name: string) => collections.find(c => c.name === name) ?? empty;

const byName = new Map(collections.flatMap(c => c.variables.map(v => [v.name, { variable: v, collection: c }] as const)));
export const findVariable = (name: string) => byName.get(name);
export const findText = (name: string) => textStyles.find(s => s.name === name);
export const findEffect = (name: string) => effectStyles.find(s => s.name === name);

/**
 * The components the page shows: what pages reuse, and the interaction states
 * they share. Site patterns, content blocks and internal pieces are left to the
 * site itself (Patrick, October 10, 2026); the manifest still lists them all.
 */
export const COMPONENT_SECTIONS = ['States', 'Controls', 'Navigation', 'Icons'] as const;

/** The page sections, in reading order, grouped the way the navigation shows them. */
export const SECTIONS: readonly { id: string; title: string; group: string }[] = [
  { id: 'color', title: 'Color', group: 'Foundations' },
  { id: 'typography', title: 'Typography', group: 'Foundations' },
  { id: 'spacing', title: 'Spacing', group: 'Foundations' },
  { id: 'layout', title: 'Layout', group: 'Foundations' },
  { id: 'shape', title: 'Shape', group: 'Foundations' },
  { id: 'elevation', title: 'Elevation', group: 'Foundations' },
  { id: 'motion', title: 'Motion', group: 'Foundations' },
  ...COMPONENT_SECTIONS.map(title => ({ id: componentSectionId(title), title, group: 'Components' })),
  { id: 'primitives', title: 'Primitives', group: 'Reference' },
];

const metas = manifest.flatMap(group => group.components);
/** A component's own description, from its name.meta.ts. */
export const findComponent = (name: string) => metas.find(m => m.name === name);
export type SectionId = string;
export function componentSectionId(title: string) {
  return `components-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
}

/** Which section shows a variable. Anything new from Figma that fits nowhere lands in 'other'. */
export function sectionOf(name: string): SectionId {
  if (/^color\/(surface|text|border|icon|focus|inspect)\//.test(name)) return 'color';
  if (/^(color\/shadow|shadow)\//.test(name)) return 'elevation';
  if (/^(font|type)\//.test(name) || byName.get(name)?.collection.name === 'Typeface') return 'typography';
  if (/^space\//.test(name)) return 'spacing';
  if (/^layout\//.test(name)) return 'layout';
  if (/^(radius|stroke|size)\//.test(name)) return 'shape';
  const hit = byName.get(name);
  if (hit?.collection.name === 'Primitives' && hit.variable.type === 'color') return 'primitives';
  return 'other';
}
export const variablesIn = (section: SectionId) => collections.flatMap(c => c.variables.filter(v => sectionOf(v.name) === section));

/**
 * Motion tokens, written in code rather than Figma (packages/tokens/src/motion.ts).
 * The page shows the ones the site uses: "Lab" tokens tune a dev-only lab, and the
 * headline's string tuning belongs to that one simulation. Durations marked with a
 * `timing`, staggers, time constants and waits, are listed apart from the scale. CSS names
 * follow tools/tokens.ts: --motion-<group>-<name>. Springs exist only for Motion in code.
 */
export type MotionToken = {
  name: string;
  group: 'duration' | 'timing' | 'easing' | 'spring';
  description: string;
  value: string;
  css: string | null;
  code: string;
  ms?: number;
  curve?: readonly [number, number, number, number];
};
const shipped = <T extends { description: string }>(group: Record<string, T>) => Object.entries(group).filter(([, t]) => !t.description.startsWith('Lab:'));
const durations = shipped(motionTokens.duration).toSorted(([, a], [, b]) => a.value - b.value).map(([key, token]) => ({
  name: `duration/${key}`, group: 'timing' in token ? 'timing' as const : 'duration' as const, description: token.description,
  value: `${token.value}ms`, css: `--motion-duration-${key}`, code: `seconds('${key}')`, ms: token.value,
}));
export const motion: readonly MotionToken[] = [
  ...durations.filter(m => m.group === 'duration'),
  ...durations.filter(m => m.group === 'timing'),
  ...shipped(motionTokens.easing).map(([key, { value, description }]) => (
    { name: `easing/${key}`, group: 'easing' as const, description, value: `cubic-bezier(${value.join(', ')})`, css: `--motion-easing-${key}`, code: `motionTokens.easing.${key}.value`, curve: value }
  )),
  ...shipped<Spring>(motionTokens.spring).map(([key, { value, description }]) => (
    {
      name: `spring/${key}`, group: 'spring' as const, description, css: null, code: `spring('${key}')`,
      value: 'visualDuration' in value ? `${value.visualDuration}s, bounce ${value.bounce}` : `stiffness ${value.stiffness}, damping ${value.damping}, mass ${value.mass}`,
    }
  )),
];
export const findMotion = (name: string) => motion.find(m => m.name === name);

/** Variables grouped by the path segment after the first: color/text/primary → text. */
export function groupBy(variables: readonly Variable[], depth = 1) {
  const map = new Map<string, Variable[]>();
  for (const v of variables) {
    const key = v.name.split('/')[depth] ?? '';
    map.set(key, [...(map.get(key) ?? []), v]);
  }
  return [...map];
}

/** A readable name: color/text/muted → Muted, layout/header/padding-start → Header padding start, duration/letterLeave → Letter leave. */
export function labelOf(name: string, skip = 1) {
  const words = name.split('/').slice(skip).join(' ').replace(/-/g, ' ').replace(/([a-z])([A-Z])/g, (_, a: string, b: string) => `${a} ${b.toLowerCase()}`);
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export const aliasOf = (value: Value | undefined) => (typeof value === 'string' ? /^\{(.+)\}$/.exec(value)?.[1] : undefined);

/** The value as Patrick would say it: "gray/600 → #6a6e72", "space/24 → 24px", "-0.04em (-1.44px)". */
export function formatValue(v: Variable, index: number) {
  const resolved = v.resolved[index] ?? v.resolved[0];
  const css = v.cssValues[index] ?? v.cssValues[0] ?? '';
  let shown = typeof resolved === 'number' ? `${resolved}px` : String(resolved ?? '');
  if (v.name.endsWith('/tracking')) shown = `${css} (${resolved}px)`;
  else if (/^font\/.+\/style$/.test(v.name)) shown = `${resolved} · ${css}`;
  const alias = aliasOf(v.values[index] ?? v.values[0]);
  return alias ? `${alias} → ${shown}` : shown;
}

/** A value as two parts: what it is, and the variable it comes from. */
export function valueParts(v: Variable, index: number) {
  const resolved = v.resolved[index] ?? v.resolved[0];
  const css = v.cssValues[index] ?? v.cssValues[0] ?? '';
  let value = typeof resolved === 'number' ? `${resolved}px` : String(resolved ?? '');
  if (v.name.endsWith('/tracking')) value = `${css} (${resolved}px)`;
  else if (/^font\/.+\/style$/.test(v.name)) value = `${resolved} · ${css}`;
  return { value, alias: aliasOf(v.values[index] ?? v.values[0]) };
}

/** The last path segment as a title, and the rest as context: color/text/muted → Muted, Color · Text. */
export function titleOf(name: string) {
  const parts = name.split('/');
  const last = parts.pop() ?? name;
  return { title: labelOf(last, 0), context: parts.map(p => labelOf(p, 0)) };
}

/** Which variables point at this one, and in which modes. */
export function usedBy(name: string) {
  const variables = collections.flatMap(c => c.variables.flatMap(v => {
    const modes = c.modes.filter((_, i) => aliasOf(v.values[i]) === name);
    return modes.length ? [{ kind: 'variable' as const, name: v.name, modes: modes.length === c.modes.length ? [] : modes }] : [];
  }));
  const texts = textStyles.filter(s => Object.values(s.bound).includes(name)).map(s => ({ kind: 'text' as const, name: s.name, modes: [] }));
  const effects = effectStyles.filter(s => s.effects.some(e => Object.values(e.bound).includes(name))).map(s => ({ kind: 'effect' as const, name: s.name, modes: [] }));
  return [...variables, ...texts, ...effects];
}

export const changeFor = (target: Target) => lastSync?.changes.find(c => c.kind === target.kind && c.name === target.name);

/** Index of the mode a collection is showing, given the page's view. */
export type View = { theme: string; typeface: string; device: string };
export function modeIndex(c: Collection, view: View) {
  const value = c.name === 'Color' ? view.theme : c.name === 'Typeface' ? view.typeface : c.name === 'Layout' ? view.device : c.modeValues[0];
  return Math.max(0, c.modeValues.indexOf(value ?? ''));
}
export function currentValue(name: string, view: View): Value | undefined {
  const hit = byName.get(name);
  return hit ? hit.variable.resolved[modeIndex(hit.collection, view)] : undefined;
}

export const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(' ') || undefined;

export function formatDate(date: string) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y ?? 0, (m ?? 1) - 1, d ?? 1).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}
