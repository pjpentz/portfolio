// Build only: draws each demo's opening frame as markup while a page is
// prerendered, and the page's one block of styles for them. Never in the
// browser's code (index.tsx imports it only under import.meta.env.SSR), so
// neither the scenes nor this file reach a page's bundle.
//
// A still is the scene's own World at the moment its place opens on, drawn by
// StillStage in light and dark, and again at the reduced-motion moment where
// that's a different one; merge.ts folds those into one tree. Its styles are
// cut from the stylesheets the build just wrote for its scene (styles.ts).
// What a <canvas> shows can't be markup: tools/demo-stills.ts captures each one
// at that moment, in each theme, and it shows as the canvas's background until
// the live scene draws it. Product web fonts are cut down to the page's
// characters by the same tool and carried inline.
//
// A still that can't be drawn exactly (its camera moves at that moment, its
// shot changes with the card, a file is missing) ships its image where it has
// one, or nothing, and the build says why.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync } from 'node:zlib';
import postcss from 'postcss';
import { renderToStaticMarkup } from 'react-dom/server';
import type { DemoId } from '@portfolio/content';
import type { SceneDefinition } from '@portfolio/demo-engine/react';
import { DemoStill, StillStage, demoTiming, stillMoments, type Theme } from '@portfolio/ui';
import { demoTimings } from '../demo-timing.ts';
import { sceneLoaders } from '../demos.ts';
import { heroStill } from '../hero-stills.ts';
import { STILL_BUDGET, type PageStill } from '../still-pages.ts';
import { mergeVariants, parse, print, renameIds, structuralRules, type Node } from './merge.ts';
import { stillStyles } from './styles.ts';

const scenes = Object.fromEntries(await Promise.all(Object.entries(sceneLoaders).map(async ([id, load]) => [id, await load()] as const))) as Record<DemoId, SceneDefinition>;

// With every scene loaded here, the loading pills' times are checked too: a
// scene whose length, start or corner changed since demo-timing.ts was written
// stops the build.
const stale = Object.entries(scenes).filter(([id, scene]) => JSON.stringify(demoTiming(scene)) !== JSON.stringify(demoTimings[id as DemoId]));
if (stale.length) throw new Error(`apps/site/app/demo-timing.ts is out of date for ${stale.map(([id]) => id).join(', ')}: run pnpm demo-timing.`);

const STILLS = '../../../../content/media/stills/';
/** Each canvas's picture at a still's moment, as a data URL, by file name (tools/demo-stills.ts). */
const canvases = import.meta.glob<string>('../../../../content/media/stills/*-canvas-*.webp', { eager: true, query: '?inline', import: 'default' });
/** Web fonts cut down to a page's stills' characters, as data URLs, and what each holds (tools/demo-stills.ts). */
const fontFiles = import.meta.glob<string>('../../../../content/media/stills/*-font-*.woff', { eager: true, query: '?inline', import: 'default' });
const fontInfo = import.meta.glob<{ family: string; weight: number | string; stills: DemoId[]; text: string }>('../../../../content/media/stills/*-font-*.json', { eager: true, import: 'default' });

type Manifest = Record<string, { file: string; imports?: string[]; css?: string[] }>;

/** A still as the page ships it: its markup, and what its styles need. */
type Drawn = {
  demo: DemoId;
  html: string;
  /** Its scene's stylesheets, as build files (assets/…css), in the order the scene links them. */
  sheets: string[];
  /** Each canvas it draws: the attribute value it carries, and its moment and index for the pictures' file names. */
  canvases: { demo: DemoId; key: string; ms: number; index: number }[];
  /** False when it fell back to its image or to nothing. */
  coded: boolean;
};

const drawn = new Map<string, Drawn>();

/** The still's markup, ready for DemoStill's `markup`. */
export function stillHtml(still: PageStill): string {
  return draw(still).html;
}

const keyOf = (still: PageStill) => `${still.demo} ${still.place} ${still.frozen}`;

function draw(still: PageStill): Drawn {
  let result = drawn.get(keyOf(still));
  if (!result) {
    try {
      result = drawCoded(still);
    } catch (error) {
      result = fallBack(still, error);
    }
    drawn.set(keyOf(still), result);
  }
  return result;
}

/** The still's image in place of its markup, or nothing, and the build says why. */
function fallBack(still: PageStill, error: unknown): Drawn {
  const image = heroStill(still.demo, still.place, 'eager');
  console.warn(`Coded still for ${still.demo} (${still.place}): ${error instanceof Error ? error.message : String(error)} ${image ? 'Showing its image instead.' : 'Showing no still.'}`);
  return { demo: still.demo, html: image ? renderToStaticMarkup(<DemoStill image={image} />) : '', sheets: [], canvases: [], coded: false };
}

function drawCoded({ demo, place, frozen }: PageStill): Drawn {
  const scene = scenes[demo];
  const sheets = sceneSheets(demo);
  const selectors = sheets.flatMap(file => selectorsOf(read(file)));
  const sensitive = structuralRules(selectors);
  const styledIds = new Set(selectors.flatMap(selector => [...selector.matchAll(/#((?:\\.|[\w-])+)/g)].map(match => match[1])));
  const { motion, reduced } = stillMoments(scene, place, frozen);
  const found: Drawn['canvases'] = [];
  const frame = (time: number) => {
    const ms = Math.round(time * 1000);
    const theme = (name: Theme) => {
      let index = 0;
      const html = renderToStaticMarkup(<StillStage scene={scene} time={time} theme={name} />)
        // React lists the frame's images as preloads; the still's images wait until it's in view.
        .replace(/<link rel="preload"[^>]*>/g, '')
        // Hidden image-preload containers are for future frames of a live scene, not a frozen still.
        .replace(/<div hidden="">(?:<img\b[^>]*>)*<\/div>/g, '')
        .replace(/<img(?![^>]*\sloading=)/g, '<img loading="lazy"')
        .replace(/<canvas(?=[\s>])/g, () => {
          const key = `${demo}-${ms}-${index}`;
          if (name === 'light') found.push({ demo, key, ms, index });
          index += 1;
          return `<canvas data-still-canvas="${key}"`;
        });
      // Ids of its own, so the live scene's ids and other stills' never meet the still's.
      return parse(
        renameIds(html, id => {
          if (styledIds.has(id)) throw new Error(`its CSS styles #${id}, an id the still renames.`);
          return `${demo}-${id}`;
        }),
      );
    };
    return mergeVariants(theme('light'), theme('dark'), ['light', 'dark'], sensitive);
  };
  const nodes: Node[] = motion === reduced ? frame(motion) : mergeVariants(frame(motion), frame(reduced), ['motion', 'reduced'], sensitive);
  const scopes = sheets.map(scopeOf).join(' ');
  const html = clientUrls(`<div class="still-frame ${scopes}" data-still="${demo}">${print(nodes)}</div>`, demo);
  // Each canvas's pictures (a missing one stops the still), counted at the bytes they encode: base64 compresses back to about that.
  const pictures = found.flatMap(canvas => (['light', 'dark'] as const).map(theme => (canvasPicture(demo, canvas.ms, theme, canvas.index).length * 3) / 4));
  const cost = brotliCompressSync(html).length + pictures.reduce((sum, bytes) => sum + bytes, 0);
  if (cost > STILL_BUDGET) throw new Error(`it would add ${(cost / 1024).toFixed(1)} KB to the page, compressed, past the ${STILL_BUDGET / 1024} KB a still may (still-pages.ts).`);
  // Its scene's stylesheets must cut cleanly (nested CSS doesn't), or it falls back here rather than failing the page's style block.
  stillStyles({ sheets: sheets.map(file => ({ css: read(file), scope: scopeOf(file), html })), page: [], html });
  return { demo, html, sheets, canvases: found, coded: true };
}

/**
 * The page's one block of still styles: what its stills' markup uses from their
 * scenes' stylesheets, the fonts cut down to its stills' characters, and each
 * canvas's picture. `pageCss` is the stylesheets the page links already, which
 * apply as they are; `page` names the page's font files (still-pages.ts).
 */
export function pageStyles(stills: readonly PageStill[], pageCss: readonly string[], page: string): string {
  try {
    return cutPage(stills, pageCss, page);
  } catch (error) {
    // Drawn before the page's demos render, so they all show their images instead.
    for (const still of stills) drawn.set(keyOf(still), fallBack(still, error));
    return '';
  }
}

function cutPage(stills: readonly PageStill[], pageCss: readonly string[], page: string): string {
  const shown = stills.map(draw).filter(still => still.coded);
  if (!shown.length) return '';
  const linked = new Set(pageCss.map(file => file.replace(/^\/+|#.*$/g, '')));
  const files = [...new Set(shown.flatMap(still => still.sheets))].filter(file => !linked.has(file));
  const sheets = files.map(file => ({ css: read(file), scope: scopeOf(file), html: shown.filter(still => still.sheets.includes(file)).map(still => still.html).join('') }));
  const html = shown.map(still => still.html).join('');
  const fonts = pageFonts(page, shown);
  const css = fonts.faces + stillStyles({ sheets, page: [...linked].map(read), html, families: fonts.families }) + shown.flatMap(still => still.canvases).map(canvasRules).join('');
  // Nothing in a stylesheet may close the <style> early.
  return css.replace(/<\//g, '<\\/');
}

/** A stylesheet's scope class: its hashed file name, which no other file shares. */
const scopeOf = (file: string) => `still-${/-([\w-]{8})\.css$/.exec(file)?.[1] ?? file.replace(/\W/g, '')}`;

function canvasPicture(demo: DemoId, ms: number, theme: 'light' | 'dark', index: number): string {
  const name = `${demo}-${ms}ms-${theme}-canvas-${index}.webp`;
  const found = canvases[`${STILLS}${name}`];
  if (!found) throw new Error(`${name} is missing; run tools/demo-stills.ts again.`);
  return found;
}

/** Paints a canvas's captured picture, in the page's theme, under where the live canvas draws. */
function canvasRules({ demo, key, ms, index }: Drawn['canvases'][number]): string {
  const rule = (prefix: string, theme: 'light' | 'dark') => `${prefix}.still-markup [data-still-canvas="${key}"]{background:url(${canvasPicture(demo, ms, theme, index)}) 0 0/100% 100% no-repeat}`;
  return `${rule('', 'light')}${rule(':where(:root[data-theme=dark]) ', 'dark')}@media (prefers-color-scheme:dark){${rule(':where(:root:not([data-theme=light])) ', 'dark')}}`;
}

/**
 * The page's fonts cut down to its stills' characters, as @font-face rules
 * under a family of their own, which the still styles set first. With every
 * character there, the text paints in the product's font from the first paint,
 * and the full font isn't fetched for it. Each covers the text of the stills
 * the tool found set in that family, which its .json names. A font missing a
 * character those stills now show is left out, and the build says so: that
 * text then swaps in when the full font arrives, until tools/demo-stills.ts
 * runs again.
 */
function pageFonts(page: string, shown: readonly Drawn[]): { faces: string; families: Record<string, string> } {
  const prefix = `${STILLS}${page}-font-`;
  let faces = '';
  const families: Record<string, string> = {};
  for (const [path, info] of Object.entries(fontInfo)) {
    if (!path.startsWith(prefix)) continue;
    const data = fontFiles[path.replace(/\.json$/, '.woff')];
    const using = shown.filter(still => info.stills.includes(still.demo));
    const text = decode(using.map(still => still.html.replace(/<[^>]*>/g, '')).join(''));
    const missing = [...new Set(text)].filter(ch => !info.text.includes(ch));
    if (!data || missing.length) {
      console.warn(`Coded stills on ${page}: the ${info.family} subset lacks ${JSON.stringify(missing.join(''))}; that text swaps in when the full font loads. Run tools/demo-stills.ts again.`);
      continue;
    }
    const still = `${info.family} still`;
    const range = [...info.text].map(ch => `U+${(ch.codePointAt(0) ?? 0).toString(16).toUpperCase()}`).join(',');
    faces += `@font-face{font-family:"${still}";font-style:normal;font-weight:${info.weight};font-display:block;src:url(${data}) format("woff");unicode-range:${range}}`;
    families[info.family] = still;
  }
  return { faces, families };
}

const decode = (text: string) => text.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

const client = clientDirectory();
const manifest = JSON.parse(readFileSync(join(client, '.vite', 'manifest.json'), 'utf8')) as Manifest;
const files = new Map<string, string>();
const read = (file: string) => {
  let text = files.get(file);
  if (text === undefined) {
    text = readFileSync(join(client, file), 'utf8');
    files.set(file, text);
  }
  return text;
};

/** Where the server build's chunks sit, this file's among them. */
const serverChunks = dirname(fileURLToPath(import.meta.url));

/**
 * The server build leaves a scene's `new URL('./x.avif', import.meta.url)` as
 * written, so while a page prerenders it names a file beside the server's
 * chunks. Each one becomes what the client build made of the same source,
 * which the live scene loads too: its built file, or for one under Vite's
 * inline limit, the file itself as a data URL. A file the client build lacks,
 * or has twice under the same path, stops the still.
 */
function clientUrls(html: string, demo: DemoId): string {
  return html.replace(/file:\/\/[^"'\s)<>]+/g, url => {
    const spec = relative(serverChunks, fileURLToPath(decode(url)));
    const found = Object.entries(manifest).filter(([key]) => key.endsWith(`/${spec}`));
    const match = found.length > 1 ? found.filter(([key]) => key.includes(`scenes/${demo}/`)) : found;
    const file = match.length === 1 ? match[0]?.[1].file : undefined;
    if (file) return `/${file}`;
    const source = join(client, '../../../../scenes', demo, 'src', spec);
    const type = INLINE_TYPES[extname(spec)];
    if (!match.length && type && existsSync(source) && statSync(source).size < INLINE_LIMIT) return `data:${type};base64,${readFileSync(source).toString('base64')}`;
    throw new Error(`it shows ${spec}, which the client build ${match.length ? 'has more than once' : "doesn't have"}.`);
  });
}

/** Vite's default build.assetsInlineLimit, which the site keeps, and the types it inlines here. */
const INLINE_LIMIT = 4096;
const INLINE_TYPES: Record<string, string> = { '.avif': 'image/avif', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };

/**
 * A scene's stylesheets in the order the page links them when its code loads:
 * Vite lists each imported chunk's first, then the chunk's own.
 */
function sceneSheets(demo: DemoId): string[] {
  const root = Object.keys(manifest).find(key => key.endsWith(`scenes/${demo}/src/index.ts`));
  if (!root) throw new Error(`the build's manifest has no ${demo}.`);
  const seen = new Set<string>();
  const css: string[] = [];
  const walk = (key: string) => {
    const chunk = manifest[key];
    if (seen.has(key) || !chunk) return;
    seen.add(key);
    for (const next of chunk.imports ?? []) walk(next);
    css.push(...(chunk.css ?? []));
  };
  walk(root);
  return [...new Set(css)];
}

const selectors = new Map<string, string[]>();
function selectorsOf(css: string): string[] {
  let list = selectors.get(css);
  if (!list) {
    const found: string[] = [];
    postcss.parse(css).walkRules(rule => {
      found.push(...rule.selectors);
    });
    list = found;
    selectors.set(css, list);
  }
  return list;
}

/** build/client, beside the server build this runs from while the site prerenders. */
function clientDirectory(): string {
  for (let dir = dirname(fileURLToPath(import.meta.url)); dir !== dirname(dir); dir = dirname(dir)) {
    const found = join(dir, 'client');
    if (existsSync(join(found, '.vite', 'manifest.json'))) return found;
  }
  throw new Error('no client build to read stylesheets from (the dev server has none).');
}
