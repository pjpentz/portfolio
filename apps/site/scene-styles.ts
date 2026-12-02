// Build step: writes scene-styles.json, every coded scene's stylesheets by scene
// id, from Vite's manifest. A demo whose code arrived checks only these before it
// mounts (setSceneStylesheets in @portfolio/ui), so a stylesheet another scene
// failed to load never holds it back. A page fetches the file only after a
// stylesheet has failed, so a normal visit never downloads it.
//
// Runs from react-router.config.ts's buildEnd, then deletes the manifest so it doesn't ship.
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

type Chunk = { file: string; imports?: string[]; css?: string[] };
type Manifest = Record<string, Chunk>;

/** Each scene's stylesheets as the page links them: its own chunk's, and every chunk it imports. */
export function sceneStyles(manifest: Manifest): Record<string, string[]> {
  const styles: Record<string, string[]> = {};
  for (const key of Object.keys(manifest)) {
    const id = /scenes\/([^/]+)\/src\/index\.ts$/.exec(key)?.[1];
    if (!id) continue;
    const seen = new Set<string>();
    const walk = (at: string) => {
      if (seen.has(at) || !manifest[at]) return;
      seen.add(at);
      for (const next of manifest[at].imports ?? []) walk(next);
    };
    walk(key);
    styles[id] = [...new Set([...seen].flatMap(at => manifest[at]?.css ?? []))].map(file => `/${file}`);
  }
  return styles;
}

export function writeSceneStyles(client: string) {
  const manifestPath = join(client, '.vite', 'manifest.json');
  const styles = sceneStyles(JSON.parse(readFileSync(manifestPath, 'utf8')) as Manifest);
  if (!Object.keys(styles).length) throw new Error("No scenes in Vite's manifest; scene-styles.json would be empty.");
  writeFileSync(join(client, 'scene-styles.json'), JSON.stringify(styles));
  rmSync(join(client, '.vite'), { recursive: true, force: true });
}
