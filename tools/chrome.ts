// Headless Google Chrome over the DevTools protocol, for the tools that print or
// capture pages (resume-pdf.ts, demo-stills.ts). One page per browser.
//
//   const chrome = await launchChrome('resume-pdf');
//   await chrome.send('Page.navigate', { url });
//   chrome.close();
//
// CHROME in the environment points at another Chrome binary.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export type Chrome = {
  /** One protocol command on the page, resolving with its result. */
  send: <T = Record<string, unknown>>(method: string, params?: Record<string, unknown>) => Promise<T>;
  /** The value of an expression on the page, awaiting a returned promise. */
  evaluate: <T>(expression: string) => Promise<T>;
  /** Subscribe to a DevTools protocol event. Returns an unsubscribe function. */
  on: (method: string, handler: (params: Record<string, unknown>) => void) => () => void;
  /** Quits Chrome and removes its throwaway profile. Safe to call twice. */
  close: () => void;
};

type Reply = { id?: number; method?: string; params?: Record<string, unknown>; result?: Record<string, unknown>; error?: { message: string } };

const sleep = (ms: number) => new Promise(done => setTimeout(done, ms));

/** Starts Chrome with a fresh profile and connects to its page. `name` labels the profile folder. */
export async function launchChrome(name: string, args: string[] = []): Promise<Chrome> {
  const binary = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const port = 9400 + Math.floor(Math.random() * 500);
  const profile = mkdtempSync(join(tmpdir(), `${name}-`));
  const chrome = spawn(binary, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', ...args, 'about:blank'], { stdio: 'ignore' });
  let closed = false;
  let socket: WebSocket | undefined;
  const pending = new Map<number, { done: (reply: Reply) => void; fail: (error: Error) => void }>();
  const close = () => {
    if (closed) return;
    closed = true;
    for (const { fail } of pending.values()) fail(new Error('Chrome closed'));
    pending.clear();
    socket?.close();
    chrome.kill('SIGKILL');
    try {
      rmSync(profile, { recursive: true, force: true, maxRetries: 3 });
    } catch {
      // Chrome may still be releasing a cache file on exit; leave temp cleanup to the OS.
    }
  };

  try {
    for (let i = 0; i < 100 && !socket; i++) {
      try {
        const targets = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()) as { type: string; webSocketDebuggerUrl: string }[];
        const page = targets.find(target => target.type === 'page');
        if (page) {
          const next = new WebSocket(page.webSocketDebuggerUrl);
          await new Promise(open => next.addEventListener('open', open, { once: true }));
          socket = next;
        }
      } catch {
        // Chrome is still starting.
      }
      if (!socket) await sleep(100);
    }
    if (!socket) throw new Error('Chrome did not start');
  } catch (error) {
    close();
    throw error;
  }

  const page = socket;
  const listeners = new Map<string, Set<(params: Record<string, unknown>) => void>>();
  page.addEventListener('message', event => {
    const reply = JSON.parse(String(event.data)) as Reply;
    if (reply.id === undefined) {
      if (reply.method) {
        const set = listeners.get(reply.method);
        if (set) for (const handler of set) handler(reply.params ?? {});
      }
      return;
    }
    const waiting = pending.get(reply.id);
    pending.delete(reply.id);
    if (!waiting) return;
    if (reply.error) waiting.fail(new Error(reply.error.message));
    else waiting.done(reply);
  });

  const on = (method: string, handler: (params: Record<string, unknown>) => void) => {
    let set = listeners.get(method);
    if (!set) {
      set = new Set();
      listeners.set(method, set);
    }
    set.add(handler);
    return () => {
      set?.delete(handler);
    };
  };

  let next = 0;
  const send = <T = Record<string, unknown>>(method: string, params: Record<string, unknown> = {}) =>
    new Promise<T>((done, fail) => {
      if (closed) {
        fail(new Error('Chrome closed'));
        return;
      }
      const id = ++next;
      pending.set(id, { done: reply => done((reply.result ?? {}) as T), fail: error => fail(new Error(`${method}: ${error.message}`)) });
      page.send(JSON.stringify({ id, method, params }));
    });
  const evaluate = async <T>(expression: string) => {
    const { result } = await send<{ result: { value: T } }>('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    return result.value;
  };
  return { send, evaluate, on, close };
}
