// Design tokens from the Figma snapshot. Run with Node 22+.
//
//   node tools/tokens.ts               regenerate from packages/tokens/figma.json
//   node tools/tokens.ts <export.json> save a fresh Figma export as figma.json first,
//                                      and record what changed in last-sync.json
//   node tools/tokens.ts --check       fail if the generated files are out of date
//
// Figma is the source. figma.json is what figma-export.js returned (see the
// sync-tokens skill); tokens.css and tokens.ts are generated from it and never
// edited by hand. What Figma cannot know lives here: which CSS selector or
// media query each mode maps to, font fallbacks, and units. Motion tokens are
// not in Figma; they come from packages/tokens/src/motion.ts.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { motionTokens } from '../packages/tokens/src/motion.ts';

type Value = string | number | boolean;
type Variable = { name: string; type: 'color' | 'float' | 'string' | 'boolean'; code: string | null; description: string; values: Value[] };
type Collection = { name: string; modes: string[]; variables: Variable[] };
type Bound = Record<string, string>;
type TextStyle = { name: string; description: string; family: string; style: string; size: number; lineHeight: number | string; tracking: number | string; bound: Bound };
type Effect = { inset: boolean; x: number; y: number; blur: number; spread: number; color: string; bound: Bound };
type EffectStyle = { name: string; description: string; effects: Effect[] };
export type Snapshot = { file: string | null; collections: Collection[]; textStyles: TextStyle[]; effectStyles: EffectStyle[] };
type Change = { kind: 'variable' | 'text' | 'effect'; name: string; change: 'added' | 'changed' | 'removed'; detail: string };
export type LastSync = { date: string; changes: Change[] };

/** How each Figma collection's modes reach the page. The first listed mode is the default on :root. */
type ModeMap = { attribute: string | null; modes: Record<string, { value: string; media?: string }> };
const MODES: Record<string, ModeMap> = {
  Primitives: { attribute: null, modes: { Value: { value: 'value' } } },
  Color: { attribute: 'data-theme', modes: { Light: { value: 'light' }, Dark: { value: 'dark', media: '(prefers-color-scheme: dark)' } } },
  Typeface: { attribute: 'data-typeface', modes: { Functional: { value: 'functional' }, Technical: { value: 'technical' }, Editorial: { value: 'editorial' } } },
  // Mobile first: mobile < 640, tablet 640–1023, desktop ≥ 1024.
  Layout: { attribute: 'data-layout', modes: { Mobile: { value: 'mobile' }, Tablet: { value: 'tablet', media: '(min-width: 640px)' }, Desktop: { value: 'desktop', media: '(min-width: 1024px)' } } },
};
const BREAKPOINTS = { tablet: 640, desktop: 1024 };

// After the Figma family: the web font from @portfolio/tokens/fonts.css, then system fonts.
const FALLBACKS: Record<string, string> = {
  Inter: "'Inter Variable', ui-sans-serif, system-ui, sans-serif",
  'Inter Display': "'InterDisplay', 'Inter Variable', ui-sans-serif, system-ui, sans-serif",
  'JetBrains Mono': "'JetBrains Mono Variable', ui-monospace, monospace",
  Geist: "'Geist Variable', ui-sans-serif, system-ui, sans-serif",
  'Geist Mono': "'Geist Mono Variable', ui-monospace, monospace",
  'Geist Serif': 'ui-serif, Georgia, serif',
};
const WEIGHTS: Record<string, number> = { Thin: 100, 'Extra Light': 200, Light: 300, Regular: 400, Medium: 500, 'Semi Bold': 600, Bold: 700, 'Extra Bold': 800, Black: 900 };

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'packages/tokens');
const paths = { snapshot: join(dir, 'figma.json'), lastSync: join(dir, 'last-sync.json'), css: join(dir, 'src/tokens.css'), ts: join(dir, 'src/tokens.ts') };

function run() {
  const args = process.argv.slice(2);
  const check = args.includes('--check');
  const input = args.find(a => !a.startsWith('--'));

  const warnings: string[] = [];
  const snapshot = parse(readFileSync(input ? resolve(input) : paths.snapshot, 'utf8'));

  // A sync records what it changed against the previous snapshot; a plain regenerate keeps the last record.
  const previous = read(paths.snapshot);
  const lastSync: LastSync | null = input && !check && previous
    ? { date: localDate(), changes: diff(parse(previous), snapshot) }
    : JSON.parse(read(paths.lastSync) ?? 'null') as LastSync | null;
  const generated = generate(snapshot, lastSync, warnings);
  const outputs: Record<string, string> = {
    [paths.snapshot]: `${JSON.stringify(snapshot, null, 2)}\n`,
    ...(lastSync ? { [paths.lastSync]: `${JSON.stringify(lastSync, null, 2)}\n` } : {}),
    [paths.css]: generated.css,
    [paths.ts]: generated.ts,
  };

  if (check) {
    const stale = Object.entries(outputs).filter(([path, text]) => read(path) !== text).map(([path]) => path);
    if (stale.length) {
      console.error(`Tokens are out of date: ${stale.map(p => p.slice(root.length + 1)).join(', ')}. Run pnpm tokens.`);
      process.exit(1);
    }
  } else {
    for (const [path, text] of Object.entries(outputs)) writeFileSync(path, text);
    const count = snapshot.collections.reduce((n, c) => n + c.variables.length, 0);
    console.log(`${count} variables, ${snapshot.textStyles.length} text styles, ${snapshot.effectStyles.length} effect styles → packages/tokens/src`);
    if (input && lastSync) console.log(lastSync.changes.length ? lastSync.changes.map(c => `  ${c.change} ${c.name}: ${c.detail}`).join('\n') : '  no changes since the last sync');
  }
  for (const w of new Set(warnings)) console.warn(`warning: ${w}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run();

function localDate() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function read(path: string) {
  try { return readFileSync(path, 'utf8'); } catch { return null; }
}

export function parse(text: string): Snapshot {
  const data: unknown = JSON.parse(text);
  const object = (value: unknown, path: string): Record<string, unknown> => {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error(`${path}: expected an object`);
    return value as Record<string, unknown>;
  };
  const array = (value: unknown, path: string): unknown[] => {
    if (!Array.isArray(value)) throw new Error(`${path}: expected an array`);
    return value;
  };
  const string = (value: unknown, path: string) => {
    if (typeof value !== 'string') throw new Error(`${path}: expected a string`);
  };
  const number = (value: unknown, path: string) => {
    if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`${path}: expected a finite number`);
  };
  const unique = (values: unknown[], path: string) => {
    if (new Set(values).size !== values.length) throw new Error(`${path}: duplicate names`);
  };
  const named = (value: unknown, path: string) => {
    const entry = object(value, path);
    string(entry.name, `${path}.name`);
    if (!entry.name) throw new Error(`${path}.name: must not be empty`);
    string(entry.description, `${path}.description`);
    return entry;
  };
  const bound = (value: unknown, path: string) => {
    for (const [key, name] of Object.entries(object(value, path))) string(name, `${path}.${key}`);
  };
  const color = (value: unknown, path: string) => {
    if (typeof value !== 'string' || !/^#[a-f\d]{6}(?:[a-f\d]{2})?$/i.test(value)) throw new Error(`${path}: expected a hex color`);
  };
  const metric = (value: unknown, path: string, auto = false) => {
    if (typeof value === 'number') number(value, path);
    else if (!(auto && value === 'auto') && !(typeof value === 'string' && /^-?\d+(?:\.\d+)?%$/.test(value))) throw new Error(`${path}: expected pixels${auto ? ', auto' : ''} or a percentage`);
  };
  const snapshot = object(data, 'snapshot');
  if (snapshot.file !== null) string(snapshot.file, 'snapshot.file');
  const collections = array(snapshot.collections, 'collections');
  const names: unknown[] = [];
  collections.forEach((value, i) => {
    const path = `collections[${i}]`;
    const c = object(value, path);
    string(c.name, `${path}.name`);
    const modes = array(c.modes, `${path}.modes`);
    if (!modes.length) throw new Error(`${path}.modes: must not be empty`);
    modes.forEach((m, j) => { string(m, `${path}.modes[${j}]`); if (!m) throw new Error(`${path}.modes[${j}]: must not be empty`); });
    unique(modes, `${path}.modes`);
    array(c.variables, `${path}.variables`).forEach((value, j) => {
      const path = `collections[${i}].variables[${j}]`;
      const v = named(value, path);
      names.push(v.name);
      if (v.code !== null) string(v.code, `${path}.code`);
      if (!['color', 'float', 'string', 'boolean'].includes(String(v.type))) throw new Error(`${path}.type: unknown variable type`);
      const values = array(v.values, `${path}.values`);
      if (values.length !== modes.length) throw new Error(`${path}.values: expected one value per mode`);
      values.forEach((value, k) => {
        const at = `${path}.values[${k}]`;
        if (typeof value === 'string' && /^\{(.+)\}$/.test(value)) return;
        if (v.type === 'color') color(value, at);
        else if (v.type === 'float') number(value, at);
        else if (v.type === 'string') string(value, at);
        else if (typeof value !== 'boolean') throw new Error(`${at}: expected a boolean`);
      });
    });
  });
  unique(collections.map(c => object(c, 'collection').name), 'collections');
  unique(names, 'variables');
  const texts = array(snapshot.textStyles, 'textStyles');
  texts.forEach((value, i) => {
    const path = `textStyles[${i}]`;
    const s = named(value, path);
    string(s.family, `${path}.family`);
    string(s.style, `${path}.style`);
    number(s.size, `${path}.size`);
    if (Number(s.size) <= 0) throw new Error(`${path}.size: must be positive`);
    metric(s.lineHeight, `${path}.lineHeight`, true);
    metric(s.tracking, `${path}.tracking`);
    bound(s.bound, `${path}.bound`);
  });
  unique(texts.map(s => object(s, 'text style').name), 'textStyles');
  const effects = array(snapshot.effectStyles, 'effectStyles');
  effects.forEach((value, i) => {
    const path = `effectStyles[${i}]`;
    const s = named(value, path);
    array(s.effects, `${path}.effects`).forEach((value, j) => {
      const path = `effectStyles[${i}].effects[${j}]`;
      const e = object(value, path);
      if (typeof e.inset !== 'boolean') throw new Error(`${path}.inset: expected a boolean`);
      for (const key of ['x', 'y', 'blur', 'spread']) number(e[key], `${path}.${key}`);
      if (Number(e.blur) < 0) throw new Error(`${path}.blur: must not be negative`);
      color(e.color, `${path}.color`);
      bound(e.bound, `${path}.bound`);
    });
  });
  unique(effects.map(s => object(s, 'effect style').name), 'effectStyles');
  return data as Snapshot;
}

/** What changed between two snapshots, in words Patrick can read. */
export function diff(before: Snapshot, after: Snapshot): Change[] {
  const changes: Change[] = [];
  const compare = <T extends { name: string }>(kind: Change['kind'], a: T[], b: T[], describe: (x: T, y: T) => string[]) => {
    const old = new Map(a.map(x => [x.name, x]));
    const next = new Map(b.map(x => [x.name, x]));
    for (const [name, y] of next) {
      const x = old.get(name);
      if (!x) changes.push({ kind, name, change: 'added', detail: 'new' });
      else if (JSON.stringify(x) !== JSON.stringify(y)) changes.push({ kind, name, change: 'changed', detail: describe(x, y).join('; ') || 'updated' });
    }
    for (const name of old.keys()) if (!next.has(name)) changes.push({ kind, name, change: 'removed', detail: 'removed' });
  };
  const show = (v: unknown) => (v === null || v === undefined || v === '' ? 'none' : String(v));
  const modesOf = new Map(after.collections.flatMap(c => c.variables.map(v => [v.name, c.modes] as const)));
  compare('variable', before.collections.flatMap(c => c.variables), after.collections.flatMap(c => c.variables), (x, y) => {
    const out: string[] = [];
    const modes = modesOf.get(y.name) ?? [];
    y.values.forEach((value, i) => {
      if (value !== x.values[i]) out.push(`${modes.length > 1 ? `${modes[i]} ` : ''}${show(x.values[i])} → ${show(value)}`);
    });
    if (x.code !== y.code) out.push(`code name ${show(x.code)} → ${show(y.code)}`);
    if (x.description !== y.description) out.push('description updated');
    if (x.type !== y.type) out.push(`type ${x.type} → ${y.type}`);
    return out;
  });
  compare('text', before.textStyles, after.textStyles, (x, y) => {
    const keys = ['family', 'style', 'size', 'lineHeight', 'tracking'] as const;
    const out = keys.filter(k => x[k] !== y[k]).map(k => `${k} ${show(x[k])} → ${show(y[k])}`);
    if (JSON.stringify(x.bound) !== JSON.stringify(y.bound)) out.push('variables updated');
    if (x.description !== y.description) out.push('description updated');
    return out;
  });
  compare('effect', before.effectStyles, after.effectStyles, (x, y) => {
    const out: string[] = [];
    if (JSON.stringify(x.effects) !== JSON.stringify(y.effects)) out.push('layers updated');
    if (x.description !== y.description) out.push('description updated');
    return out;
  });
  return changes;
}

export function generate({ file, collections, textStyles, effectStyles }: Snapshot, lastSync: LastSync | null, warnings: string[] = []) {
  const byName = new Map<string, { variable: Variable; collection: Collection }>();
  for (const collection of collections) for (const variable of collection.variables) byName.set(variable.name, { variable, collection });

  const kebab = (path: string) => path.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const cssName = (v: Variable) => {
    const fromFigma = /^var\((--[\w-]+)\)$/.exec(v.code ?? '')?.[1];
    const fromPath = `--${kebab(v.name)}`;
    if (!fromFigma) warnings.push(`${v.name} has no WEB code syntax in Figma; using ${fromPath}`);
    else if (fromFigma !== fromPath) warnings.push(`${v.name} code syntax ${fromFigma} does not match its path (${fromPath})`);
    return fromFigma ?? fromPath;
  };
  // Different Figma paths can normalize to the same CSS name. Never silently overwrite one.
  const identifiers = new Map<string, string>();
  const register = (identifier: string, name: string) => {
    const previous = identifiers.get(identifier);
    if (previous) throw new Error(`Duplicate generated identifier ${identifier}: ${previous} and ${name}`);
    identifiers.set(identifier, name);
  };
  for (const { variable } of byName.values()) register(cssName(variable), variable.name);
  for (const style of effectStyles) register(`--${kebab(style.name)}`, style.name);
  for (const style of textStyles) register(`.type-${kebab(style.name)}`, style.name);
  const lookup = (name: string) => {
    const hit = byName.get(name);
    if (!hit) throw new Error(`Unknown variable ${name}`);
    return hit;
  };
  const aliasOf = (value: Value) => (typeof value === 'string' ? /^\{(.+)\}$/.exec(value)?.[1] : undefined);
  const modeIndex = (c: Collection, mode: string) => Math.max(0, c.modes.indexOf(mode));

  /** The final value, following aliases. An alias into another collection resolves in that collection's default mode. */
  const resolveValue = (v: Variable, index: number, chain: string[] = []): Value => {
    const key = `${v.name}[${index}]`;
    if (chain.includes(key)) throw new Error(`Circular token alias: ${[...chain, key].join(' → ')}`);
    const value = v.values[index] ?? v.values[0] ?? '';
    const alias = aliasOf(value);
    if (!alias) return value;
    const target = lookup(alias);
    if (target.variable.type !== v.type) throw new Error(`Token alias ${v.name} (${v.type}) points to ${alias} (${target.variable.type})`);
    return resolveValue(target.variable, target.collection === lookup(v.name).collection ? index : 0, [...chain, key]);
  };

  const cssValue = (v: Variable, index: number): string => {
    const value = v.values[index] ?? v.values[0] ?? '';
    const alias = aliasOf(value);
    if (alias) return `var(${cssName(lookup(alias).variable)})`;
    if (v.type === 'float' && typeof value === 'number') {
      // Figma tracking is px; code uses em so it scales with the size beside it.
      if (v.name.endsWith('/tracking')) {
        const size = resolveValue(lookup(v.name.replace(/tracking$/, 'size')).variable, index);
        return typeof size === 'number' && size ? em(value / size) : `${value}px`;
      }
      return `${value}px`;
    }
    if (v.type === 'string' && typeof value === 'string') {
      if (/^font\/.+\/family$/.test(v.name)) return fontStack(value, warnings);
      if (/^font\/.+\/style$/.test(v.name)) return String(weight(value, warnings));
      return JSON.stringify(value);
    }
    if (typeof value === 'boolean') return value ? '1' : '0';
    return String(value);
  };

  const declarations = (c: Collection, mode: string, indent = '  ') =>
    c.variables.map(v => `${indent}${cssName(v)}: ${cssValue(v, modeIndex(c, mode))};`).join('\n');

  // Composite values made of other variables (shadows) must be declared wherever
  // those variables can change, or a nested [data-theme] would inherit the root's.
  const scopes = [':root', ...Object.values(MODES).flatMap(m => (m.attribute ? [`[${m.attribute}]`] : []))].join(', ');

  const css: string[] = [
    '/* Generated by tools/tokens.ts from packages/tokens/figma.json and src/motion.ts. Do not edit.',
    '   Change the variable in Figma, then run the sync-tokens skill. Motion is edited in src/motion.ts. */',
  ];
  for (const c of collections) {
    const map = MODES[c.name];
    if (!map) {
      warnings.push(`collection ${c.name} has no entry in MODES (tools/tokens.ts); only its first mode is used`);
      css.push('', `/* ${c.name} */`, `:root {\n${declarations(c, c.modes[0] ?? '')}\n}`);
      continue;
    }
    for (const mode of c.modes) if (!map.modes[mode]) warnings.push(`mode ${c.name}/${mode} has no entry in MODES (tools/tokens.ts)`);
    const [first, ...rest] = Object.keys(map.modes);
    css.push('', `/* ${c.name}: ${c.modes.join(', ')} */`, `:root {\n${declarations(c, first ?? '')}\n}`);
    for (const mode of rest) {
      const media = map.modes[mode]?.media;
      if (media) css.push(`@media ${media} {\n  :root {\n${declarations(c, mode, '    ')}\n  }\n}`);
    }
    if (map.attribute && c.modes.length > 1) {
      for (const [mode, { value }] of Object.entries(map.modes)) css.push(`[${map.attribute}='${value}'] {\n${declarations(c, mode)}\n}`);
    }
  }

  const boundVar = (bound: Bound, key: string) => (bound[key] ? `var(${cssName(lookup(bound[key]).variable)})` : null);
  // Figma paints later effects on top; CSS paints the first shadow on top.
  const shadows = effectStyles.map(s => {
    const layers = [...s.effects].reverse().map(e => [
      e.inset ? 'inset' : '',
      boundVar(e.bound, 'offsetX') ?? `${e.x}px`,
      boundVar(e.bound, 'offsetY') ?? `${e.y}px`,
      boundVar(e.bound, 'radius') ?? `${e.blur}px`,
      boundVar(e.bound, 'spread') ?? `${e.spread}px`,
      boundVar(e.bound, 'color') ?? e.color,
    ].filter(Boolean).join(' '));
    return { name: s.name, css: `--${kebab(s.name)}`, value: layers.join(',\n    ') || 'none' };
  });
  css.push('', '/* Effect styles */', `${scopes} {\n${shadows.map(s => `  ${s.css}:\n    ${s.value};`).join('\n')}\n}`);

  const typeClasses = textStyles.map(s => {
    const name = `type-${kebab(s.name)}`;
    const literalTracking = typeof s.tracking === 'number' ? (s.tracking ? em(s.tracking / s.size) : '0') : em(parseFloat(s.tracking) / 100);
    const literalLineHeight = typeof s.lineHeight === 'number' ? `${s.lineHeight}px` : s.lineHeight === 'auto' ? 'normal' : s.lineHeight;
    const rules = [
      ['font-family', boundVar(s.bound, 'fontFamily') ?? fontStack(s.family, warnings)],
      ['font-weight', boundVar(s.bound, 'fontStyle') ?? String(weight(s.style, warnings))],
      ['font-size', boundVar(s.bound, 'fontSize') ?? `${s.size}px`],
      ['line-height', boundVar(s.bound, 'lineHeight') ?? literalLineHeight],
      ['letter-spacing', boundVar(s.bound, 'letterSpacing') ?? literalTracking],
    ];
    return { name: s.name, className: name, css: `.${name} {\n${rules.map(([k, v]) => `  ${k}: ${v};`).join('\n')}\n}` };
  });
  css.push('', '/* Text styles */', ...typeClasses.map(t => t.css));
  css.push('', motionCss(), '');

  const data = {
    figmaFile: file,
    lastSync,
    breakpoints: BREAKPOINTS,
    collections: collections.map(c => ({
      name: c.name,
      modes: c.modes,
      attribute: MODES[c.name]?.attribute ?? null,
      modeValues: c.modes.map(m => MODES[c.name]?.modes[m]?.value ?? kebab(m)),
      variables: c.variables.map(v => ({
        name: v.name,
        css: cssName(v),
        type: v.type,
        description: v.description,
        values: v.values,
        cssValues: c.modes.map((_, i) => cssValue(v, i)),
        resolved: c.modes.map((_, i) => resolveValue(v, i)),
      })),
    })),
    textStyles: textStyles.map((s, i) => ({ ...s, className: typeClasses[i]?.className ?? '' })),
    effectStyles: effectStyles.map((s, i) => ({ ...s, css: shadows[i]?.css ?? '' })),
  };
  const ts = [
    '// Generated by tools/tokens.ts from packages/tokens/figma.json. Do not edit.',
    '// Change the variable in Figma, then run the sync-tokens skill.',
    '',
    `export const tokens = ${JSON.stringify(data, null, 2)} as const;`,
    '',
    'export type Collection = (typeof tokens.collections)[number];',
    'export type Token = Collection[\'variables\'][number];',
    'export type TokenName = Token[\'name\'];',
    'export type TextStyle = (typeof tokens.textStyles)[number];',
    'export type EffectStyle = (typeof tokens.effectStyles)[number];',
    '',
    '/** `var(--…)` for a Figma variable path, for inline styles: cssVar(\'color/text/primary\'). */',
    'export function cssVar(name: TokenName): string {',
    '  for (const collection of tokens.collections) for (const token of collection.variables) if (token.name === name) return `var(${token.css})`;',
    '  throw new Error(`Unknown token ${name}`);',
    '}',
    '',
  ].join('\n');

  return { css: css.join('\n'), ts };
}

/** Motion lives in code, not Figma: packages/tokens/src/motion.ts. Springs are for Motion only. */
export function motionCss(source: Pick<typeof motionTokens, 'duration' | 'easing'> = motionTokens) {
  const lines = [
    ...Object.entries(source.duration).map(([name, d]) => `  --motion-duration-${name}: ${d.value}ms;`),
    ...Object.entries(source.easing).map(([name, e]) => `  --motion-easing-${name}: cubic-bezier(${e.value.join(', ')});`),
  ];
  return `/* Motion: written in packages/tokens/src/motion.ts */\n:root {\n${lines.join('\n')}\n}`;
}

function em(value: number) {
  return `${Math.round(value * 1e4) / 1e4}em`;
}

function fontStack(family: string, warnings: string[]) {
  const fallback = FALLBACKS[family];
  if (!fallback) warnings.push(`no fallback stack for font ${family} (FALLBACKS in tools/tokens.ts)`);
  return `'${family}', ${fallback ?? 'sans-serif'}`;
}

function weight(style: string, warnings: string[]) {
  const value = WEIGHTS[style.replace(/\s*Italic$/, '')];
  if (!value) warnings.push(`unknown font style ${style}; using 400`);
  return value ?? 400;
}
