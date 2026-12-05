// Fetches a coded scene's files before its code runs, from the list the build
// writes (scene-files.ts beside react-router.config.ts).
//
// Safari remembers a module that failed to download for the rest of the visit:
// importing it again, or anything that imports it, fails without asking the
// network, so a scene caught by a dropped connection could never load until a
// reload. A failed fetch() isn't remembered. So each scene's code and
// stylesheets come down first as ordinary requests, which can fail and be
// tried again, and its import() runs only once they're all in the cache.
//
// Scenes that near the screen together fetch together, as their imports did:
// a hero and the highlight below it share most of their code, so neither waits
// on the other.

/** Each scene's files (code and stylesheets) and its stylesheets alone, by scene id. */
export type SceneLists = Record<string, { files: string[]; css: string[] }>;

let lists: Promise<SceneLists | null> | undefined;

/**
 * The build's list, fetched once. Null when there's none (the dev server, or a
 * build without it), where scenes load straight away. A fetch that fails is
 * forgotten, so the next scene's attempt asks again.
 */
export function sceneLists(): Promise<SceneLists | null> {
  // import.meta.env is Vite's; Node's test runner has none.
  if (import.meta.env?.DEV) return Promise.resolve(null);
  lists ??= fetch('/scene-files.json')
    .then(async response => {
      if (response.status === 404) return null;
      if (!response.ok) throw new Error(`scene-files.json answered ${response.status}`);
      return (await response.json()) as SceneLists;
    })
    .catch((error: unknown) => {
      lists = undefined;
      throw error;
    });
  return lists;
}

/** Files fetched or on their way, by URL. A failure is dropped, so the next attempt fetches it again. */
const files = new Map<string, Promise<void>>();

function fetchFile(url: string, priority: 'high' | 'low'): Promise<void> {
  let pending = files.get(url);
  if (!pending) {
    // Reading the body to its end catches a response cut off after its headers.
    pending = fetch(url, { priority }).then(async response => {
      if (!response.ok) throw new Error(`${url} answered ${response.status}`);
      await response.arrayBuffer();
    });
    pending.catch(() => files.delete(url));
    files.set(url, pending);
  }
  return pending;
}

/**
 * Resolves once every file the scene needs is in the cache; rejects if any didn't
 * arrive. `low` for a scene that's only near the screen or on a page not opened
 * yet: a plain fetch() is high priority, so it would otherwise queue a page
 * change's own code behind it. A file already on its way keeps the priority it
 * started with.
 */
export async function prefetchScene(id: string, priority: 'high' | 'low' = 'high'): Promise<void> {
  const scene = (await sceneLists())?.[id];
  if (scene) await Promise.all(scene.files.map(url => fetchFile(url, priority)));
}
