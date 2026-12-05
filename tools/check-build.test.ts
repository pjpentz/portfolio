import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { playlist } from '../content/src/playlist.ts';
import { checkBuild, unhashed } from './check-build.ts';

function build(files: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), 'check-build-'));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(join(dir, path, '..'), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  return dir;
}
const songs = Object.fromEntries(playlist.map(track => [`assets/${track.file.replace('.m4a', '-AbCd1234.m4a')}`, '']));

test('unhashed drops the hash Vite adds', () => {
  assert.equal(unhashed('lofi-vibes-01-Dh6gxKKD.m4a'), 'lofi-vibes-01.m4a');
  assert.equal(unhashed('chillstep-guitar-02-edit-a_B-c1d2.m4a'), 'chillstep-guitar-02-edit.m4a');
});

test('a clean build passes', () => {
  const dir = build({ 'index.html': '<p>Hi</p>', 'scene-files.json': '{}', 'assets/app-x1y2z3w4.js': 'const story = "launch"', ...songs });
  assert.deepEqual(checkBuild(dir), []);
  rmSync(dir, { recursive: true });
});

test('a fact-check list in the JavaScript fails', () => {
  const dir = build({ 'scene-files.json': '{}', 'assets/onScreen-kmHCxDyL.js': 'x={unconfirmed:["The year"]}', ...songs });
  assert.equal(checkBuild(dir).length, 1);
  rmSync(dir, { recursive: true });
});

test('a song outside the playlist fails, and so does a missing one', () => {
  const [first, ...rest] = Object.keys(songs);
  assert.ok(first);
  const dir = build({ 'scene-files.json': '{}', ...Object.fromEntries(rest.map(path => [path, ''])), 'assets/house-melodic-01-AbCd1234.m4a': '' });
  const problems = checkBuild(dir);
  assert.equal(problems.length, 2);
  assert.ok(problems.some(p => p.startsWith('house-melodic-01.m4a ships')));
  rmSync(dir, { recursive: true });
});

test('a build without scene-files.json fails', () => {
  const dir = build({ 'index.html': '', ...songs });
  assert.ok(checkBuild(dir).some(p => p.startsWith('scene-files.json is missing')));
  rmSync(dir, { recursive: true });
});

test('a page that names a stylesheet after a script fails', () => {
  const head = (links: string) => `<html><head>${links}</head><body><link rel="stylesheet" href="/late.css"/></body></html>`;
  const dir = build({ 'scene-files.json': '{}', 'index.html': head('<link rel="stylesheet" href="/a.css"/><link rel="modulepreload" href="/a.js"/>'), 'work/index.html': head('<link rel="modulepreload" href="/a.js"/><link rel="stylesheet" href="/a.css"/>'), ...songs });
  assert.deepEqual(checkBuild(dir), [`${join('work', 'index.html')} names a stylesheet after a script in its head: a slow connection would paint later (apps/site/head-order.ts).`]);
  rmSync(dir, { recursive: true });
});

test('a page that points at a file on the build machine fails', () => {
  const dir = build({ 'scene-files.json': '{}', 'work/index.html': '<img src="file:///Users/someone/site/build/server/assets/x.avif">', ...songs });
  assert.equal(checkBuild(dir).length, 1);
  assert.match(checkBuild(dir)[0] ?? '', /file on the machine that built it/);
  rmSync(dir, { recursive: true });
});
