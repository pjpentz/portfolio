import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkCss, checkDeclaration, checkTsx, collectLocals } from './check-css.ts';

test('token-based declarations pass', () => {
  for (const [property, value] of [
    ['color', 'var(--color-text-primary)'],
    ['padding', 'var(--space-8) var(--space-16)'],
    ['gap', 'var(--space-12)'],
    ['margin', 'calc(-1 * var(--space-8))'],
    ['inset', '0'],
    ['border', '0'],
    ['border', 'var(--stroke-default) solid var(--color-border-subtle)'],
    ['border-radius', 'var(--radius-full)'],
    ['box-shadow', 'var(--focus-ring)'],
    ['transition', 'background-color var(--motion-duration-fast) var(--motion-easing-standard), opacity var(--motion-duration-base) var(--motion-easing-enter)'],
    ['transition', 'visibility 0s var(--motion-duration-base)'],
    ['font', 'inherit'],
    ['font', 'var(--font-body-style) var(--type-display-size)/var(--type-display-line-height) var(--font-body-family)'],
    ['width', '28px'],
    ['top', '50%'],
    ['margin', '0 auto'],
    ['background', 'transparent'],
    ['white-space', 'nowrap'],
    ['mask', 'url(#fade)'],
    ['background', 'url(icons/white-arrow.svg)'],
    ['content', "'white'"],
    ['outline-offset', '2px'],
    ['grid-template-columns', 'var(--layout-experience-label-width) minmax(0, 1fr)'],
    ['letter-spacing', '0'],
    ['filter', 'grayscale(1)'],
  ]) assert.deepEqual(checkDeclaration(property ?? '', value ?? ''), [], `${property}: ${value}`);
});

test('literal colors name the semantic token that matches', () => {
  assert.match(checkDeclaration('color', '#131415')[0] ?? '', /use var\(--color-text-primary\)/);
  assert.match(checkDeclaration('color', '#FFF')[0] ?? '', /use var\(--color-surface-page\)/);
  assert.match(checkDeclaration('background', 'rgb(0 0 0 / 50%)')[0] ?? '', /color\/\* token/);
  assert.match(checkDeclaration('color', 'white')[0] ?? '', /named color white/);
  assert.match(checkDeclaration('--local', '#fff')[0] ?? '', /literal color #fff/);
  assert.match(checkDeclaration('--accent', 'white')[0] ?? '', /named color white/);
  assert.match(checkDeclaration('background-image', 'linear-gradient(white, black)').join('\n'), /white[\s\S]*black/);
  assert.match(checkDeclaration('border-inline-start', 'var(--stroke-default) solid white')[0] ?? '', /named color white/);
});

test('spacing on the scale names its token; off the scale names the nearest', () => {
  assert.match(checkDeclaration('padding', '8px 16px').join('\n'), /var\(--space-8\)[\s\S]*var\(--space-16\)/);
  assert.match(checkDeclaration('gap', '10px')[0] ?? '', /off the spacing scale.*nearest is var\(--space-8\)/);
  assert.match(checkDeclaration('padding', '10PX')[0] ?? '', /off the spacing scale/);
  assert.match(checkDeclaration('margin-top', '1rem')[0] ?? '', /var\(--space-\*\)/);
});

test('var() must name a token or a declared custom property, and local values are checked where used', () => {
  assert.match(checkDeclaration('padding', 'var(--space-10)')[0] ?? '', /unknown custom property --space-10/);
  const locals = collectLocals('.a { --pad: 10px; --size: 28px; }');
  assert.match(checkDeclaration('padding', 'var(--pad)', locals)[0] ?? '', /10px is off the spacing scale/);
  assert.deepEqual(checkDeclaration('height', 'var(--size)', locals), []);
  const more = collectLocals('.a { --r: 6px; --d: 250ms; --e: ease-in-out; --f: 13px; }');
  assert.match(checkDeclaration('border-radius', 'var(--r)', more)[0] ?? '', /not a radius token/);
  assert.match(checkDeclaration('transition', 'opacity var(--d) var(--e)', more).join('\n'), /250ms[\s\S]*literal easing/);
  assert.match(checkDeclaration('font-size', 'var(--f)', more)[0] ?? '', /\.type-\* class/);
});

test('strings in custom properties are not colors, and allowed custom properties cover their uses', () => {
  assert.deepEqual(checkDeclaration('content', 'var(--label)', collectLocals(".a { --label: 'white'; }")), []);
  const allowed = collectLocals('.a { --c: white; /* allow-literal: brand mark */ --r: 6px; /* allow-literal: optical */ }');
  assert.deepEqual(checkDeclaration('color', 'var(--c)', allowed), []);
  assert.deepEqual(checkDeclaration('border-radius', 'var(--r)', allowed), []);
});

test('grid-gap, text-shadow and drop-shadow are checked', () => {
  assert.match(checkDeclaration('grid-gap', '10px')[0] ?? '', /off the spacing scale/);
  assert.match(checkDeclaration('text-shadow', '0 1px 2px var(--color-shadow-panel-soft)')[0] ?? '', /literal text-shadow/);
  assert.match(checkDeclaration('filter', 'drop-shadow(0 2px 4px var(--color-shadow-panel-soft))')[0] ?? '', /drop-shadow/);
});

test('radii, borders, type, shadows and motion need tokens', () => {
  assert.match(checkDeclaration('border-radius', '8px')[0] ?? '', /var\(--radius-8\)/);
  assert.match(checkDeclaration('border-radius', '999px')[0] ?? '', /var\(--radius-full\)/);
  assert.match(checkDeclaration('border-bottom', '1px solid var(--color-border-subtle)')[0] ?? '', /var\(--stroke-default\)/);
  assert.match(checkDeclaration('font-size', '14px')[0] ?? '', /\.type-\* class/);
  assert.match(checkDeclaration('box-shadow', '0 1px 2px var(--color-shadow-panel-soft)')[0] ?? '', /--shadow-panel/);
  assert.match(checkDeclaration('transition', 'opacity 200ms ease').join('\n'), /--motion-duration-\*.*base 200ms[\s\S]*--motion-easing/);
  assert.match(checkDeclaration('transition', 'opacity 200MS')[0] ?? '', /--motion-duration/);
  assert.match(checkDeclaration('transition-delay', '50ms')[0] ?? '', /--motion-duration/);
});

test('allow-literal exempts only the declaration it ends, and requires a reason', () => {
  const css = '.a {\n  color: #fff; /* allow-literal: matches the brand mark */\n  gap: 10px;\n}\n.b { top: -1px; /* allow-literal: optical nudge */ gap: 10px; }\n.c { color: red; /* allow-literal */ }';
  const problems = checkCss('a.css', css);
  assert.deepEqual(problems.map(p => [p.line, p.property]), [[3, 'gap'], [5, 'gap'], [6, 'allow-literal'], [6, 'color']]);
});

test('declarations inside media queries and multi-line values are read', () => {
  const css = '@media (min-width: 640px) {\n  .a {\n    transition:\n      opacity 200ms;\n  }\n}';
  const [problem] = checkCss('a.css', css);
  assert.equal(problem?.line, 3);
  assert.equal(problem?.property, 'transition');
});

test('TSX paint attributes and inline styles are checked; links are not', () => {
  assert.equal(checkTsx('a.tsx', '<path fill="currentColor" />').length, 0);
  assert.equal(checkTsx('a.tsx', '<a href="#bad">x</a>').length, 0);
  assert.equal(checkTsx('a.tsx', '<path fill="#000" />').length, 1);
  assert.equal(checkTsx('a.tsx', '<path fill="white" />').length, 1);
  assert.equal(checkTsx('a.tsx', "<div style={{ color: 'rgb(0,0,0)' }} />").length, 1);
  assert.deepEqual(checkTsx('a.tsx', "<div style={{ gap: 10, color: 'white', opacity: 0.5 }} />").map(p => p.property), ['gap', 'color']);
  assert.equal(checkTsx('a.tsx', '<div style={{ width: 28 }} />').length, 0);
});

test('var() fallbacks are checked as values of the same property', () => {
  assert.match(checkDeclaration('padding', 'var(--space-8, 10px)')[0] ?? '', /10px is off the spacing scale/);
  assert.match(checkCss('a.css', '.a { padding: var(--space-8, 10px); }')[0]?.message ?? '', /10px is off the spacing scale/);
  assert.match(checkDeclaration('padding', 'var(--space-8, calc(10px + var(--space-4)))')[0] ?? '', /10px is off the spacing scale/);
  assert.match(checkDeclaration('padding-top', 'env(safe-area-inset-top, 10px)')[0] ?? '', /10px is off the spacing scale/);
  assert.match(checkDeclaration('padding', 'var(--space-8, var(--space-10))')[0] ?? '', /unknown custom property --space-10/);
  assert.equal(checkDeclaration('color', 'var(--color-text-primary, rgb(0 0 0))').length, 1);
  assert.match(checkDeclaration('padding', 'var(--pad)', collectLocals('.a { --pad: var(--space-8, 10px); }'))[0] ?? '', /10px is off the spacing scale/);
  for (const [property, value] of [
    ['padding', 'var(--space-8, var(--space-4))'],
    ['margin', 'var(--space-8, calc(-1 * var(--space-4)))'],
    ['padding', 'var(--space-8, 0)'],
    ['background', 'var(--color-text-primary, transparent)'],
    ['font-family', 'var(--font-body-family, inherit)'],
    ['letter-spacing', 'var(--type-display-tracking, 0)'],
    ['content', "var(--space-8, ')')"],
  ]) assert.deepEqual(checkDeclaration(property ?? '', value ?? ''), [], `${property}: ${value}`);
});

test('TSX literals are found through consts, expressions and spreads', () => {
  const problems = (tsx: string) => checkTsx('a.tsx', tsx).map(p => `${p.line} ${p.property}`);
  assert.deepEqual(problems("const style = { padding: 10, color: 'white' };\nconst el = <div style={style} />;"), ['1 padding', '1 color']);
  assert.deepEqual(problems("<path fill={'#ffffff'} />"), ['1 fill']);
  assert.deepEqual(problems('<div style={{ padding: 10 }} />'), ['1 padding']);
  assert.deepEqual(problems('<path fill={`#fff`} />'), ['1 fill']);
  assert.deepEqual(problems("<path fill={active ? '#fff' : 'currentColor'} />"), ['1 fill']);
  assert.deepEqual(problems("<path stroke={(('#fff' as const))} stop-color={muted && 'white'} />"), ['1 stroke', '1 stop-color']);
  assert.deepEqual(problems("const BRAND = '#ff5a00';\nconst A = () => <path fill={BRAND} />;"), ['1 fill']);
  assert.deepEqual(problems('const PAD = 10;\n<div style={{ gap: PAD }} />;'), ['1 gap']);
  assert.deepEqual(problems('const padding = 10;\n<div style={{ padding }} />;'), ['1 padding']);
  assert.deepEqual(problems("const base = { borderRadius: 6 };\nconst styles = { card: { ...base, margin: '10px' } } as const;\n<div style={styles.card} />;"), ['1 border-radius', '2 margin']);
  assert.deepEqual(problems("<div style={open ? { gap: 10 } : undefined} />"), ['1 gap']);
  assert.deepEqual(problems("<div style={{ transform: `translate(${x}px)`, background: `linear-gradient(${angle}deg, white, var(--color-text-primary))` }} />"), ['1 background']);
  assert.deepEqual(problems("<div style={{ '--accent': '#fff' }} />"), ['1 --accent']);
  assert.deepEqual(problems("<div {...{ style: { gap: 10 } }} />"), ['1 gap']);
  assert.deepEqual(problems("<motion.div animate={{ backgroundColor: ['#fff', 'var(--color-text-primary)'] }} />"), ['1 background-color']);
  assert.deepEqual(problems("const s = { padding: 10 };\n<div style={s} />;\n<div style={s} />;"), ['1 padding']);
});

test('TSX tokens, computed values and reasoned exemptions pass', () => {
  for (const tsx of [
    "<div style={{ padding: 'var(--space-8)' }} />",
    '<path fill="currentColor" />',
    "<path fill={'var(--color-text-primary)'} />",
    '<div style={{ width: size }} />',
    '<div style={{ transform: `translate(${x}px)` }} />',
    "<div style={{ '--progress': value } as CSSProperties} />",
    "<div style={{ padding: `var(--space-${step})`, opacity: 0.5, zIndex: 2, lineHeight: 'var(--type-display-line-height)' }} />",
    '<div style={{ height: compact ? 28 : 40, inset: 0 }} />',
    "import { brand } from './brand';\n<path fill={brand} />;",
    'const pad = 10;\nfunction A(pad: number) { return <div style={{ padding: pad }} />; }',
    'let pad = 10;\n<div style={{ padding: pad }} />;',
    "<div style={getStyle()} />",
    "<div style={{ padding: 10 }} /> // allow-literal: optical match to the logo",
    "const style = {\n  color: '#ff5a00', // allow-literal: brand mark\n};\n<div style={style} />;",
    "<path\n  fill={BRAND} // allow-literal: brand mark\n/>;\nconst BRAND = '#ff5a00';",
    "<svg>\n  {/* allow-literal: the mark's own colors */}<path fill=\"#ff5a00\" />\n</svg>",
  ]) assert.deepEqual(checkTsx('a.tsx', tsx), [], tsx);
  assert.equal(checkTsx('a.tsx', '<div style={{ padding: 10 }} /> // allow-literal').length, 1);
});
