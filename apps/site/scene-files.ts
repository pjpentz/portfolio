// Build step: writes scene-files.json, every coded scene's files by scene id,
// from Vite's manifest:
//
//   files  its code and stylesheets, and those of every chunk it imports. The
//          site fetches them before it runs a scene's code (app/scene-files.ts),
//          so the import finds them in the cache. Images stay out: a scene
//          fetches the ones it shows as it draws them, and fetching every one
//          up front would slow its code for pictures it shows later, if at all.
//   css    its stylesheets as the page links them. A demo whose code arrived
//          checks only these before it mounts (setSceneStylesheets in
//          @portfolio/ui), so a stylesheet another scene failed to load never
//          holds it back.
//
// Runs from react-router.config.ts's buildEnd, then deletes the manifest so it doesn't ship.
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

type Chunk = { file: string; imports?: string[]; css?: string[]; isEntry?: boolean };
type Manifest = Record<string, Chunk>;
export type SceneFiles = Record<string, { files: string[]; css: string[] }>;

/**
 * Each scene's files: its own chunk's, and every chunk it imports, as root-relative URLs.
 * Files already imported by the root layout or entry chunks are omitted from `files`
 * since every page loads them up front, avoiding redundant prefetch requests.
 */
export function sceneFiles(manifest: Manifest): SceneFiles {
  const scenes: SceneFiles = {};
  const url = (file: string) => `/${file}`;
  const collect = (roots: string[]) => {
    const seen = new Set<string>();
    const walk = (at: string) => {
      if (seen.has(at) || !manifest[at]) return;
      seen.add(at);
      for (const next of manifest[at].imports ?? []) walk(next);
    };
    for (const root of roots) walk(root);
    return [...seen].flatMap(at => manifest[at] ?? []);
  };
  const pageRoots = Object.keys(manifest).filter(key => manifest[key]?.isEntry || key.endsWith('/root.tsx') || key === 'app/root.tsx');
  const pageChunks = collect(pageRoots);
  const loadedByPage = new Set<string>([
    ...pageChunks.map(chunk => chunk.file),
    ...pageChunks.flatMap(chunk => chunk.css ?? []),
  ]);
  for (const key of Object.keys(manifest)) {
    const id = /scenes\/([^/]+)\/src\/index\.ts$/.exec(key)?.[1];
    if (!id) continue;
    const chunks = collect([key]);
    const css = [...new Set(chunks.flatMap(chunk => chunk.css ?? []))];
    const allFiles = [...new Set([...chunks.map(chunk => chunk.file), ...css])];
    scenes[id] = {
      files: allFiles.filter(file => !loadedByPage.has(file)).map(url),
      css: css.map(url),
    };
  }
  return scenes;
}

export function writeSceneFiles(client: string) {
  const manifestPath = join(client, '.vite', 'manifest.json');
  const scenes = sceneFiles(JSON.parse(readFileSync(manifestPath, 'utf8')) as Manifest);
  if (!Object.keys(scenes).length) throw new Error("No scenes in Vite's manifest; scene-files.json would be empty.");
  writeFileSync(join(client, 'scene-files.json'), JSON.stringify(scenes));
  rmSync(join(client, '.vite'), { recursive: true, force: true });
}
