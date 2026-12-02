// Renders React in Node for tests: a happy-dom document, load hooks for .tsx
// and .css imports, an IntersectionObserver the test drives, and animation
// frames that run only when the test asks. Import this first, then import
// .tsx modules dynamically so they load through the hooks.
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
import { GlobalRegistrator } from '@happy-dom/global-registrator';
import ts from 'typescript';

registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true };
    if (!url.endsWith('.tsx')) return nextLoad(url, context);
    const file = fileURLToPath(url);
    const { outputText } = ts.transpileModule(readFileSync(file, 'utf8'), {
      fileName: file,
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, verbatimModuleSyntax: true },
    });
    return { format: 'module', source: outputText, shortCircuit: true };
  },
});

GlobalRegistrator.register({ url: 'http://localhost/' });
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

// Animation frames: queued until runFrames(), 16ms apart.
let now = 0;
let nextFrame = 1;
const frames = new Map<number, FrameRequestCallback>();
globalThis.requestAnimationFrame = callback => {
  frames.set(nextFrame, callback);
  return nextFrame++;
};
globalThis.cancelAnimationFrame = id => {
  frames.delete(id);
};
export function runFrames(count: number) {
  for (let i = 0; i < count; i++) {
    now += 16;
    const due = [...frames.values()];
    frames.clear();
    for (const callback of due) callback(now);
  }
}

// IntersectionObserver: setShare() reports how much of an element is visible.
const watching = new Map<Element, Set<FakeIntersectionObserver>>();
class FakeIntersectionObserver {
  readonly root = null;
  readonly rootMargin = '0px';
  readonly thresholds: readonly number[] = [];
  readonly targets = new Set<Element>();
  readonly callback: IntersectionObserverCallback;
  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
  }
  observe(target: Element) {
    this.targets.add(target);
    watching.set(target, (watching.get(target) ?? new Set()).add(this));
  }
  unobserve(target: Element) {
    this.targets.delete(target);
    watching.get(target)?.delete(this);
  }
  disconnect() {
    for (const target of this.targets) this.unobserve(target);
  }
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}
globalThis.IntersectionObserver = FakeIntersectionObserver as unknown as typeof IntersectionObserver;

export function setShare(target: Element, share: number) {
  const rect = target.getBoundingClientRect();
  const entry = { target, time: now, isIntersecting: share > 0, intersectionRatio: share, boundingClientRect: rect, intersectionRect: rect, rootBounds: null };
  for (const observer of watching.get(target) ?? []) {
    observer.callback([entry as IntersectionObserverEntry], observer as unknown as IntersectionObserver);
  }
}

/** Hides or shows the tab, as switching tabs does. */
export function setTabHidden(hidden: boolean) {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
  document.dispatchEvent(new Event('visibilitychange'));
}
