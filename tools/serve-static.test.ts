import assert from 'node:assert/strict';
import { chmodSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { get, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { byteRange, createStaticServer, isInside } from './serve-static.ts';

const MARKER = 'outside the output';
const dir = mkdtempSync(join(tmpdir(), 'serve-static-'));
const client = join(dir, 'client');
let server: Server;
let port = 0;

const write = (path: string, body: string) => {
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, body);
};

const listen = (s: Server) =>
  new Promise<number>(resolve => s.listen(0, '127.0.0.1', () => resolve((s.address() as AddressInfo).port)));

const close = (s: Server) => new Promise<void>(resolve => s.close(() => resolve()));

// http.get with an explicit path sends the bytes as written; fetch and URL would normalize them first.
const request = (path: string, to = port, headers: Record<string, string> = {}) =>
  new Promise<{ status: number; type: string; range: string; body: string }>((resolve, reject) => {
    get({ host: '127.0.0.1', port: to, path, agent: false, headers }, res => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', chunk => { body += chunk; });
      res.on('end', () => resolve({ status: res.statusCode ?? 0, type: res.headers['content-type'] ?? '', range: res.headers['content-range'] ?? '', body }));
    }).on('error', reject);
  });

before(async () => {
  write(join(client, 'index.html'), '<h1>home</h1>');
  write(join(client, '404.html'), '<h1>not found</h1>');
  write(join(client, 'work/gummygrab/index.html'), '<h1>gummygrab</h1>');
  write(join(client, 'assets/app.js'), 'export {};');
  write(join(client, 'assets/track.m4a'), '0123456789');
  write(join(dir, 'client-qa-marker.txt'), MARKER);
  symlinkSync(join(dir, 'client-qa-marker.txt'), join(client, 'escape.txt'));
  symlinkSync(dir, join(client, 'outside'));
  server = createStaticServer(client);
  port = await listen(server);
});

after(async () => {
  await close(server);
  rmSync(dir, { recursive: true, force: true });
});

test('isInside needs a separator boundary', () => {
  assert.equal(isInside('/a/client', '/a/client'), true);
  assert.equal(isInside('/a/client', '/a/client/x.html'), true);
  assert.equal(isInside('/a/client', '/a/client/..x.html'), true);
  assert.equal(isInside('/a/client', '/a/client-qa-marker.txt'), false);
  assert.equal(isInside('/a/client', '/a'), false);
});

test('serves files, directory index pages and the 404 page', async () => {
  const home = await request('/');
  assert.equal(home.status, 200);
  assert.match(home.type, /^text\/html/);
  assert.equal(home.body, '<h1>home</h1>');

  const script = await request('/assets/app.js');
  assert.equal(script.status, 200);
  assert.match(script.type, /^text\/javascript/);

  for (const path of ['/work/gummygrab', '/work/gummygrab/']) {
    const page = await request(path);
    assert.equal(page.status, 200, path);
    assert.equal(page.body, '<h1>gummygrab</h1>', path);
  }

  const missing = await request('/nope');
  assert.equal(missing.status, 404);
  assert.equal(missing.body, '<h1>not found</h1>');
  assert.equal((await request('/index.html/x')).status, 404);
  assert.equal((await request(`/${'a'.repeat(5000)}`)).status, 404);
});

test('byteRange reads one range of bytes', () => {
  assert.deepEqual(byteRange('bytes=0-', 10), [0, 9]);
  assert.deepEqual(byteRange('bytes=2-5', 10), [2, 5]);
  assert.deepEqual(byteRange('bytes=4-99', 10), [4, 9]);
  assert.deepEqual(byteRange('bytes=-3', 10), [7, 9]);
  assert.equal(byteRange('bytes=10-', 10), 'unsatisfiable');
  assert.equal(byteRange(undefined, 10), null);
  assert.equal(byteRange('bytes=0-1,4-5', 10), null);
  assert.equal(byteRange('bytes=5-2', 10), null);
});

test('audio is served as audio/mp4, in parts when a range is asked for', async () => {
  const whole = await request('/assets/track.m4a');
  assert.equal(whole.status, 200);
  assert.equal(whole.type, 'audio/mp4');
  assert.equal(whole.body, '0123456789');

  const part = await request('/assets/track.m4a', port, { range: 'bytes=2-5' });
  assert.equal(part.status, 206);
  assert.equal(part.range, 'bytes 2-5/10');
  assert.equal(part.body, '2345');

  assert.equal((await request('/assets/track.m4a', port, { range: 'bytes=10-' })).status, 416);
  // The 404 page is never sent in parts.
  assert.equal((await request('/nope', port, { range: 'bytes=0-1' })).status, 404);
});

test('paths that leave the output get a 400 and never reach a sibling file', async () => {
  for (const path of ['/%2e%2e%2fclient-qa-marker.txt', '/..%2fclient-qa-marker.txt', '/%2E%2E%2Fclient-qa-marker.txt']) {
    const res = await request(path);
    assert.equal(res.status, 400, path);
    assert.ok(!res.body.includes(MARKER), path);
  }
});

test('symlinks out of the output count as missing', async () => {
  for (const path of ['/escape.txt', '/outside/client-qa-marker.txt']) {
    const res = await request(path);
    assert.equal(res.status, 404, path);
    assert.ok(!res.body.includes(MARKER), path);
  }
});

test('malformed escapes and NUL bytes get a 400 and the server keeps running', async () => {
  assert.equal((await request('/%ZZ')).status, 400);
  assert.equal((await request('/')).status, 200);
  assert.equal((await request('/%00')).status, 400);
  assert.equal((await request('/index.html%00.js')).status, 400);
  assert.equal((await request('/')).status, 200);
});

test('a file that cannot be read gets a 500 and the server keeps running', { skip: process.getuid?.() === 0 }, async () => {
  write(join(client, 'locked.txt'), 'secret');
  chmodSync(join(client, 'locked.txt'), 0o000);
  assert.equal((await request('/locked.txt')).status, 500);
  assert.equal((await request('/')).status, 200);
});

test('an output without 404.html still answers unknown paths with a 404', async () => {
  const bare = join(dir, 'bare');
  write(join(bare, 'index.html'), '<h1>bare</h1>');
  const s = createStaticServer(bare);
  const to = await listen(s);
  try {
    assert.equal((await request('/nope', to)).status, 404);
    assert.equal((await request('/', to)).status, 200);
  } finally {
    await close(s);
  }
});

test('caches the hashed assets for a year and checks everything else', async () => {
  const { cacheControl } = await import('./serve-static.ts');
  assert.equal(cacheControl('/site', '/site/assets/app-AbCd1234.js'), 'public, max-age=31536000, immutable');
  assert.equal(cacheControl('/site', '/site/work/mbc/index.html'), 'public, max-age=0, must-revalidate');
  assert.equal(cacheControl('/site', '/site/resume.pdf'), 'public, max-age=0, must-revalidate');
  assert.equal(cacheControl('/site', undefined), 'public, max-age=0, must-revalidate');
});
