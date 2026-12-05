// The build puts each page's stylesheets ahead of its scripts (head-order.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stylesheetAfterScripts, stylesheetsFirst } from '../head-order.ts';

const page = (head: string, body = '<p>Hi</p>') => `<!DOCTYPE html><html><head><meta charSet="utf-8"/>${head}</head><body>${body}</body></html>`;

test('stylesheets move, in order, to just before the first modulepreload', () => {
  const before = page('<link rel="preload" href="/font.woff2" as="font"/><link rel="modulepreload" href="/a.js"/><link rel="modulepreload" href="/b.js"/><link rel="stylesheet" href="/root.css"/><link rel="stylesheet" href="/shared.css#"/><script>x</script>');
  const after = page('<link rel="preload" href="/font.woff2" as="font"/><link rel="stylesheet" href="/root.css"/><link rel="stylesheet" href="/shared.css#"/><link rel="modulepreload" href="/a.js"/><link rel="modulepreload" href="/b.js"/><script>x</script>');
  assert.ok(stylesheetAfterScripts(before));
  assert.equal(stylesheetsFirst(before), after);
  assert.ok(!stylesheetAfterScripts(after));
  assert.equal(stylesheetsFirst(after), after, 'a second pass changes nothing');
});

test('a stylesheet already ahead stays where it is, and the body is left alone', () => {
  const html = page('<link rel="stylesheet" href="/early.css"/><link rel="modulepreload" href="/a.js"/><link href="/late.css" rel="stylesheet"/>', '<link rel="stylesheet" href="/body.css"/>');
  assert.equal(stylesheetsFirst(html), page('<link rel="stylesheet" href="/early.css"/><link href="/late.css" rel="stylesheet"/><link rel="modulepreload" href="/a.js"/>', '<link rel="stylesheet" href="/body.css"/>'));
});

test('a page without scripts or without stylesheets is unchanged', () => {
  for (const html of [page('<link rel="stylesheet" href="/a.css"/>'), page('<link rel="modulepreload" href="/a.js"/>'), '<p>no head</p>']) assert.equal(stylesheetsFirst(html), html);
});
