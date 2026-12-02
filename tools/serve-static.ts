// Serves the built site the way Vercel and Cloudflare Pages do, to check the
// static output before deploying. Run with Node 22.22+ after `pnpm build`.
//
//   node tools/serve-static.ts                  http://127.0.0.1:5191
//   node tools/serve-static.ts --host           also on the local network, for a phone
//
// Lookup order: the exact file, then <path>/index.html, then 404.html with a
// 404 status. Unlike `vite preview`, unknown paths never fall back to the home page.
// Malformed paths and paths that leave the output get a 400. A file whose real
// path leaves the output, such as a symlink out of it, counts as missing.
// A single byte range gets a 206, as static hosts send for audio and video:
// Safari won't play media from a server that can't send part of a file.
import { createReadStream, realpathSync, statSync } from 'node:fs';
import { createServer, STATUS_CODES, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { networkInterfaces } from 'node:os';
import { extname, isAbsolute, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.data': 'text/x-script',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
  '.mp4': 'video/mp4',
  '.m4a': 'audio/mp4',
};

// The root itself or a descendant, across a separator: /a/client-qa is not inside /a/client.
export const isInside = (root: string, path: string): boolean => {
  const rel = relative(root, path);
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel));
};

/**
 * Caching as vercel.json sets it: a year for the hashed files in /assets, and a
 * check every visit for everything else. Without it, a page change on a slow
 * connection draws before its styles arrive, since React Router's early fetch of
 * them can't be reused, which the real site never does.
 */
export const cacheControl = (root: string, file: string | undefined): string =>
  file && relative(root, file).split(sep)[0] === 'assets' ? 'public, max-age=31536000, immutable' : 'public, max-age=0, must-revalidate';

const send = (res: ServerResponse, status: number) => {
  res.writeHead(status, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' });
  res.end(STATUS_CODES[status]);
};

/**
 * The bytes a Range header asks for, as [start, end] inclusive; null for none or one
 * this server doesn't serve (several ranges, other units), which gets the whole file;
 * 'unsatisfiable' for one that starts past the end.
 */
export function byteRange(header: string | undefined, size: number): [number, number] | 'unsatisfiable' | null {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header?.trim() ?? '');
  if (!match || (!match[1] && !match[2])) return null;
  if (!match[1]) {
    const last = Math.min(Number(match[2]), size);
    return last > 0 ? [size - last, size - 1] : 'unsatisfiable';
  }
  const start = Number(match[1]);
  const end = match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (start >= size) return 'unsatisfiable';
  return end < start ? null : [start, end];
}

const fail = (res: ServerResponse) => {
  if (res.headersSent) res.destroy();
  else send(res, 500);
};

export function createStaticServer(root: string): Server {
  const base = realpathSync(root);

  // A regular file whose real path stays inside the output. Lookup errors,
  // such as a name too long, count as missing.
  const servable = (path: string) => {
    try {
      return statSync(path, { throwIfNoEntry: false })?.isFile() && isInside(base, realpathSync(path)) ? path : undefined;
    } catch {
      return undefined;
    }
  };

  const handle = (req: IncomingMessage, res: ServerResponse) => {
    let pathname: string;
    try {
      pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
    } catch {
      send(res, 400);
      return;
    }
    const local = join(base, pathname);
    if (pathname.includes('\0') || !isInside(base, local)) {
      send(res, 400);
      return;
    }
    const found = servable(local) ?? servable(join(local, 'index.html'));
    const file = found ?? servable(join(base, '404.html'));
    if (!file) {
      send(res, 404);
      return;
    }
    const type = TYPES[extname(file)] ?? 'application/octet-stream';
    const size = statSync(file).size;
    const range = found ? byteRange(req.headers.range, size) : null;
    if (range === 'unsatisfiable') {
      res.writeHead(416, { 'content-range': `bytes */${size}`, 'cache-control': 'no-store' });
      res.end();
      return;
    }
    const stream = range ? createReadStream(file, { start: range[0], end: range[1] }) : createReadStream(file);
    stream.on('open', () => {
      res.writeHead(range ? 206 : found ? 200 : 404, {
        'content-type': type,
        'cache-control': cacheControl(base, found),
        ...(found ? { 'accept-ranges': 'bytes' } : {}),
        ...(range ? { 'content-range': `bytes ${range[0]}-${range[1]}/${size}`, 'content-length': String(range[1] - range[0] + 1) } : {}),
      });
      stream.pipe(res);
    });
    stream.on('error', () => fail(res));
    res.on('close', () => stream.destroy());
  };

  return createServer((req, res) => {
    try {
      handle(req, res);
    } catch {
      fail(res);
    }
  });
}

if (import.meta.main) {
  const root = fileURLToPath(new URL('../apps/site/build/client', import.meta.url));
  const lan = process.argv.includes('--host');
  const port = Number(process.env.PORT ?? 5191);
  if (!statSync(root, { throwIfNoEntry: false })?.isDirectory()) {
    console.error('No build at apps/site/build/client. Run `pnpm build` first.');
    process.exit(1);
  }
  createStaticServer(root).listen(port, lan ? '0.0.0.0' : '127.0.0.1', () => {
    console.log(`Serving apps/site/build/client at http://127.0.0.1:${port}`);
    if (lan) {
      const addresses = Object.values(networkInterfaces()).flat().filter(a => a?.family === 'IPv4' && !a.internal);
      for (const a of addresses) console.log(`On your network: http://${a?.address}:${port}`);
    }
  });
}
