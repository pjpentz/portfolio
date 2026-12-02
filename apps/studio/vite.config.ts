import { execFileSync } from 'node:child_process';
import { createReadStream, existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { dirname, join } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

export default defineConfig({ plugins: [react(), saveLayouts(), musicTakes()] });

const SCENES = new URL('../../scenes/', import.meta.url);

/**
 * The music board's files (?view=music), from .music in the main checkout, where
 * tools/music-generate.ts puts every take so all worktrees share them. Dev server only.
 *
 *   GET  /__studio/music/takes                    every take's record, with a url to play it
 *   GET  /__studio/music/file/<channel>/<file>    the audio, with ranges so it can seek
 *   GET  /__studio/music/picks                    Patrick's keep and cut marks
 *   POST /__studio/music/picks { file, pick }     marks one take: "keep", "cut" or null
 *   GET  /__studio/music/set                      each channel's curated set, in play order
 */
function musicTakes(): Plugin {
  const main = dirname(execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8' }).trim());
  const candidates = join(main, '.music', 'candidates');
  const picksFile = join(main, '.music', 'picks.json');
  const setFile = join(main, '.music', 'set.json');
  const readPicks = (): Record<string, string> => (existsSync(picksFile) ? JSON.parse(readFileSync(picksFile, 'utf8')) as Record<string, string> : {});
  return {
    name: 'studio-music-takes',
    configureServer(server) {
      server.middlewares.use('/__studio/music', (req, res) => {
        const path = (req.url ?? '/').split('?')[0] ?? '/';
        try {
          if (path === '/takes') {
            const takes = !existsSync(candidates) ? [] : readdirSync(candidates).flatMap(channel => {
              const dir = join(candidates, channel);
              if (!statSync(dir).isDirectory()) return [];
              return readdirSync(dir).filter(name => name.endsWith('.json')).map(name => {
                const take = JSON.parse(readFileSync(join(dir, name), 'utf8')) as { file: string };
                return { ...take, url: `/__studio/music/file/${channel}/${take.file}` };
              });
            });
            return json(res, takes);
          }
          if (path === '/picks' && req.method === 'POST') {
            if (!sameOrigin(req)) return reply(res, 403, 'Cross-origin request refused');
            return void read(req).then(text => {
              const body: unknown = JSON.parse(text);
              if (!isRecord(body) || typeof body.file !== 'string' || !(body.pick === 'keep' || body.pick === 'cut' || body.pick === null)) return reply(res, 400, 'Expected { file, pick }');
              const picks = readPicks();
              if (body.pick === null) delete picks[body.file];
              else picks[body.file] = body.pick;
              writeFileSync(picksFile, `${JSON.stringify(picks, null, 2)}\n`);
              json(res, picks);
            }).catch((error: unknown) => reply(res, 500, String(error)));
          }
          if (path === '/picks') return json(res, readPicks());
          if (path === '/set') return json(res, existsSync(setFile) ? JSON.parse(readFileSync(setFile, 'utf8')) : {});
          const file = /^\/file\/([a-z]+)\/([a-z0-9-]+\.mp3)$/.exec(path);
          if (file) return stream(req, res, join(candidates, file[1] ?? '', file[2] ?? ''));
          reply(res, 404, 'Not found');
        } catch (error) {
          reply(res, 500, error instanceof Error ? error.message : String(error));
        }
      });
    },
  };
}

/** A file, or the byte range asked for, so an audio element can seek. */
function stream(req: IncomingMessage, res: ServerResponse, path: string) {
  if (!existsSync(path)) return reply(res, 404, 'No such take');
  const size = statSync(path).size;
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
  res.setHeader('content-type', 'audio/mpeg');
  res.setHeader('accept-ranges', 'bytes');
  if (!range) {
    res.setHeader('content-length', size);
    return void createReadStream(path).pipe(res);
  }
  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(size - 1, Number(range[2])) : size - 1;
  res.statusCode = 206;
  res.setHeader('content-range', `bytes ${start}-${end}/${size}`);
  res.setHeader('content-length', end - start + 1);
  createReadStream(path, { start, end }).pipe(res);
}

function json(res: ServerResponse, value: unknown) {
  res.setHeader('content-type', 'application/json');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify(value));
}

/**
 * POST /__studio/layout { scene, layout } writes scenes/<scene>/src/layout.ts, the
 * measured targets the scene ships so visitors' browsers don't measure. Dev server only.
 */
function saveLayouts(): Plugin {
  return {
    name: 'studio-save-layouts',
    configureServer(server) {
      server.middlewares.use('/__studio/layout', (req, res) => {
        handle(req, res).catch((error: unknown) => reply(res, 500, error instanceof Error ? error.message : String(error)));
      });
    },
  };
}

/** Only the studio page itself may write files: a request with no Origin, or another one, is refused. */
function sameOrigin(req: IncomingMessage) {
  try {
    return new URL(req.headers.origin ?? '').host === req.headers.host;
  } catch {
    return false;
  }
}

async function handle(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') return reply(res, 405, 'POST only');
  if (!sameOrigin(req)) return reply(res, 403, 'Cross-origin request refused');
  const body: unknown = JSON.parse(await read(req));
  if (!isRecord(body) || typeof body.scene !== 'string' || !/^[a-z0-9-]+$/.test(body.scene)) return reply(res, 400, 'Expected a scene id');
  const dir = new URL(`${body.scene}/src/`, SCENES);
  if (!existsSync(dir)) return reply(res, 404, `No scenes/${body.scene}/src folder`);
  const problem = layoutProblem(body.layout);
  if (problem) return reply(res, 400, problem);
  writeFileSync(new URL('layout.ts', dir), format(body.layout as Snapshot[]));
  reply(res, 200, `scenes/${body.scene}/src/layout.ts`);
}

type Box = { rect: { x: number; y: number; width: number; height: number }; cursor?: string; layer: number; modal?: boolean };
type Snapshot = { t: number; targets: Record<string, Box> };

function layoutProblem(layout: unknown): string | null {
  if (!Array.isArray(layout) || layout.length === 0) return 'Expected a non-empty layout';
  for (const snapshot of layout) {
    if (!isRecord(snapshot) || !finite(snapshot.t) || !isRecord(snapshot.targets)) return 'Each snapshot needs t and targets';
    for (const box of Object.values(snapshot.targets)) {
      if (!isRecord(box) || !isRecord(box.rect) || !finite(box.layer)) return 'Each target needs rect and layer';
      const { x, y, width, height } = box.rect;
      if (![x, y, width, height].every(finite)) return 'Target rects must be finite numbers';
      if (box.cursor !== undefined && typeof box.cursor !== 'string') return 'Target cursor must be a string';
      if (box.modal !== undefined && box.modal !== true) return 'Target modal must be true when present';
    }
  }
  return null;
}

/** One target per line, so a moved target is a one-line diff. */
function format(layout: Snapshot[]): string {
  const quote = (text: string) => `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
  const key = (name: string) => (/^[A-Za-z_$][\w$]*$/.test(name) ? name : quote(name));
  const box = ({ rect, cursor, layer, modal }: Box) =>
    `{ rect: { x: ${rect.x}, y: ${rect.y}, width: ${rect.width}, height: ${rect.height} }, ${cursor ? `cursor: ${quote(cursor)}, ` : ''}layer: ${layer}${modal ? ', modal: true' : ''} }`;
  const snapshots = layout.map(s => [
    `  {`,
    `    t: ${s.t},`,
    `    targets: {`,
    ...Object.entries(s.targets).map(([name, b]) => `      ${key(name)}: ${box(b)},`),
    `    },`,
    `  },`,
  ].join('\n'));
  return [
    '// Generated by the studio from measured targets. Do not edit by hand: open the',
    '// scene in the studio and press Save layout under the checks.',
    "import type { Layout } from '@portfolio/demo-engine';",
    '',
    'export const layout: Layout = [',
    ...snapshots,
    '];',
    '',
  ].join('\n');
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

function read(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = '';
    req.setEncoding('utf8');
    req.on('data', chunk => {
      data += chunk;
      if (data.length > 2_000_000) reject(new Error('Layout too large'));
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

function reply(res: ServerResponse, status: number, message: string) {
  res.statusCode = status;
  res.setHeader('content-type', 'text/plain; charset=utf-8');
  res.end(message);
}
