// Each scene's files, as the build lists them, and fetching them before a scene's
// code runs, so a download that fails can be tried again (Safari remembers a
// failed module import).
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { sceneFiles } from '../scene-files.ts';

test("a scene's files are its chunk's and every chunk it imports, code and stylesheets", () => {
  const scenes = sceneFiles({
    '../../scenes/demo/src/index.ts': { file: 'assets/index-a.js', imports: ['_shared.js'], css: ['assets/index-a.css'], assets: ['assets/shot-a.avif'] } as never,
    '_shared.js': { file: 'assets/shared-b.js', css: ['assets/shared-b.css'], imports: ['_jsx.js'] },
    '_jsx.js': { file: 'assets/jsx-c.js' },
    'app/root.tsx': { file: 'assets/root-d.js' },
  });
  assert.deepEqual(Object.keys(scenes), ['demo']);
  assert.deepEqual(scenes.demo?.css, ['/assets/index-a.css', '/assets/shared-b.css']);
  assert.deepEqual(new Set(scenes.demo?.files), new Set(['/assets/index-a.js', '/assets/shared-b.js', '/assets/jsx-c.js', '/assets/index-a.css', '/assets/shared-b.css']));
});

// A fresh copy of the page module for each test: it keeps what it fetched for the visit.
let copy = 0;
const fresh = async () => (await import(`../app/scene-files.ts?copy=${++copy}`)) as typeof import('../app/scene-files.ts');

type Answer = { status: number; body?: string } | Error;
const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

/** A fetch that answers each URL from a queue, and counts the asks. */
function serve(answers: Record<string, Answer[]>) {
  const asked: string[] = [];
  globalThis.fetch = (async (input: string) => {
    asked.push(input);
    const next = answers[input]?.shift() ?? { status: 200, body: '' };
    if (next instanceof Error) throw next;
    return new Response(next.body ?? '', { status: next.status });
  }) as typeof fetch;
  return asked;
}

const LIST = JSON.stringify({ demo: { files: ['/assets/a.js', '/assets/a.css'], css: ['/assets/a.css'] } });

test("a scene's files are fetched, and one that failed is fetched again on the next try", async () => {
  const { prefetchScene } = await fresh();
  const asked = serve({ '/scene-files.json': [{ status: 200, body: LIST }], '/assets/a.js': [new Error('offline')] });
  await assert.rejects(prefetchScene('demo'));
  await prefetchScene('demo');
  assert.deepEqual(asked.filter(url => url === '/assets/a.js').length, 2);
  assert.deepEqual(asked.filter(url => url === '/assets/a.css').length, 1, 'a file that arrived is kept');
  assert.deepEqual(asked.filter(url => url === '/scene-files.json').length, 1);
});

test('a list that failed to download is asked for again', async () => {
  const { prefetchScene } = await fresh();
  const asked = serve({ '/scene-files.json': [{ status: 503 }, { status: 200, body: LIST }] });
  await assert.rejects(prefetchScene('demo'));
  await prefetchScene('demo');
  assert.equal(asked.filter(url => url === '/scene-files.json').length, 2);
  assert.ok(asked.includes('/assets/a.js'));
});

test('without a list, as on the dev server, a scene loads straight away', async () => {
  const { prefetchScene } = await fresh();
  const asked = serve({ '/scene-files.json': [{ status: 404 }] });
  await prefetchScene('demo');
  assert.deepEqual(asked, ['/scene-files.json']);
});

test('a file that answers with an error status counts as failed', async () => {
  const { prefetchScene } = await fresh();
  serve({ '/scene-files.json': [{ status: 200, body: LIST }], '/assets/a.css': [{ status: 500 }] });
  await assert.rejects(prefetchScene('demo'));
});
