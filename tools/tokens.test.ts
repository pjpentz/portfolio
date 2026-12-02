import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { generate, parse, type LastSync, type Snapshot } from './tokens.ts';

const fixture = () => parse(readFileSync(new URL('../packages/tokens/figma.json', import.meta.url), 'utf8'));
const variable = (snapshot: Snapshot, name: string) => {
  const hit = snapshot.collections.flatMap(c => c.variables).find(v => v.name === name);
  assert.ok(hit, `Fixture must include ${name}`);
  return hit;
};

test('the Figma snapshot regenerates the checked-in CSS and TypeScript exactly', () => {
  const sync = JSON.parse(readFileSync(new URL('../packages/tokens/last-sync.json', import.meta.url), 'utf8')) as LastSync | null;
  const output = generate(fixture(), sync);
  assert.equal(output.css, readFileSync(new URL('../packages/tokens/src/tokens.css', import.meta.url), 'utf8'));
  assert.equal(output.ts, readFileSync(new URL('../packages/tokens/src/tokens.ts', import.meta.url), 'utf8'));
});

test('invalid exports are rejected before generating replacement files', () => {
  const snapshot = fixture();
  variable(snapshot, 'space/16').values = ['sixteen'];
  assert.throws(() => parse(JSON.stringify(snapshot)), /expected a finite number/);
  variable(snapshot, 'space/16').values = [];
  assert.throws(() => parse(JSON.stringify(snapshot)), /one value per mode/);
});

test('ambiguous Figma variable names and CSS identifiers cannot silently overwrite tokens', () => {
  const snapshot = fixture();
  const first = variable(snapshot, 'space/16');
  variable(snapshot, 'space/24').name = first.name;
  assert.throws(() => parse(JSON.stringify(snapshot)), /duplicate names/);
  const collision = fixture();
  variable(collision, 'space/24').code = variable(collision, 'space/16').code;
  assert.throws(() => generate(collision, null), /Duplicate generated identifier --space-16/);
});

test('circular, missing and incompatible aliases produce actionable errors', () => {
  const snapshot = fixture();
  variable(snapshot, 'space/16').values = ['{space/24}'];
  variable(snapshot, 'space/24').values = ['{space/16}'];
  assert.throws(() => generate(snapshot, null), /Circular token alias: .*space\/16.*space\/24/);
  variable(snapshot, 'space/24').values = ['{missing/token}'];
  assert.throws(() => generate(snapshot, null), /Unknown variable missing\/token/);
  variable(snapshot, 'space/24').values = ['{gray/0}'];
  assert.throws(() => generate(snapshot, null), /points to gray\/0 \(color\)/);
});

test('device mappings follow mode names even when Figma lists Desktop first', () => {
  const output = generate(fixture(), null).css;
  assert.match(output, /\/\* Layout: Desktop, Tablet, Mobile \*\/\n:root \{\n  --layout-gutter: var\(--space-16\)/);
  assert.match(output, /\[data-layout='desktop'\] \{\n  --layout-gutter: var\(--space-24\)/);
});

test('Figma percentage tracking produces valid CSS letter spacing', () => {
  const snapshot = fixture();
  const style = snapshot.textStyles.find(s => s.name === 'display');
  assert.ok(style);
  style.tracking = '-4%';
  delete style.bound.letterSpacing;
  const output = generate(parse(JSON.stringify(snapshot)), null).css;
  assert.match(output, /\.type-display \{[^}]*letter-spacing: -0\.04em;/);
});
