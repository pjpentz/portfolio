// Coded stills: folding a frame's theme and motion versions into one tree,
// cutting a page's still styles from scene stylesheets, and which demos each
// page draws.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ArchiveProject, Project } from '@portfolio/content';
import { mergeVariants, parse, print, renameIds, structuralRules } from '../app/still-markup/merge.ts';
import { stillStyles } from '../app/still-markup/styles.ts';
import { cardStills, pageKey, projectStills, stillPages } from '../app/still-pages.ts';

const none = structuralRules([]);
const merge = (a: string, b: string, selectors: string[] = []) => print(mergeVariants(parse(a), parse(b), ['light', 'dark'], structuralRules(selectors)));

test('a frame that draws the same in both settings ships once, unmarked', () => {
  const html = '<div class="stage"><p class="a">Hi</p><img src="/x.avif"/></div>';
  assert.equal(print(mergeVariants(parse(html), parse(html), ['light', 'dark'], none)), html);
});

test('text that differs copies only the element holding it', () => {
  assert.equal(
    merge('<div class="stage"><p class="a">Day</p><p class="b">Same</p></div>', '<div class="stage"><p class="a">Night</p><p class="b">Same</p></div>'),
    '<div class="stage"><p class="a" data-still-only="light">Day</p><p class="a" data-still-only="dark">Night</p><p class="b">Same</p></div>',
  );
});

test('an attribute that differs copies that element, children and all, and nothing around it', () => {
  assert.equal(
    merge('<div class="stage"><div class="app" data-mode="light"><b>x</b></div><i>y</i></div>', '<div class="stage"><div class="app" data-mode="dark"><b>x</b></div><i>y</i></div>'),
    '<div class="stage"><div class="app" data-mode="light" data-still-only="light"><b>x</b></div><div class="app" data-mode="dark" data-still-only="dark"><b>x</b></div><i>y</i></div>',
  );
});

test('where the scene counts siblings, the copies move up to the parent', () => {
  const a = '<div class="stage"><ul class="list"><li class="row">1</li><li class="row">2</li></ul></div>';
  const b = '<div class="stage"><ul class="list"><li class="row">1</li><li class="row">two</li></ul></div>';
  assert.equal(merge(a, b, ['.row:nth-child(2)']), '<div class="stage"><ul class="list" data-still-only="light"><li class="row">1</li><li class="row">2</li></ul><ul class="list" data-still-only="dark"><li class="row">1</li><li class="row">two</li></ul></div>');
  assert.equal(merge(a, b, ['.row + .row']), merge(a, b, ['.row:nth-child(2)']));
  // A counting rule elsewhere in the scene leaves these siblings alone.
  assert.equal(merge(a, b, ['.cell:first-child']), '<div class="stage"><ul class="list"><li class="row">1</li><li class="row" data-still-only="light">2</li><li class="row" data-still-only="dark">two</li></ul></div>');
  // :has() can count too.
  assert.equal(merge(a, b, ['.list:has(> .row:last-child)']), merge(a, b, ['.row:nth-child(2)']));
});

test('where a :has() could see inside a copy, the copies move up to the element with the :has()', () => {
  const a = '<div class="stage"><div class="panel"><b class="day">Day</b></div><i>Same</i></div>';
  const b = '<div class="stage"><div class="panel"><b class="night">Night</b></div><i>Same</i></div>';
  const panels = '<div class="stage"><div class="panel" data-still-only="light"><b class="day">Day</b></div><div class="panel" data-still-only="dark"><b class="night">Night</b></div><i>Same</i></div>';
  assert.equal(merge(a, b, ['.panel:has(> .night)']), panels);
  assert.equal(merge(a, b, ['.panel:has(.night) .label']), panels);
  // Further up, the copies go as far as the element with the :has().
  assert.match(merge(a, b, ['.stage:has(.day)']), /^<div class="stage" data-still-only="light">/);
  // A :has() that can't see the copies leaves them where they are.
  assert.equal(merge(a, b, ['.panel:has(.label)']), '<div class="stage"><div class="panel"><b class="day" data-still-only="light">Day</b><b class="night" data-still-only="dark">Night</b></div><i>Same</i></div>');
});

test('a :has() that looks at following siblings counts them', () => {
  const a = '<div class="stage"><ul class="list"><li class="row">1</li><li class="row">2</li></ul></div>';
  const b = '<div class="stage"><ul class="list"><li class="row">1</li><li class="row">two</li></ul></div>';
  assert.match(merge(a, b, ['.row:has(+ .row)']), /^<div class="stage"><ul class="list" data-still-only="light">/);
  assert.match(merge(a, b, ['.row:has(~ .row)']), /^<div class="stage"><ul class="list" data-still-only="light">/);
});

test('selector lists, and selectors inside :is(), :where(), :not() and :nth-child(… of …), are read too', () => {
  const a = '<div class="stage"><div class="panel"><b class="day">Day</b></div><i>Same</i></div>';
  const b = '<div class="stage"><div class="panel"><b class="night">Night</b></div><i>Same</i></div>';
  const panels = '<div class="stage"><div class="panel" data-still-only="light"><b class="day">Day</b></div><div class="panel" data-still-only="dark"><b class="night">Night</b></div><i>Same</i></div>';
  for (const rule of ['.panel:has(.night,.other)', '.panel:has(.other, .night)', '.panel:not(:has(.night))', '.panel:has(:is(.other, .night))', '.panel:empty']) assert.equal(merge(a, b, [rule]), panels, rule);
  assert.equal(merge(a, b, ['.panel:has(.label, .other)']), '<div class="stage"><div class="panel"><b class="day" data-still-only="light">Day</b><b class="night" data-still-only="dark">Night</b></div><i>Same</i></div>');

  const rows = (first: string, cls = 'row') => `<div class="stage"><ul class="list"><li class="${cls}">${first}</li><li class="row">2</li></ul></div>`;
  const moved = /^<div class="stage"><ul class="list" data-still-only="light">/;
  const counting = ['.stage :is(.row + .row)', '.stage :where(.x, .row ~ .row)', '.row:not(:first-child)', ':is(.row:last-child)', 'li:nth-child(2 of .row)', 'li:nth-child(2n + 1)', '.list > .row + .row', '.list>.row~.row'];
  for (const rule of counting) assert.match(merge(rows('1'), rows('one'), [rule]), moved, rule);
  // A rule that can't reach these rows leaves the copies beside them.
  const kept = '<div class="stage"><ul class="list"><li class="row" data-still-only="light">1</li><li class="row" data-still-only="dark">one</li><li class="row">2</li></ul></div>';
  for (const rule of ['.menu > .row + .row', ':is(.cell, .icon):first-child', '.stage :is(.cell + .cell)', '.list:has(> .cell:last-child)', 'b:nth-child(2n + 1)']) assert.equal(merge(rows('1'), rows('one'), [rule]), kept, rule);
  // Escaped class names match the markup's own.
  assert.match(merge(rows('1', 'group-hover:x'), rows('one', 'group-hover:x'), ['.group-hover\\:x:first-child']), moved);
  assert.match(merge(rows('1', 'group-hover:x'), rows('one', 'group-hover:x'), ['.\\67 roup-hover\\:x:first-child']), moved);
  assert.match(merge(rows('1', '[&amp;&gt;*]:p-0'), rows('one', '[&amp;&gt;*]:p-0'), ['.\\[\\&\\>\\*\\]\\:p-0:first-child']), moved);
});

test('a difference at the top level copies the whole frame', () => {
  assert.equal(merge('<p>a</p>', '<p>b</p>'), '<p data-still-only="light">a</p><p data-still-only="dark">b</p>');
});

test('each copy gets ids of its own, and its references follow them', () => {
  const a = '<div class="stage"><svg fill="red"><mask id="m"></mask><rect mask="url(#m)"></rect></svg></div>';
  const b = '<div class="stage"><svg fill="blue"><mask id="m"></mask><rect mask="url(#m)"></rect></svg></div>';
  assert.equal(
    merge(a, b),
    '<div class="stage"><svg fill="red" data-still-only="light"><mask id="m-light"></mask><rect mask="url(#m-light)"></rect></svg><svg fill="blue" data-still-only="dark"><mask id="m-dark"></mask><rect mask="url(#m-dark)"></rect></svg></div>',
  );
});

test('a shared reference into a copy falls back to two whole frames', () => {
  const a = '<div class="stage"><svg><use href="#s"></use></svg><svg><symbol id="s" fill="red"></symbol></svg></div>';
  const b = '<div class="stage"><svg><use href="#s"></use></svg><svg><symbol id="s" fill="blue"></symbol></svg></div>';
  const out = merge(a, b);
  assert.match(out, /^<div class="stage" data-still-only="light">.*href="#s-light".*id="s-light".*<div class="stage" data-still-only="dark">.*href="#s-dark".*id="s-dark"/);
});

test('ids rename only where the markup defines them', () => {
  assert.equal(renameIds('<g id="a"><use href="#a"></use><use href="#b"></use><rect fill="url(#a)"></rect></g>', id => `x-${id}`), '<g id="x-a"><use href="#x-a"></use><use href="#b"></use><rect fill="url(#x-a)"></rect></g>');
});

test('markup that isn\'t well formed is refused', () => {
  assert.throws(() => parse('<div><p></div>'), /closes/);
  assert.throws(() => parse('<div>'), /ends inside/);
});

const sheet = (css: string, html: string, scope = 'still-a') => ({ css, html, scope });

test('a scene stylesheet keeps only what its stills use, scoped to them', () => {
  const html = '<div class="stage"><p class="title">Hi</p></div>';
  const css = '.title{color:red}.unused{color:blue}.title:hover{color:green}p.title::after{content:""}';
  assert.equal(stillStyles({ sheets: [sheet(css, html)], page: [], html }), ':where(.still-a) .title{color:red}:where(.still-a) p.title::after{content:""}');
});

test('each stylesheet is cut against the stills that use it, under its own scope', () => {
  const one = '<div class="stage"><p class="title">One</p></div>';
  const two = '<div class="stage"><p class="name">Two</p></div>';
  const css = stillStyles({ sheets: [sheet('.title,.name{margin:0}', one, 'still-a'), sheet('.title,.name{padding:0}', two, 'still-b')], page: [], html: one + two });
  assert.equal(css, ':where(.still-a) .title{margin:0}:where(.still-b) .name{padding:0}');
});

test('the stage\'s theme becomes the page\'s, the visitor\'s pick first', () => {
  const html = '<div class="stage" data-still-theme=""><p class="ink">x</p></div>';
  const css = stillStyles({ sheets: [sheet('.stage[data-theme=dark] .ink{color:white}', html)], page: [], html });
  assert.equal(
    css,
    ':where(:root[data-theme=dark]) :where(.still-a) .stage[data-still-theme] .ink{color:white}@media (prefers-color-scheme:dark){:where(:root:not([data-theme=light])) :where(.still-a) .stage[data-still-theme] .ink{color:white}}',
  );
});

test('a leading :root is the still itself', () => {
  const html = '<p class="ink">x</p>';
  assert.equal(stillStyles({ sheets: [sheet(':root .ink{color:red}', html)], page: [], html }), ':where(.still-a) .ink{color:red}');
});

test('custom properties nothing uses are dropped; chains of them stay', () => {
  const html = '<div class="stage" style="--inline:var(--from-inline)"><p class="ink">x</p></div>';
  const css = '.stage{--used:var(--deep);--deep:1px;--unused:2px;--from-inline:3px}.ink{margin:var(--used)}';
  assert.equal(stillStyles({ sheets: [sheet(css, html)], page: [], html }), ':where(.still-a) .stage{--used:var(--deep);--deep:1px;--from-inline:3px}:where(.still-a) .ink{margin:var(--used)}');
});

test('fonts and keyframes come along only when used and not already on the page', () => {
  const html = '<p class="ink">x</p>';
  const face = (family: string) => `@font-face{font-family:${family};src:url(/${family}.woff2)}`;
  const css = `${face('Used')}${face('Unused')}${face('Page')}@keyframes spin{to{rotate:1turn}}@keyframes idle{to{opacity:0}}.ink{font-family:Used,Page;animation:spin 1s}`;
  assert.equal(
    stillStyles({ sheets: [sheet(css, html)], page: [face('Page')], html }),
    '@font-face{font-family:Used;src:url(/Used.woff2)}@keyframes spin{to{rotate:1turn}}:where(.still-a) .ink{font-family:Used,Page;animation:spin 1s}',
  );
});

test('a family with a cut-down font sets in that one first', () => {
  const html = '<p class="ink">x</p>';
  const css = '.ink{font-family:"Uncut Sans SP",system-ui}.stage{--font:Figtree,sans-serif}';
  assert.equal(
    stillStyles({ sheets: [sheet(css, html)], page: [], html, families: { 'Uncut Sans SP': 'Uncut Sans SP still' } }),
    ':where(.still-a) .ink{font-family:"Uncut Sans SP still","Uncut Sans SP",system-ui}',
  );
});

test('nested CSS is refused rather than cut wrongly', () => {
  const html = '<p class="ink">x</p>';
  assert.throws(() => stillStyles({ sheets: [sheet('.ink{color:red;&:hover{color:blue}}', html)], page: [], html }), /Nested CSS/);
});

const project = (slug: string, hero: string | undefined, highlights: { demo?: string; frozen?: boolean }[] = []) => ({ slug, hero: { demo: hero }, highlights }) as unknown as Project;

test('home draws each hero on its card, a project page its hero and highlights', () => {
  const work = [project('mbc', 'mbc-hero', [{ demo: 'mbc-share' }, { demo: 'mbc-score', frozen: true }, {}]), project('none', undefined)];
  assert.deepEqual(cardStills(work), [{ demo: 'mbc-hero', place: 'card', frozen: false }]);
  assert.deepEqual(projectStills(work[0] as Project), [
    { demo: 'mbc-hero', place: 'page', frozen: false },
    { demo: 'mbc-share', place: 'page', frozen: false },
    { demo: 'mbc-score', place: 'page', frozen: true },
  ]);
});

test('demos measured past the budget skip their coded still', () => {
  const work = [project('simplepractice-redesign', 'spr-hero', [{ demo: 'spr-branding' }, { demo: 'mbc-system' }])];
  assert.deepEqual(cardStills(work), []);
  assert.deepEqual(projectStills(work[0] as Project), [{ demo: 'mbc-system', place: 'page', frozen: false }]);
});

test('Archive pages have stills only while After hours is on, and pages without demos drop out', () => {
  const work = [project('mbc', 'mbc-hero'), project('none', undefined)];
  const archive = [{ id: 'offsite-trip-guide', sections: [{ blocks: [{ demo: 'offsite-guide' }, { image: 'x' }] }] }] as unknown as ArchiveProject[];
  assert.deepEqual([...stillPages(work, archive, false).keys()], ['/', '/work/mbc']);
  assert.deepEqual([...stillPages(work, archive, true).keys()], ['/', '/work/mbc', '/archive/offsite-trip-guide']);
  assert.deepEqual(stillPages(work, archive, true).get('/archive/offsite-trip-guide'), [{ demo: 'offsite-guide', place: 'page', frozen: false }]);
});

test('a page\'s name in file names', () => {
  assert.equal(pageKey('/'), 'home');
  assert.equal(pageKey('/work/mbc'), 'work-mbc');
  assert.equal(pageKey('/archive/offsite-trip-guide/'), 'archive-offsite-trip-guide');
});
