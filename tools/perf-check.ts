// Measures coded demo loading and playback performance on the built site over
// real network and CPU throttling, with Vercel-style Brotli compression and
// caching. Run after `pnpm build`:
//
//   node tools/perf-check.ts
//   node tools/perf-check.ts --profiles fast,slow4g,slow3g --routes /,/work/mbc
//   node tools/perf-check.ts --drop --json /tmp/baseline.json
//   node tools/perf-check.ts --dir /tmp/main-build --runs 3 --direct
//
// --runs repeats every route and prints medians. --direct adds a fresh visit
// that scrolls straight to the page's fourth demo as soon as it exists. Where a
// page has the Music button, each visit ends by pressing it and reading the
// press's latency from Event Timing. Medians over the roadmap's budget (LCP
// 2.5 s, interactions 200 ms) are listed at the end.
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, constants as zlibConstants } from 'node:zlib';
import { launchChrome, type Chrome } from './chrome.ts';
import { cacheControl, isInside } from './serve-static.ts';

type ProfileName = 'fast' | 'slow4g' | 'slow3g';
type Profile = {
  name: ProfileName;
  latency: number;
  downloadBytesPerSec: number;
  uploadBytesPerSec: number;
  cpuRate: number;
  timeoutMs: number;
};

const PROFILES: Record<ProfileName, Profile> = {
  fast: { name: 'fast', latency: 0, downloadBytesPerSec: -1, uploadBytesPerSec: -1, cpuRate: 1, timeoutMs: 12000 },
  // Slow 4G: 1.6 Mbps down, 750 kbps up, 150 ms RTT, 4x mobile CPU
  slow4g: { name: 'slow4g', latency: 150, downloadBytesPerSec: 200 * 1024, uploadBytesPerSec: 94 * 1024, cpuRate: 4, timeoutMs: 25000 },
  // Slow 3G: 400 kbps down, 400 kbps up, 400 ms RTT, 4x mobile CPU
  slow3g: { name: 'slow3g', latency: 400, downloadBytesPerSec: 50 * 1024, uploadBytesPerSec: 50 * 1024, cpuRate: 4, timeoutMs: 45000 },
};

const DEFAULT_ROUTES = [
  '/',
  '/work/mbc',
  '/work/simplepractice-redesign',
  '/work/saywave',
  '/work/practice-simulator',
  '/work/gummygrab',
  '/archive/offsite-trip-guide',
];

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
  '.mp4': 'video/mp4',
  '.m4a': 'audio/mp4',
};

const COMPRESSIBLE = new Set(['.html', '.js', '.css', '.json', '.svg', '.data']);

function startBrotliServer(root: string): Promise<{ url: string; close: () => Promise<void> }> {
  const brCache = new Map<string, Buffer>();
  const server = createServer((req: IncomingMessage, res: ServerResponse) => {
    const pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://127.0.0.1').pathname);
    const local = join(root, pathname);
    if (!isInside(root, local)) {
      res.writeHead(400).end();
      return;
    }
    const candidate = statSync(local, { throwIfNoEntry: false })?.isFile()
      ? local
      : statSync(join(local, 'index.html'), { throwIfNoEntry: false })?.isFile()
        ? join(local, 'index.html')
        : undefined;
    const file = candidate ?? join(root, '404.html');
    const ext = extname(file);
    const raw = readFileSync(file);
    const acceptBr = String(req.headers['accept-encoding'] ?? '').includes('br');
    const useBr = acceptBr && COMPRESSIBLE.has(ext);
    let body: Buffer = raw;
    if (useBr) {
      let cached = brCache.get(file);
      if (!cached) {
        cached = brotliCompressSync(raw, { params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 6 } });
        brCache.set(file, cached);
      }
      body = cached;
    }
    res.writeHead(candidate ? 200 : 404, {
      'content-type': TYPES[ext] ?? 'application/octet-stream',
      'cache-control': cacheControl(root, candidate),
      'content-length': String(body.length),
      ...(useBr ? { 'content-encoding': 'br', vary: 'Accept-Encoding' } : {}),
    });
    res.end(body);
  });
  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (!address || typeof address === 'string') {
        reject(new Error('Could not bind server'));
        return;
      }
      resolve({
        url: `http://127.0.0.1:${address.port}`,
        close: () => new Promise(done => server.close(() => done())),
      });
    });
  });
}

type HighlightResult = {
  index: number;
  readyMs: number | null;
  sawPlaceholder: boolean;
  /** Loading feedback the visitor could see: the breathing frame, or the pill over a still. */
  sawBreathing: boolean;
  sawPill: boolean;
};

type DirectResult = {
  index: number;
  readyMs: number | null;
};

type RouteMeasurement = {
  route: string;
  profile: ProfileName;
  fcpMs: number | null;
  lcpMs: number | null;
  stillMs: number | null;
  /** Whether the hero's still was markup the page shipped (coded) or an image. */
  stillKind: 'coded' | 'image' | null;
  /** When the hero's breathing frame, and its loading pill, first showed; null if never. */
  heroBreathedMs: number | null;
  heroPillMs: number | null;
  firstDemoMountMs: number | null;
  heroReadyMs: number | null;
  heroPlayMs: number | null;
  wireBeforeHeroKB: number;
  totalWireKB: number;
  networkReqs: number;
  duplicateNetworkUrls: string[];
  failedReqs: number;
  fps: number | null;
  maxFrameGapMs: number | null;
  highlights: HighlightResult[];
  direct: DirectResult | null;
  /** The Music press's latency; 0 when it came in under Event Timing's 16 ms floor, null on a page without the button. */
  interactionMs: number | null;
};

const BUDGET = { lcpMs: 2500, interactionMs: 200 };

const sleep = (ms: number) => new Promise(done => setTimeout(done, ms));

// In-page JavaScript for the hero: the page's first demo, and its stage once it's
// ready. Scoped to that one demo, so a highlight that's ready first can't stand in.
const HERO_HOST = `document.querySelector('.demo-playback, .hero-playback')`;
const HERO_READY = `${HERO_HOST}?.querySelector('.hero-playback-stage[data-ready], .demo-playback-stage[data-ready]')`;
// A live scene's stage. A coded still is a .demo-stage too, drawn into the
// page's HTML before any scene code runs, so only a stage inside a player counts.
const LIVE_STAGE = `.demo-playback-stage .demo-stage, .hero-playback-stage .demo-stage`;
// Whether an element is drawn and not faded out. The loading states are in the
// page from the start, hidden by CSS until they apply and transparent until the
// loading delay passes.
const SHOWN = `(element => !!element && element.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && Number(getComputedStyle(element).opacity) > 0.05)`;

// Injected before any script runs on the page so we timestamp exact DOM milestones.
const PROBE_SCRIPT = `
(() => {
  const start = performance.now();
  const state = {
    stillMs: null,
    stillKind: null,
    heroBreathedMs: null,
    heroPillMs: null,
    firstDemoMountMs: null,
    heroReadyMs: null,
    fcpMs: null,
    lcpMs: null,
  };
  window.__perf = state;

  new PerformanceObserver(list => {
    const last = list.getEntries().at(-1);
    if (last) state.lcpMs = Math.round(last.startTime);
  }).observe({ type: 'largest-contentful-paint', buffered: true });

  new PerformanceObserver(list => {
    for (const entry of list.getEntries()) {
      if (entry.name === 'first-contentful-paint' && state.fcpMs === null) {
        state.fcpMs = Math.round(entry.startTime);
      }
    }
  }).observe({ type: 'paint', buffered: true });

  // Nothing is seen before the page's first paint: a coded still is laid out
  // from the start, so it counts from first paint.
  const check = () => {
    const now = Math.round(performance.now() - start);
    if (state.fcpMs === null) return;
    const seen = Math.max(now, state.fcpMs);
    const host = ${HERO_HOST};
    if (state.stillMs === null) {
      const coded = host?.querySelector('.still-markup .still-stage');
      const img = host?.querySelector('.demo-still img');
      if (coded && ${SHOWN}(coded)) {
        state.stillMs = seen;
        state.stillKind = 'coded';
      } else if (img && img.complete && img.naturalWidth > 0 && ${SHOWN}(img)) {
        state.stillMs = seen;
        state.stillKind = 'image';
      }
    }
    // The hero's loading feedback, the first time each kind could be seen.
    if (state.heroBreathedMs === null && host && [...host.querySelectorAll(':scope > .demo-playback-loading')].some(${SHOWN})) state.heroBreathedMs = seen;
    if (state.heroPillMs === null && host && [...host.querySelectorAll(':scope > .player-controls-loading')].some(${SHOWN})) state.heroPillMs = seen;
    if (state.firstDemoMountMs === null) {
      if (document.querySelector('${LIVE_STAGE}')) state.firstDemoMountMs = now;
    }
    if (state.heroReadyMs === null) {
      if (${HERO_READY}) {
        state.heroReadyMs = now;
      }
    }
  };

  const poll = () => {
    check();
    if (state.heroReadyMs === null) requestAnimationFrame(poll);
  };
  requestAnimationFrame(poll);
})();
`;

async function measureRoute(chrome: Chrome, baseUrl: string, route: string, profile: Profile, checkHighlights: boolean): Promise<RouteMeasurement> {
  await chrome.send('Network.clearBrowserCache');
  await chrome.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: profile.latency,
    downloadThroughput: profile.downloadBytesPerSec,
    uploadThroughput: profile.uploadBytesPerSec,
  });
  await chrome.send('Emulation.setCPUThrottlingRate', { rate: profile.cpuRate });

  // Track every network request for this navigation.
  const urlByReq = new Map<string, string>();
  const cachedReqs = new Set<string>();
  const networkFetchCounts = new Map<string, number>();
  const traceLog: { ms: number; kb: number; url: string }[] = [];
  const navStart = Date.now();
  let totalWire = 0;
  let wireBeforeHero = 0;
  let heroReadySeen = false;
  let networkReqs = 0;
  let failedReqs = 0;

  const offSent = chrome.on('Network.requestWillBeSent', params => {
    const reqId = String(params.requestId ?? '');
    const request = params.request as { url?: string } | undefined;
    if (reqId && request?.url) urlByReq.set(reqId, request.url);
  });
  const offResp = chrome.on('Network.responseReceived', params => {
    const reqId = String(params.requestId ?? '');
    const response = params.response as { fromDiskCache?: boolean; fromPrefetchCache?: boolean; url?: string } | undefined;
    if (!reqId || !response) return;
    if (response.fromDiskCache || response.fromPrefetchCache) {
      cachedReqs.add(reqId);
    } else if (response.url?.startsWith(baseUrl)) {
      networkReqs += 1;
      const pathname = new URL(response.url).pathname;
      networkFetchCounts.set(pathname, (networkFetchCounts.get(pathname) ?? 0) + 1);
    }
  });
  const offCache = chrome.on('Network.requestServedFromCache', params => {
    const reqId = String(params.requestId ?? '');
    if (reqId) cachedReqs.add(reqId);
  });
  const offFin = chrome.on('Network.loadingFinished', params => {
    const reqId = String(params.requestId ?? '');
    const encoded = Number(params.encodedDataLength ?? 0);
    if (!cachedReqs.has(reqId)) {
      totalWire += encoded;
      if (!heroReadySeen) {
        wireBeforeHero += encoded;
        const u = urlByReq.get(reqId);
        if (u?.startsWith(baseUrl)) traceLog.push({ ms: Date.now() - navStart, kb: +(encoded / 1024).toFixed(1), url: new URL(u).pathname });
      }
    }
  });
  const offFail = chrome.on('Network.loadingFailed', params => {
    const canceled = Boolean(params.canceled);
    if (!canceled) failedReqs += 1;
  });

  try {
    // Reset scroll position and sessionStorage so a prior profile's highlight scroll
    // doesn't get restored onto the next fresh navigation.
    await chrome.evaluate('try { window.scrollTo(0, 0); sessionStorage.clear(); } catch {}').catch(() => {});
    // Navigate to about:blank first so every route starts completely clean.
    await chrome.send('Page.navigate', { url: 'about:blank' });
    await sleep(50);
    urlByReq.clear();
    cachedReqs.clear();
    networkFetchCounts.clear();
    traceLog.length = 0;
    totalWire = 0;
    wireBeforeHero = 0;
    heroReadySeen = false;
    networkReqs = 0;
    failedReqs = 0;

    await chrome.send('Page.navigate', { url: `${baseUrl}${route}` });

    // Wait for first demo to become ready (data-ready).
    const deadline = Date.now() + profile.timeoutMs;
    let perf = { fcpMs: null as number | null, lcpMs: null as number | null, stillMs: null as number | null, stillKind: null as 'coded' | 'image' | null, heroBreathedMs: null as number | null, heroPillMs: null as number | null, firstDemoMountMs: null as number | null, heroReadyMs: null as number | null };
    while (Date.now() < deadline) {
      await sleep(100);
      perf = await chrome.evaluate<typeof perf>('window.__perf ?? { fcpMs: null, lcpMs: null, stillMs: null, stillKind: null, heroBreathedMs: null, heroPillMs: null, firstDemoMountMs: null, heroReadyMs: null }').catch(() => perf);
      if (perf.heroReadyMs !== null) {
        heroReadySeen = true;
        break;
      }
    }

    if (traceNet) {
      console.log(`    [trace before heroReady: ${traceLog.length} files, ${(wireBeforeHero / 1024).toFixed(1)} KB]`);
      for (const item of traceLog.filter(x => x.kb >= 2)) {
        console.log(`      ${String(item.ms).padStart(5)}ms  ${String(item.kb).padStart(6)}KB  ${item.url}`);
      }
    }

    // Measure whether the hero demo actually advances frames and record FPS over ~1.2 s.
    const playback = await chrome.evaluate<{ playMs: number | null; fps: number | null; maxGapMs: number | null }>(`
      (async () => {
        const stage = ${HERO_READY};
        if (!stage) return { playMs: null, fps: null, maxGapMs: null };
        const initialSnap = stage.innerHTML.slice(0, 600) + '|' + (stage.querySelector('.demo-camera')?.getAttribute('style') ?? '');
        let playMs = null;
        const times = [];
        const t0 = performance.now();
        await new Promise(resolve => {
          const step = (now) => {
            times.push(now);
            if (playMs === null) {
              const snap = stage.innerHTML.slice(0, 600) + '|' + (stage.querySelector('.demo-camera')?.getAttribute('style') ?? '');
              if (snap !== initialSnap) playMs = Math.round(now);
            }
            if (now - t0 >= 1200) resolve(null);
            else requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        });
        let maxGap = 0;
        for (let i = 1; i < times.length; i++) maxGap = Math.max(maxGap, times[i] - times[i - 1]);
        const elapsed = times.length > 1 ? (times[times.length - 1] - times[0]) / 1000 : 1;
        return {
          playMs,
          fps: times.length > 1 ? Math.round((times.length - 1) / elapsed) : null,
          maxGapMs: Math.round(maxGap),
        };
      })()
    `);

    const lcpMs = await chrome.evaluate<number | null>('window.__perf?.lcpMs ?? null').catch(() => perf.lcpMs);

    const duplicateNetworkUrls = [...networkFetchCounts.entries()]
      .filter(([, count]) => count > 1)
      .map(([pathname, count]) => `${pathname} (x${count})`);

    // Optionally scroll down to subsequent demos (cards 2..3 on Home, highlights 1..2 on project pages, eggs on trip guide).
    const highlights: HighlightResult[] = [];
    if (checkHighlights) {
      const count = await chrome.evaluate<number>("document.querySelectorAll('.demo-playback, .hero-playback').length");
      const maxToCheck = Math.min(count, 3);
      for (let i = 1; i < maxToCheck; i++) {
        const res = await chrome.evaluate<HighlightResult>(`
          (async () => {
            const hosts = document.querySelectorAll('.demo-playback, .hero-playback');
            const host = hosts[${i}];
            if (!host) return { index: ${i}, readyMs: null, sawPlaceholder: false, sawBreathing: false, sawPill: false };
            const shown = ${SHOWN};
            host.scrollIntoView({ behavior: 'instant', block: 'center' });
            const t0 = performance.now();
            let sawPlaceholder = false;
            let sawBreathing = false;
            let sawPill = false;
            const limit = ${Math.min(profile.timeoutMs, 20000)};
            while (performance.now() - t0 < limit) {
              if (host.querySelector('.media-frame-placeholder')) sawPlaceholder = true;
              if ([...host.querySelectorAll('.demo-playback-loading')].some(shown)) sawBreathing = true;
              if ([...host.querySelectorAll('.player-controls-loading')].some(shown)) sawPill = true;
              if (host.querySelector('.demo-playback-stage[data-ready], .hero-playback-stage[data-ready]')) {
                return { index: ${i}, readyMs: Math.round(performance.now() - t0), sawPlaceholder, sawBreathing, sawPill };
              }
              await new Promise(r => setTimeout(r, 80));
            }
            return { index: ${i}, readyMs: null, sawPlaceholder, sawBreathing, sawPill };
          })()
        `);
        highlights.push(res);
      }
    }

    const interactionMs = await measureInteraction(chrome);

    return {
      route,
      profile: profile.name,
      fcpMs: perf.fcpMs,
      lcpMs,
      stillMs: perf.stillMs,
      stillKind: perf.stillKind,
      heroBreathedMs: perf.heroBreathedMs,
      heroPillMs: perf.heroPillMs,
      firstDemoMountMs: perf.firstDemoMountMs,
      heroReadyMs: perf.heroReadyMs,
      heroPlayMs: playback.playMs,
      wireBeforeHeroKB: +(wireBeforeHero / 1024).toFixed(1),
      totalWireKB: +(totalWire / 1024).toFixed(1),
      networkReqs,
      duplicateNetworkUrls,
      failedReqs,
      fps: playback.fps,
      maxFrameGapMs: playback.maxGapMs,
      highlights,
      direct: null,
      interactionMs,
    };
  } finally {
    offSent();
    offResp();
    offCache();
    offFin();
    offFail();
  }
}

/**
 * Back at the top, presses the Music button with real input and returns the
 * longest interaction Event Timing reports for it: from the press to the next
 * frame painted after its handlers ran.
 */
async function measureInteraction(chrome: Chrome): Promise<number | null> {
  const box = await chrome.evaluate<{ x: number; y: number } | null>(`(async () => {
    window.scrollTo(0, 0);
    await new Promise(r => setTimeout(r, 400));
    // The Music button a visitor can hit: the rail keeps a copy that's hidden at the top.
    const button = [...document.querySelectorAll('button[aria-label="Music"]')].find(button => {
      const box = button.getBoundingClientRect();
      if (!box.width || !box.height) return false;
      const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      return !!hit && button.contains(hit);
    });
    if (!button) return null;
    window.__musicButton = button;
    const rect = button.getBoundingClientRect();
    window.__presses = [];
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) if (entry.interactionId) window.__presses.push(Math.round(entry.duration));
    }).observe({ type: 'event', durationThreshold: 16 });
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  })()`);
  if (!box) return null;
  for (const type of ['mousePressed', 'mouseReleased']) {
    await chrome.send('Input.dispatchMouseEvent', { type, x: box.x, y: box.y, button: 'left', clickCount: 1 });
  }
  await sleep(1500);
  const pressed = await chrome.evaluate<string | null>(`window.__musicButton?.getAttribute('aria-pressed') ?? null`).catch(() => null);
  if (pressed !== 'true') throw new Error('The Music press did not turn Music on.');
  const presses = await chrome.evaluate<number[]>('window.__presses ?? []').catch(() => []);
  return presses.length ? Math.max(...presses) : 0;
}

/**
 * A fresh visit that scrolls straight to the fourth demo (or the last one) as
 * soon as the prerendered page has it, and times that demo from the scroll to
 * its first ready frame. Scrolls again if hydration moves the page back.
 */
async function measureDirect(chrome: Chrome, baseUrl: string, route: string, profile: Profile): Promise<DirectResult | null> {
  await chrome.send('Network.clearBrowserCache');
  await chrome.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: profile.latency,
    downloadThroughput: profile.downloadBytesPerSec,
    uploadThroughput: profile.uploadBytesPerSec,
  });
  await chrome.send('Emulation.setCPUThrottlingRate', { rate: profile.cpuRate });
  await chrome.evaluate('try { window.scrollTo(0, 0); sessionStorage.clear(); } catch {}').catch(() => {});
  await chrome.send('Page.navigate', { url: 'about:blank' });
  await sleep(50);
  await chrome.send('Page.navigate', { url: `${baseUrl}${route}` });
  const deadline = Date.now() + profile.timeoutMs;
  let index = -1;
  while (Date.now() < deadline && index < 0) {
    await sleep(50);
    index = await chrome
      .evaluate<number>(`(() => { const n = document.querySelectorAll('.demo-playback, .hero-playback').length; return n > 1 ? Math.min(3, n - 1) : -1; })()`)
      .catch(() => -1);
  }
  if (index < 0) return null;
  const started = Date.now();
  while (Date.now() < deadline) {
    const ready = await chrome
      .evaluate<boolean>(`(() => {
        const host = document.querySelectorAll('.demo-playback, .hero-playback')[${index}];
        if (!host) return false;
        const box = host.getBoundingClientRect();
        if (box.bottom < 0 || box.top > innerHeight) host.scrollIntoView({ behavior: 'instant', block: 'center' });
        return !!host.querySelector('.demo-playback-stage[data-ready], .hero-playback-stage[data-ready]');
      })()`)
      .catch(() => false);
    if (ready) return { index, readyMs: Date.now() - started };
    await sleep(80);
  }
  return { index, readyMs: null };
}

async function measureDropRecovery(chrome: Chrome, baseUrl: string, route: string): Promise<{ route: string; recoveredMs: number | null; stuckPlaceholder: boolean }> {
  await chrome.send('Network.clearBrowserCache');
  await chrome.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 150,
    downloadThroughput: 200 * 1024,
    uploadThroughput: 94 * 1024,
  });
  await chrome.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await chrome.send('Page.navigate', { url: 'about:blank' });
  await sleep(50);
  await chrome.send('Page.navigate', { url: `${baseUrl}${route}` });
  // Wait for HTML + initial bundle to start, then cut connection mid-demo load.
  await sleep(1600);
  await chrome.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await sleep(3000);
  const backAt = Date.now();
  await chrome.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 150,
    downloadThroughput: 200 * 1024,
    uploadThroughput: 94 * 1024,
  });
  let recoveredMs: number | null = null;
  while (Date.now() - backAt < 15000) {
    await sleep(100);
    const ready = await chrome.evaluate<boolean>(`!!${HERO_READY}`);
    if (ready) {
      recoveredMs = Date.now() - backAt;
      break;
    }
  }
  // Wait up to 4 s more for any nearby highlight that failed offline to clear its retry placeholder.
  const clearDeadline = Date.now() + 4000;
  let stuckPlaceholder = true;
  while (Date.now() < clearDeadline) {
    stuckPlaceholder = await chrome.evaluate<boolean>("!!document.querySelector('.media-frame-placeholder')");
    if (!stuckPlaceholder) break;
    await sleep(150);
  }
  return { route, recoveredMs, stuckPlaceholder };
}

function arg(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

const root = arg('--dir') ?? fileURLToPath(new URL('../apps/site/build/client', import.meta.url));
if (!statSync(root, { throwIfNoEntry: false })?.isDirectory()) {
  console.error(`No site build at ${root}. Run \`pnpm build\` first.`);
  process.exit(1);
}

const routes = (arg('--routes')?.split(',') ?? DEFAULT_ROUTES).filter(Boolean);
const profileNames = (arg('--profiles')?.split(',') ?? ['fast', 'slow4g', 'slow3g']) as ProfileName[];
const checkHighlights = !process.argv.includes('--no-scroll');
const runDrop = process.argv.includes('--drop');
const traceNet = process.argv.includes('--trace');
const jsonOut = arg('--json');
const runs = Math.max(1, Number(arg('--runs') ?? 1));
const runDirect = process.argv.includes('--direct');

const median = (values: (number | null)[]): number | null => {
  const known = values.filter((value): value is number => value !== null).sort((a, b) => a - b);
  if (known.length < values.length / 2 || !known.length) return null;
  const middle = Math.floor(known.length / 2);
  return known.length % 2 ? known[middle]! : Math.round((known[middle - 1]! + known[middle]!) / 2);
};
const show = (value: number | null) => String(value ?? '-').padStart(6);

const server = await startBrotliServer(root);
const chrome = await launchChrome('perf-check', ['--mute-audio', '--disable-gpu-vsync']);

try {
  await chrome.send('Page.enable');
  await chrome.send('Runtime.enable');
  await chrome.send('Network.enable');
  await chrome.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await chrome.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await chrome.send('Page.addScriptToEvaluateOnNewDocument', { source: PROBE_SCRIPT });

  const results: RouteMeasurement[] = [];
  for (const name of profileNames) {
    const profile = PROFILES[name];
    if (!profile) throw new Error(`Unknown profile: ${name}`);
    console.log(`\n=== Profile: ${profile.name} (${profile.cpuRate}x CPU, ${profile.downloadBytesPerSec < 0 ? 'unthrottled' : `${Math.round(profile.downloadBytesPerSec * 8 / 1024)} kbps / ${profile.latency} ms RTT`}) ===`);
    for (const route of routes) for (let run = 0; run < runs; run++) {
      const m = await measureRoute(chrome, server.url, route, profile, checkHighlights);
      if (runDirect) m.direct = await measureDirect(chrome, server.url, route, profile);
      results.push(m);
      const hl = m.highlights.map(h => `#${h.index}:${h.readyMs ?? 'TIMEOUT'}ms${h.sawBreathing ? '[breathed]' : ''}${h.sawPill ? '[pill]' : ''}${h.sawPlaceholder ? '[ERR]' : ''}`).join(' ');
      const dups = m.duplicateNetworkUrls.length ? ` DUPS=${m.duplicateNetworkUrls.length}` : '';
      console.log(
        `  ${route.padEnd(30)} FCP=${String(m.fcpMs ?? '-').padStart(5)}ms  LCP=${String(m.lcpMs ?? '-').padStart(5)}ms  still=${String(m.stillMs ?? '-').padStart(5)}ms${m.stillKind ? ` (${m.stillKind})` : ''}${m.heroBreathedMs !== null ? `  breathed=${m.heroBreathedMs}ms` : ''}${m.heroPillMs !== null ? `  pill=${m.heroPillMs}ms` : ''}  heroReady=${String(m.heroReadyMs ?? 'TIMEOUT').padStart(6)}ms  wire=${String(m.wireBeforeHeroKB).padStart(5)}KB  reqs=${String(m.networkReqs).padStart(2)}  fps=${String(m.fps ?? '-').padStart(2)} (gap ${String(m.maxFrameGapMs ?? '-').padStart(3)}ms)${dups}${hl ? `  scroll=[${hl}]` : ''}${m.direct ? `  direct=#${m.direct.index}:${m.direct.readyMs ?? 'TIMEOUT'}ms` : ''}${m.interactionMs !== null ? `  tap=${m.interactionMs || '<16'}ms` : ''}`,
      );
      if (m.duplicateNetworkUrls.length) {
        console.log(`    duplicate network downloads: ${m.duplicateNetworkUrls.slice(0, 6).join(', ')}${m.duplicateNetworkUrls.length > 6 ? ` (+${m.duplicateNetworkUrls.length - 6} more)` : ''}`);
      }
    }
  }

  if (runs > 1) {
    console.log(`\n=== Medians of ${runs} runs (ms) ===`);
    console.log(`  ${'profile'.padEnd(8)} ${'route'.padEnd(30)}    LCP  hero    #1     #2 direct    tap`);
    for (const name of profileNames) {
      for (const route of routes) {
        const set = results.filter(m => m.profile === name && m.route === route);
        const highlight = (index: number) => median(set.map(m => m.highlights.find(h => h.index === index)?.readyMs ?? null));
        console.log(
          `  ${name.padEnd(8)} ${route.padEnd(30)} ${show(median(set.map(m => m.lcpMs)))}${show(median(set.map(m => m.heroReadyMs)))}${show(highlight(1))}${show(highlight(2))}${show(median(set.map(m => m.direct?.readyMs ?? null)))}${show(median(set.map(m => m.interactionMs)))}`,
        );
      }
    }
  }

  const over: string[] = [];
  for (const name of profileNames) {
    for (const route of routes) {
      const set = results.filter(m => m.profile === name && m.route === route);
      const lcp = median(set.map(m => m.lcpMs));
      const tap = median(set.map(m => m.interactionMs));
      if (lcp !== null && lcp > BUDGET.lcpMs) over.push(`${name} ${route}: LCP ${lcp} ms`);
      if (tap !== null && tap > BUDGET.interactionMs) over.push(`${name} ${route}: Music press ${tap} ms`);
    }
  }
  console.log(`\n=== Over budget (LCP ${BUDGET.lcpMs} ms, interactions ${BUDGET.interactionMs} ms) ===`);
  console.log(over.length ? over.map(line => `  ${line}`).join('\n') : '  nothing');

  let drops: { route: string; recoveredMs: number | null; stuckPlaceholder: boolean }[] = [];
  if (runDrop) {
    console.log('\n=== Connection drop recovery (offline 3s mid-load) ===');
    for (const route of ['/work/mbc', '/archive/offsite-trip-guide']) {
      const d = await measureDropRecovery(chrome, server.url, route);
      drops.push(d);
      console.log(`  ${route.padEnd(30)} recovered=${d.recoveredMs ?? 'TIMEOUT'}ms  stuckPlaceholder=${d.stuckPlaceholder}`);
    }
  }

  if (jsonOut) {
    writeFileSync(jsonOut, JSON.stringify({ results, drops }, null, 2));
    console.log(`\nWrote JSON results to ${jsonOut}`);
  }
} finally {
  chrome.close();
  await server.close();
}
process.exit(0);
