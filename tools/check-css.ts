// Fails on literal design values in portfolio UI, and names the token to use.
//
//   node tools/check-css.ts            check packages/ui/src, apps/site/app and packages/system-viewer/src
//   node tools/check-css.ts <paths…>   check other files or folders
//
// Portfolio UI takes colors, spacing, radii, strokes, type, shadows and motion
// from @portfolio/tokens. A literal value doesn't follow Figma when a token
// changes, so this check runs in `pnpm typecheck`. Sizes such as a button's
// height are not tokens and are allowed. A var() must name a real token or a
// custom property declared in the checked files, and its fallback must pass
// as a value of the same property.
//
// For a deliberate exception, end the declaration with
// `/* allow-literal: <reason> */` on the same line. The reason is required.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { motionTokens } from '../packages/tokens/src/motion.ts';
import { tokens } from '../packages/tokens/src/tokens.ts';

export type Problem = { file: string; line: number; property: string; message: string };

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const DEFAULT_PATHS = ['packages/ui/src', 'apps/site/app', 'packages/system-viewer/src'];
const SKIP = new Set(['node_modules', 'build', 'dist', '.react-router']);

const variables = tokens.collections.flatMap(c => c.variables.map(v => ({ ...v, collection: c.name })));
const scaleOf = (prefix: string) => variables
  .filter(v => v.name.startsWith(prefix) && typeof v.resolved[0] === 'number')
  .map(v => ({ value: Number(v.resolved[0]), css: v.css }));
const SPACE = scaleOf('space/').filter(s => s.value > 0);
const RADIUS = scaleOf('radius/');
const STROKE = scaleOf('stroke/default');

/** Every custom property tokens.css defines, Figma and motion tokens alike. */
const TOKEN_NAMES = new Set(
  [...readFileSync(join(root, 'packages/tokens/src/tokens.css'), 'utf8').matchAll(/(--[\w-]+)\s*:/g)].map(m => m[1] ?? ''),
);

/** Hex value → the tokens that resolve to it in the default mode. Semantic tokens first. */
const colorNames = new Map<string, { css: string; name: string; semantic: boolean }[]>();
for (const v of variables) {
  if (v.type !== 'color') continue;
  const hex = String(v.resolved[0]).toLowerCase();
  const list = colorNames.get(hex) ?? [];
  list.push({ css: v.css, name: v.name, semantic: v.collection !== 'Primitives' });
  colorNames.set(hex, list.sort((a, b) => Number(b.semantic) - Number(a.semantic)));
}

const DURATIONS = Object.entries(motionTokens.duration).map(([name, d]) => `${name} ${d.value}ms`).join(', ');
const EASINGS = Object.keys(motionTokens.easing).map(name => `var(--motion-easing-${name})`).join(', ');

const HEX = /(?:^|[^\w&-])(#[\da-f]{8}|#[\da-f]{6}|#[\da-f]{3,4})\b/gi;
const COLOR_FN = /\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/gi;
const NAMED = /(?<![\w-])(white|black|red|green|blue|gray|grey|silver|orange|yellow|purple|pink)(?![\w-])/gi;
const SPACING_PROPS = /^((padding|margin)(-(top|right|bottom|left|inline|block)(-(start|end))?)?|gap|row-gap|column-gap|grid-gap|grid-row-gap|grid-column-gap|inset(-(inline|block)(-(start|end))?)?|top|right|bottom|left|scroll-(margin|padding)(-[a-z-]+)?)$/;
const RADIUS_PROPS = /^border(-(top|bottom|start|end)-(left|right|start|end))?-radius$/;
const BORDER_PROPS = /^border(-(top|right|bottom|left|inline|block)(-(start|end))?)?(-width)?$/;
const TYPE_PROPS = /^(font|font-size|font-family|font-weight|line-height|letter-spacing)$/;
const MOTION_PROPS = /^(transition|transition-duration|transition-delay|transition-timing-function|animation|animation-duration|animation-delay|animation-timing-function)$/;
const LENGTH = /(-?\d*\.?\d+)(px|rem|em)\b/gi;
const TIME = /(?:^|[^\w-])(\d*\.?\d+)(ms|s)\b/gi;
const EASING = /\b(ease|ease-in|ease-out|ease-in-out|linear|step-start|step-end)\b|\b(cubic-bezier|steps|linear)\(/i;

/** Custom properties declared in the checked files, with their values, for var() checks. */
export type Locals = Map<string, string[]>;

type VarCall = { fn: string; name: string; fallback: string | undefined; start: number; end: number };

/**
 * The var() and env() calls at the top level of a value. Parentheses are
 * balanced and strings skipped, so a fallback can hold calc() or another var().
 */
function varCalls(value: string): VarCall[] {
  const calls: VarCall[] = [];
  const open = /(?<![\w-])(var|env)\(/g;
  for (let m = open.exec(value); m; m = open.exec(value)) {
    const inner = open.lastIndex;
    let depth = 1;
    let comma = -1;
    let i = inner;
    for (; i < value.length; i++) {
      const ch = value[i];
      if (ch === '"' || ch === "'") {
        const quote = value.indexOf(ch, i + 1);
        i = quote < 0 ? value.length : quote;
      } else if (ch === '(') depth++;
      else if (ch === ')' && --depth === 0) break;
      else if (ch === ',' && depth === 1 && comma < 0) comma = i;
    }
    // i is the closing parenthesis, or the end of an unclosed call.
    const close = Math.min(i, value.length);
    calls.push({
      fn: m[1] ?? 'var',
      name: value.slice(inner, comma < 0 ? close : comma).trim(),
      fallback: comma < 0 ? undefined : value.slice(comma + 1, close).trim(),
      start: m.index,
      end: Math.min(i + 1, value.length),
    });
    open.lastIndex = Math.min(i + 1, value.length);
  }
  return calls;
}

/** Takes the fallbacks out of a value's top-level var() and env(): `var(--a, 10px)` becomes `var(--a)` and `10px`. */
function splitFallbacks(value: string) {
  const fallbacks: string[] = [];
  let main = '';
  let last = 0;
  for (const call of varCalls(value)) {
    main += `${value.slice(last, call.start)}${call.fn}(${call.name})`;
    if (call.fallback) fallbacks.push(call.fallback);
    last = call.end;
  }
  return { main: main + value.slice(last), fallbacks };
}

/**
 * Replaces var() and env() with §, or a local custom property with its values,
 * so `--gap: 10px; gap: var(--gap)` is checked like `gap: 10px`. A fallback
 * inside a local's value counts as one more value.
 */
function expandVars(value: string, locals?: Locals, depth = 0): string {
  let out = '';
  let last = 0;
  for (const call of varCalls(value)) {
    const local = depth < 10 && !TOKEN_NAMES.has(call.name) ? locals?.get(call.name) : undefined;
    const values = local?.length ? local.map(v => expandVars(v, locals, depth + 1)) : ['§'];
    if (call.fallback) values.push(expandVars(call.fallback, locals, depth + 1));
    const text = values.join(' ');
    out += value.slice(last, call.start) + (text === '§' ? text : ` ${text} `);
    last = call.end;
  }
  return out + value.slice(last);
}

/** url(...) and quoted strings can hold #fragments and words like "white". */
const withoutUrlsAndStrings = (value: string) => value.replace(/url\([^)]*\)/gi, 'url()').replace(/(['"])(?:(?!\1).)*\1/g, '""');

const nearest = (n: number, scale: { value: number; css: string }[]) =>
  scale.reduce((best, s) => (Math.abs(s.value - n) < Math.abs(best.value - n) ? s : best), scale[0] ?? { value: n, css: '' });

export function checkDeclaration(property: string, value: string, locals: Locals = new Map()): string[] {
  // A fallback renders when its variable is missing, so it must pass as a value of the same property.
  const { main, fallbacks } = splitFallbacks(value.trim());
  return [...checkValue(property, main, locals), ...fallbacks.flatMap(fallback => checkDeclaration(property, fallback, locals))];
}

/** Literal colors: hex, color functions and named colors. */
function colorMessages(raw: string, locals: Locals): string[] {
  const colorText = withoutUrlsAndStrings(raw);
  const messages: string[] = [];
  for (const [, hex = ''] of colorText.matchAll(HEX)) {
    const lower = hex.toLowerCase();
    const full = lower.length === 4 ? `#${[...lower.slice(1)].map(c => c + c).join('')}` : lower;
    const hits = colorNames.get(full) ?? [];
    const semantic = hits.filter(h => h.semantic);
    if (semantic.length) messages.push(`literal color ${hex}: use var(${semantic[0]?.css}) (${semantic.map(h => h.name).join(' or ')})`);
    else if (hits.length) messages.push(`literal color ${hex} is ${hits[0]?.name}: use the semantic color/* token for its role`);
    else messages.push(`literal color ${hex}: use a color/* token`);
  }
  for (const [, fn] of colorText.matchAll(COLOR_FN)) messages.push(`literal color ${fn}(): use a color/* token`);
  // Strip strings after expanding, so `--label: 'white'; content: var(--label)` passes.
  for (const [name] of withoutUrlsAndStrings(expandVars(raw, locals)).matchAll(NAMED)) messages.push(`named color ${name}: use a color/* token`);
  return messages;
}

/** Checks a value whose var() and env() calls have no fallbacks left. */
function checkValue(property: string, raw: string, locals: Locals): string[] {
  const prop = property.trim().toLowerCase();
  // Local custom properties are expanded, so `--gap: 10px; gap: var(--gap)` is checked like `gap: 10px`.
  const plain = expandVars(raw, locals).trim();
  const messages: string[] = [];

  for (const [, name = ''] of raw.matchAll(/\bvar\(\s*(--[\w-]+)/g)) {
    if (!TOKEN_NAMES.has(name) && !locals.has(name)) messages.push(`unknown custom property ${name}: use a token from tokens.css or declare it`);
  }
  messages.push(...colorMessages(raw, locals));

  if (prop.startsWith('--')) return messages;

  if (SPACING_PROPS.test(prop)) {
    for (const [text, number = '0', unit = ''] of plain.matchAll(LENGTH)) {
      const n = Math.abs(Number(number));
      if (n === 0) continue;
      if (unit.toLowerCase() !== 'px') messages.push(`${text}: spacing uses var(--space-*) tokens`);
      else {
        const step = SPACE.find(s => s.value === n);
        messages.push(step
          ? `${text}: use var(${step.css})`
          : `${text} is off the spacing scale (${SPACE.map(s => s.value).join(', ')}); nearest is var(${nearest(n, SPACE).css})`);
      }
    }
  }

  if (RADIUS_PROPS.test(prop)) {
    for (const [text, number = '0'] of plain.matchAll(LENGTH)) {
      const n = Number(number);
      if (n === 0) continue;
      const step = RADIUS.find(r => r.value === n) ?? (n >= 999 ? RADIUS.find(r => r.css === '--radius-full') : undefined);
      messages.push(step ? `${text}: use var(${step.css})` : `${text} is not a radius token; nearest is var(${nearest(n, RADIUS).css})`);
    }
  }

  if (BORDER_PROPS.test(prop)) {
    for (const [text, number = '0'] of plain.matchAll(LENGTH)) {
      if (Number(number) === 0) continue;
      messages.push(`${text} border: use var(${STROKE[0]?.css ?? '--stroke-default'})`);
    }
  }

  // Token-only values pass, including a font shorthand assembled from tokens.
  if (TYPE_PROPS.test(prop) && !/^(inherit|initial|unset)$/.test(plain) && !/^[§\s/,]+$/.test(plain) && !(prop === 'letter-spacing' && /^(0|normal)$/.test(plain))) {
    messages.push(`literal ${prop}: use a .type-* class, or the --type-*/--font-* variables it is built from`);
  }

  if ((prop === 'box-shadow' || prop === 'text-shadow') && /\d/.test(plain)) {
    messages.push(`literal ${prop}: use var(--shadow-window), var(--shadow-panel) or var(--focus-ring)`);
  }
  if (prop === 'filter' && /drop-shadow\([^)]*\d/.test(plain)) {
    messages.push('literal drop-shadow(): shadows come from the effect styles, var(--shadow-window) or var(--shadow-panel)');
  }

  if (MOTION_PROPS.test(prop) && plain !== 'none') {
    for (const [, number = '0', unit] of plain.matchAll(TIME)) {
      if (Number(number) === 0) continue;
      messages.push(`${number}${unit}: use var(--motion-duration-*) (${DURATIONS})`);
    }
    if (EASING.test(plain)) messages.push(`literal easing: use ${EASINGS}`);
  }

  return messages;
}

type Declaration = { property: string; value: string; line: number; start: number; end: number };
type Allow = { index: number; line: number; reason: string };

/** A small CSS reader: declarations with their positions, and allow-literal comments. */
export function readCss(text: string) {
  const allows: Allow[] = [];
  const lineAt = (index: number) => text.slice(0, index).split('\n').length;
  const stripped = text.replace(/\/\*[\s\S]*?\*\//g, (comment, index: number) => {
    const allow = /^\/\*\s*allow-literal:?\s*(.*?)\s*\*\/$/.exec(comment);
    if (allow) allows.push({ index, line: lineAt(index), reason: allow[1] ?? '' });
    return comment.replace(/[^\n]/g, ' ');
  });

  const declarations: Declaration[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < stripped.length; i++) {
    const ch = stripped[i];
    if (ch !== '{' && ch !== '}' && ch !== ';') continue;
    const segment = stripped.slice(start, i);
    if ((ch === ';' || ch === '}') && depth > 0) {
      const colon = segment.indexOf(':');
      if (colon > 0) {
        const offset = start + segment.search(/\S/);
        declarations.push({ property: segment.slice(0, colon).trim(), value: segment.slice(colon + 1).trim(), line: lineAt(offset), start: offset, end: i });
      }
    }
    if (ch === '{') depth++;
    if (ch === '}') depth = Math.max(0, depth - 1);
    start = i + 1;
  }
  return { declarations, allows, lineAt, exempt: exemptions(declarations, allows, lineAt) };
}

/** The declaration each reasoned allow-literal comment sits in, or the last one that ended before it on its line. */
function exemptions(declarations: Declaration[], allows: Allow[], lineAt: (index: number) => number) {
  const exempt = new Set<Declaration>();
  for (const allow of allows) {
    if (!allow.reason) continue;
    const target = declarations.find(d => d.start <= allow.index && allow.index <= d.end)
      ?? declarations.filter(d => d.end < allow.index && lineAt(d.end) === allow.line).at(-1);
    if (target) exempt.add(target);
  }
  return exempt;
}

/**
 * Custom properties a stylesheet declares, with every value it gives them. An
 * allowed declaration counts as a token: its exemption covers every use.
 */
export function collectLocals(text: string, into: Locals = new Map()): Locals {
  const { declarations, exempt } = readCss(text);
  for (const d of declarations) {
    if (!d.property.startsWith('--')) continue;
    into.set(d.property, [...(into.get(d.property) ?? []), exempt.has(d) ? '§' : d.value]);
  }
  return into;
}

export function checkCss(file: string, text: string, locals: Locals = collectLocals(text)): Problem[] {
  const { declarations, allows, exempt } = readCss(text);
  const problems: Problem[] = allows
    .filter(allow => !allow.reason)
    .map(allow => ({ file, line: allow.line, property: 'allow-literal', message: 'an allow-literal comment needs a reason' }));
  for (const d of declarations) {
    if (exempt.has(d)) continue;
    for (const message of checkDeclaration(d.property, d.value, locals)) problems.push({ file, line: d.line, property: d.property, message });
  }
  return problems.sort((a, b) => a.line - b.line);
}

const PAINT = new Set(['fill', 'stroke', 'color', 'stop-color', 'flood-color', 'lighting-color']);
/** Props that take a style object: style, and Motion's animation targets. */
const STYLE_PROPS = new Set(['style', 'initial', 'animate', 'exit', 'whileHover', 'whileTap', 'whileFocus', 'whileDrag', 'whileInView']);
/** Style keys React writes without px (react-dom's isUnitlessNumber, unprefixed). */
const UNITLESS = new Set(
  'animationIterationCount aspectRatio borderImageOutset borderImageSlice borderImageWidth boxFlex boxFlexGroup boxOrdinalGroup columnCount columns flex flexGrow flexPositive flexShrink flexNegative flexOrder gridArea gridRow gridRowEnd gridRowSpan gridRowStart gridColumn gridColumnEnd gridColumnSpan gridColumnStart fontWeight lineClamp lineHeight opacity order orphans scale tabSize widows zIndex zoom fillOpacity floodOpacity stopOpacity strokeDasharray strokeDashoffset strokeMiterlimit strokeOpacity strokeWidth'.split(' '),
);
const LOGICAL = new Set<ts.SyntaxKind>([ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken]);

/** A style key or attribute name as CSS spells it, converted the way React does. */
const cssName = (key: string) => (key.startsWith('--') ? key : key.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`).replace(/^ms-/, '-ms-'));
/** React adds px to a bare number unless it is 0, a custom property or unitless. */
const cssValue = (key: string, value: string | number) =>
  typeof value === 'string' || value === 0 || key.startsWith('--') || UNITLESS.has(key) ? String(value) : `${value}px`;

/** Strips what doesn't change a value: parentheses, `as`, `satisfies` and `!`. */
function unwrap(node: ts.Expression): ts.Expression {
  let inner = node;
  while (ts.isParenthesizedExpression(inner) || ts.isAsExpression(inner) || ts.isSatisfiesExpression(inner) || ts.isNonNullExpression(inner) || ts.isTypeAssertionExpression(inner)) inner = inner.expression;
  return inner;
}

/** The static name of an object key or element access, if it has one. */
function keyOf(node: ts.Node): string | undefined {
  if (ts.isComputedPropertyName(node)) return keyOf(unwrap(node.expression));
  return ts.isIdentifier(node) || ts.isStringLiteralLike(node) || ts.isNumericLiteral(node) ? node.text : undefined;
}

/** Parses TSX with a type checker, so an identifier can be followed to the declaration it names. */
function parseTsx(text: string) {
  const name = '/check.tsx';
  const source = ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const host = ts.createCompilerHost({});
  host.getSourceFile = file => (file === name ? source : undefined);
  const checker = ts.createProgram([name], { noLib: true, noResolve: true, types: [] }, host).getTypeChecker();
  return { source, checker };
}

/** A literal a JSX value can take, and the nodes that lead to it. `computed` marks a template with substitutions. */
type Literal = { value: string | number; node: ts.Node; path: ts.Node[]; computed: boolean };

/**
 * TSX: paint attributes and style objects, read with the TypeScript compiler.
 * Components use currentColor and tokens; a literal here skips the theme. A
 * value is followed through consts in the file, object properties, spreads
 * and both branches of a conditional. Anything computed at runtime passes; in
 * a template with substitutions only colors are checked. An allow-literal
 * comment on the line of the literal, or of any attribute, key or const that
 * leads to it, exempts it.
 */
export function checkTsx(file: string, text: string, locals: Locals = new Map()): Problem[] {
  const { source, checker } = parseTsx(text);
  const lineOf = (node: ts.Node) => source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
  const allowedLines = new Set(text.split('\n').flatMap((line, i) => (/allow-literal:\s*\S/.test(line) ? [i + 1] : [])));
  // Keyed, so a const used in several places is reported once.
  const problems = new Map<string, Problem>();
  const report = (property: string, literal: Literal, value: string) => {
    if ([...literal.path, literal.node].some(node => allowedLines.has(lineOf(node)))) return;
    const line = lineOf(literal.node);
    const messages = literal.computed ? colorMessages(value, locals) : checkDeclaration(property, value, locals);
    for (const message of messages) problems.set(`${line} ${property} ${message}`, { file, line, property, message });
  };

  /** What an identifier or property access stands for, when a const in this file spells it out. */
  const follow = (node: ts.Expression, path: ts.Node[]): { value: ts.Expression; path: ts.Node[] } | undefined => {
    if (ts.isIdentifier(node)) {
      const symbol = ts.isShorthandPropertyAssignment(node.parent) && node.parent.name === node
        ? checker.getShorthandAssignmentValueSymbol(node.parent)
        : checker.getSymbolAtLocation(node);
      const declaration = symbol?.valueDeclaration;
      if (!declaration || !ts.isVariableDeclaration(declaration) || !declaration.initializer || path.includes(declaration)) return undefined;
      if ((ts.getCombinedNodeFlags(declaration) & ts.NodeFlags.BlockScoped) !== ts.NodeFlags.Const) return undefined;
      return { value: declaration.initializer, path: [...path, declaration] };
    }
    if (!ts.isPropertyAccessExpression(node) && !ts.isElementAccessExpression(node)) return undefined;
    const key = ts.isPropertyAccessExpression(node) ? node.name.text : keyOf(unwrap(node.argumentExpression));
    if (key === undefined) return undefined;
    let object = unwrap(node.expression);
    let at = path;
    while (!ts.isObjectLiteralExpression(object)) {
      const next = follow(object, at);
      if (!next) return undefined;
      object = unwrap(next.value);
      at = next.path;
    }
    const property = object.properties.findLast(p => (ts.isPropertyAssignment(p) || ts.isShorthandPropertyAssignment(p)) && keyOf(p.name) === key);
    if (property && ts.isPropertyAssignment(property)) return { value: property.initializer, path: [...at, property] };
    return property && ts.isShorthandPropertyAssignment(property) ? follow(property.name, [...at, property]) : undefined;
  };

  /** The literal values an expression can take. A computed value has none. */
  const literals = (node: ts.Expression, path: ts.Node[]): Literal[] => {
    const inner = unwrap(node);
    if (ts.isStringLiteralLike(inner)) return [{ value: inner.text, node: inner, path, computed: false }];
    if (ts.isNumericLiteral(inner)) return [{ value: Number(inner.text), node: inner, path, computed: false }];
    if (ts.isPrefixUnaryExpression(inner) && ts.isNumericLiteral(inner.operand) && inner.operator === ts.SyntaxKind.MinusToken) {
      return [{ value: -Number(inner.operand.text), node: inner, path, computed: false }];
    }
    if (ts.isTemplateExpression(inner)) {
      return [{ value: inner.head.text + inner.templateSpans.map(span => `§${span.literal.text}`).join(''), node: inner, path, computed: true }];
    }
    if (ts.isConditionalExpression(inner)) return [...literals(inner.whenTrue, path), ...literals(inner.whenFalse, path)];
    if (ts.isBinaryExpression(inner) && LOGICAL.has(inner.operatorToken.kind)) return [...literals(inner.left, path), ...literals(inner.right, path)];
    // Motion keyframes.
    if (ts.isArrayLiteralExpression(inner)) return inner.elements.flatMap(element => literals(element, path));
    const resolved = follow(inner, path);
    return resolved ? literals(resolved.value, resolved.path) : [];
  };

  /** Each key and value of an object, following consts, spreads and both branches of a conditional. */
  const eachProperty = (node: ts.Expression, path: ts.Node[], visit: (key: string, value: ts.Expression, path: ts.Node[]) => void): void => {
    const inner = unwrap(node);
    if (ts.isObjectLiteralExpression(inner)) {
      for (const property of inner.properties) {
        if (ts.isSpreadAssignment(property)) eachProperty(property.expression, [...path, property], visit);
        if (!ts.isPropertyAssignment(property) && !ts.isShorthandPropertyAssignment(property)) continue;
        const key = keyOf(property.name);
        if (key !== undefined) visit(key, ts.isPropertyAssignment(property) ? property.initializer : property.name, [...path, property]);
      }
    } else if (ts.isConditionalExpression(inner)) {
      eachProperty(inner.whenTrue, path, visit);
      eachProperty(inner.whenFalse, path, visit);
    } else if (ts.isBinaryExpression(inner) && LOGICAL.has(inner.operatorToken.kind)) {
      eachProperty(inner.left, path, visit);
      eachProperty(inner.right, path, visit);
    } else {
      const resolved = follow(inner, path);
      if (resolved) eachProperty(resolved.value, resolved.path, visit);
    }
  };

  const attribute = (name: string, value: ts.Expression, path: ts.Node[]) => {
    if (STYLE_PROPS.has(name)) {
      eachProperty(value, path, (key, styleValue, at) => {
        for (const literal of literals(styleValue, at)) report(cssName(key), literal, cssValue(key, literal.value));
      });
    }
    if (!PAINT.has(cssName(name))) return;
    for (const literal of literals(value, path)) {
      const paint = String(literal.value);
      if (!/^(currentColor|none|inherit|transparent|url\(.*\))$/i.test(paint)) report(name, literal, paint);
    }
  };

  const walk = (node: ts.Node): void => {
    if (ts.isJsxAttribute(node) && ts.isIdentifier(node.name)) {
      const init = node.initializer;
      const value = init && ts.isJsxExpression(init) ? init.expression : init && ts.isStringLiteral(init) ? init : undefined;
      if (value) attribute(node.name.text, value, [node]);
    }
    if (ts.isJsxSpreadAttribute(node)) eachProperty(node.expression, [node], attribute);
    ts.forEachChild(node, walk);
  };
  walk(source);
  return [...problems.values()].sort((a, b) => a.line - b.line);
}

function files(path: string): string[] {
  const stat = statSync(path, { throwIfNoEntry: false });
  if (!stat) return [];
  if (stat.isFile()) return [path];
  return readdirSync(path).filter(name => !SKIP.has(name)).flatMap(name => files(join(path, name)));
}

function run() {
  const args = process.argv.slice(2);
  const targets = (args.length ? args : DEFAULT_PATHS).map(p => resolve(root, p));
  const sources = targets.flatMap(files)
    .filter(file => ['.css', '.tsx'].includes(extname(file)))
    .map(file => ({ file, name: relative(root, file), text: readFileSync(file, 'utf8') }));
  // Components share custom properties across files (pressable.css sets what button.css uses).
  const locals: Locals = new Map();
  for (const s of sources) if (s.file.endsWith('.css')) collectLocals(s.text, locals);
  const problems = sources.flatMap(s => (s.file.endsWith('.css') ? checkCss(s.name, s.text, locals) : checkTsx(s.name, s.text, locals)));
  for (const p of problems) console.error(`${p.file}:${p.line}  ${p.property}: ${p.message}`);
  if (problems.length) {
    console.error(`\n${problems.length} literal value${problems.length === 1 ? '' : 's'} in portfolio UI. Use the tokens named above, or add /* allow-literal: <reason> */ for a deliberate exception.`);
    process.exit(1);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run();
