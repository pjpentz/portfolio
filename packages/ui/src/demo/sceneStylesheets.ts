/** A scene's stylesheets by its id, from the site's build; undefined when unknown. */
export type SceneStylesheets = (sceneId: string) => Promise<readonly string[] | undefined>;
let sceneStylesheets: SceneStylesheets | undefined;

/**
 * How a site tells which stylesheets each scene needs, so a scene waits only on
 * its own after one fails. Without it, every failed stylesheet holds every scene.
 */
export function setSceneStylesheets(lookup: SceneStylesheets | undefined) {
  sceneStylesheets = lookup;
}

const hasRules = (link: HTMLLinkElement) => {
  try {
    return (link.sheet?.cssRules.length ?? 0) > 0;
  } catch {
    // Reading rules throws for another origin's sheet, which loaded, and in
    // Chrome for one of this site's own that failed.
    return new URL(link.href, location.href).origin !== location.origin;
  }
};

/** Stylesheets being fetched again, by href, so scenes retrying together share one request. */
const restoring = new Map<string, Promise<boolean>>();

function restore(old: HTMLLinkElement): Promise<boolean> {
  const href = old.getAttribute('href') ?? '';
  const pending = restoring.get(href);
  if (pending) return pending;
  const next = new Promise<boolean>(resolve => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.addEventListener('load', () => {
      old.remove();
      resolve(true);
    }, { once: true });
    link.addEventListener('error', () => {
      link.remove();
      resolve(false);
    }, { once: true });
    document.head.append(link);
  }).finally(() => restoring.delete(href));
  restoring.set(href, next);
  return next;
}

/**
 * Before a scene mounts: fetches again each of its stylesheets that failed, and
 * resolves whether they all came in. Vite counts a stylesheet as loaded once it
 * has asked for it, so after one fails, a retry or another scene that shares it
 * would arrive unstyled. On false the scene tries again later, and the still
 * (or the label) stays meanwhile.
 */
export async function restoreFailedStylesheets(sceneId: string): Promise<boolean> {
  // A scene's import resolves only after its stylesheets settle, so one without
  // rules here failed: Chrome gives a failed stylesheet an empty sheet, not none.
  // A replacement still loading has no rules either; restore() hands back its request.
  let failed = [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].filter(link => link.getAttribute('href') && !hasRules(link));
  if (!failed.length) return true;
  const needs = await sceneStylesheets?.(sceneId).catch(() => undefined);
  if (needs) failed = failed.filter(link => needs.includes((link.getAttribute('href') ?? '').split('#')[0] ?? ''));
  const results = await Promise.all(failed.map(restore));
  return results.every(Boolean);
}
