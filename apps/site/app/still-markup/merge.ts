// Build only: one copy of a still for every theme and motion setting.
//
// Most frames draw the same in light and dark, and with reduced motion, but
// some don't: a dark screenshot, a night sky, a different moment. The page
// ships one tree. What both versions share appears once; where they differ,
// the smallest element that holds the difference appears twice, each copy
// marked data-still-only="<setting>", and demo-still.css hides the copy the
// page's settings don't call for.
//
// A hidden copy is still an element among its siblings, so it would throw off
// :first-child, :nth-child() and + or ~ in the scene's CSS. Wherever a rule
// like that could apply to an element's children, the copies move up to that
// element itself, and so on up to the stage, which no scene rule counts. It's
// also still inside its ancestors, where :has() and :empty find it: wherever
// a :has() on an element could see something inside a copy, the copies move
// up to that element. Reading the scene's selectors errs toward moving copies
// up too far, which costs bytes, never the frame.
//
// The input is React's static markup: well formed, attributes in double
// quotes, and <, > and quotes inside text and values escaped.

export type Element = { tag: string; attrs: string; children: Node[]; end: 'tag' | 'self' | 'void' };
export type Node = Element | string;

/** What in the scene's CSS a hidden copy could change (structuralRules). */
export type Sensitive = {
  /** True when a rule could count these siblings, the children of `parent`. */
  siblings: (parent: Element, siblings: readonly Element[]) => boolean;
  /** True when a :has() on this element could see one of the elements `inside` lists. */
  has: (element: Element, inside: () => readonly Element[]) => boolean;
};

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

export function parse(html: string): Node[] {
  const root: Element = { tag: '', attrs: '', children: [], end: 'tag' };
  const open: Element[] = [root];
  let read = 0;
  for (const match of html.matchAll(/<(\/?)([a-zA-Z][\w:-]*)([^>]*?)(\/?)>|[^<]+/g)) {
    if (match.index !== read) throw new Error(`Unexpected markup at ${read}: ${html.slice(read, read + 40)}`);
    read += match[0].length;
    const parent = open[open.length - 1] as Element;
    const [, closing, tag, attrs = '', self] = match;
    if (tag === undefined) parent.children.push(match[0]);
    else if (closing) {
      if (parent.tag !== tag) throw new Error(`</${tag}> closes <${parent.tag}>.`);
      open.pop();
    } else {
      const element: Element = { tag, attrs, children: [], end: self ? 'self' : VOID.has(tag.toLowerCase()) ? 'void' : 'tag' };
      parent.children.push(element);
      if (element.end === 'tag') open.push(element);
    }
  }
  if (read !== html.length || open.length !== 1) throw new Error('Still markup ends inside an element.');
  return root.children;
}

const printed = new WeakMap<Element, string>();

export function print(nodes: readonly Node[]): string {
  return nodes.map(printNode).join('');
}

function printNode(node: Node): string {
  if (typeof node === 'string') return node;
  let text = printed.get(node);
  if (text === undefined) {
    text = `<${node.tag}${node.attrs}${node.end === 'self' ? '/' : ''}>${node.end === 'tag' ? `${print(node.children)}</${node.tag}>` : ''}`;
    printed.set(node, text);
  }
  return text;
}

/** The element marked as drawn only under `setting`, alongside any setting it already had. */
export function mark(element: Element, setting: string): Element {
  const has = /\sdata-still-only="([^"]*)"/.exec(element.attrs);
  const attrs = has ? element.attrs.replace(has[0], ` data-still-only="${has[1]} ${setting}"`) : `${element.attrs} data-still-only="${setting}"`;
  return { ...element, attrs };
}

/**
 * Two versions of a frame (a and b, drawn under settings[0] and settings[1]) as
 * one. Each copy gets ids of its own, so a reference such as url(#mask) never
 * lands on the hidden copy. Falls back to two whole copies when a difference
 * reaches the top, or when something shared refers to an id inside a copy.
 */
export function mergeVariants(a: readonly Node[], b: readonly Node[], settings: readonly [string, string], sensitive: Sensitive): Node[] {
  const before = new Set([...danglingRefs(print(a)), ...danglingRefs(print(b))]);
  const merged = mergeChildren(a, b, settings, sensitive);
  const own = merged && ownIds(merged, settings, before);
  if (own) return own;
  const whole = [...a, ...b].map((node, i) => (typeof node === 'string' ? node : mark(node, settings[i < a.length ? 0 : 1])));
  return ownIds(whole, settings, before) ?? whole;
}

/** The nodes with each copy's ids suffixed by its setting, or null if that strands a reference. */
function ownIds(nodes: readonly Node[], settings: readonly [string, string], before: ReadonlySet<string>): Node[] | null {
  const walk = (node: Node): Node => {
    if (typeof node === 'string') return node;
    const only = /\sdata-still-only="([^"]*)"/.exec(node.attrs)?.[1]?.split(' ') ?? [];
    const setting = settings.find(s => only.includes(s));
    if (setting) return parse(renameIds(printNode(node), id => `${id}-${setting}`))[0] as Element;
    return node.end === 'tag' ? { ...node, children: node.children.map(walk) } : node;
  };
  const out = nodes.map(walk);
  return danglingRefs(print(out)).some(id => !before.has(id)) ? null : out;
}

/** The markup with every id it defines, and every reference to one inside it, renamed. */
export function renameIds(html: string, rename: (id: string) => string): string {
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
  if (!ids.size) return html;
  return html.replace(/(\sid="|url\(#|href="#)([^")]+)/g, (all, lead: string, id: string) => (ids.has(id) ? lead + rename(id) : all));
}

/** References to ids the markup doesn't define. */
function danglingRefs(html: string): string[] {
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
  return [...html.matchAll(/(?:url\(#|href="#)([^")]+)/g)].map(m => m[1] as string).filter(id => !ids.has(id));
}

function mergeChildren(a: readonly Node[], b: readonly Node[], settings: readonly [string, string], sensitive: Sensitive, parent?: Element): Node[] | null {
  const out: Node[] = [];
  let split = false;
  let i = 0;
  let j = 0;
  for (const [ai, bj] of [...commonRuns(a.map(printNode), b.map(printNode)), [a.length, b.length] as const]) {
    const gapA = a.slice(i, ai);
    const gapB = b.slice(j, bj);
    if (gapA.length || gapB.length) {
      // Text can't be marked, so its element is what differs.
      if (gapA.some(isText) || gapB.some(isText)) return null;
      const ea = gapA as Element[];
      const eb = gapB as Element[];
      if (ea.length === eb.length && ea.every((x, k) => x.tag === eb[k]?.tag)) {
        ea.forEach((x, k) => {
          const both = mergeElement(x, eb[k] as Element, settings, sensitive);
          if (both.length > 1) split = true;
          out.push(...both);
        });
      } else {
        out.push(...ea.map(x => mark(x, settings[0])), ...eb.map(x => mark(x, settings[1])));
        split = true;
      }
    }
    const same = a[ai];
    if (same !== undefined) out.push(same);
    i = ai + 1;
    j = bj + 1;
  }
  if (split && parent && sensitive.siblings(parent, [...a, ...b].filter((n): n is Element => !isText(n)))) return null;
  return out;
}

function mergeElement(x: Element, y: Element, settings: readonly [string, string], sensitive: Sensitive): Node[] {
  if (x.tag === y.tag && x.attrs === y.attrs && x.end === y.end) {
    const children = mergeChildren(x.children, y.children, settings, sensitive, x);
    if (children && !sensitive.has(x, () => inCopies(children, settings))) return [{ ...x, children }];
  }
  return [mark(x, settings[0]), mark(y, settings[1])];
}

/** Every element in the copies this merge made among `nodes`, the copies included. */
function inCopies(nodes: readonly Node[], settings: readonly [string, string]): Element[] {
  const found: Element[] = [];
  const all = (node: Node) => {
    if (typeof node === 'string') return;
    found.push(node);
    node.children.forEach(all);
  };
  const look = (node: Node) => {
    if (typeof node === 'string') return;
    const only = /\sdata-still-only="([^"]*)"/.exec(node.attrs)?.[1]?.split(' ') ?? [];
    if (settings.some(setting => only.includes(setting))) all(node);
    else node.children.forEach(look);
  };
  nodes.forEach(look);
  return found;
}

const isText = (node: Node): node is string => typeof node === 'string';

/** Index pairs of the longest run of equal items both lists share, in order. */
function commonRuns(a: readonly string[], b: readonly string[]): (readonly [number, number])[] {
  const table = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      const row = table[i] as number[];
      row[j] = a[i] === b[j] ? ((table[i + 1] as number[])[j + 1] as number) + 1 : Math.max((table[i + 1] as number[])[j] as number, row[j + 1] as number);
    }
  }
  const pairs: [number, number][] = [];
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (a[i] === b[j]) pairs.push([i++, j++]);
    else if (((table[i + 1] as number[])[j] as number) >= ((table[i] as number[])[j + 1] as number)) i++;
    else j++;
  }
  return pairs;
}

/**
 * The scene's rules a hidden copy could change, as tests on elements.
 *
 * Rules that count siblings: a compound with :first-child, :nth-child() and
 * the like, both sides of + and ~, and an element with :has(+ …) or :has(~ …)
 * with the first compound after it. Where a > leads to those siblings, the
 * rule only counts them under a parent that could match what comes before it.
 *
 * Rules that look inside: an element with :has(), against every compound its
 * :has() names, and each of those compounds against the rest too, since a
 * :has(+ …) can look inside a sibling. An element with :empty, against
 * anything.
 *
 * Selector lists split at their commas, and the selectors inside :is(),
 * :where(), :not(), :has() and :nth-child(… of …) are read the same way. A
 * test passes when an element could match a compound, judging by its tag,
 * classes, id, attribute names and :is() or :where() alternatives, so it errs
 * toward too many: copies that move further up than they need to cost bytes,
 * never the frame.
 */
export function structuralRules(selectors: readonly string[]): Sensitive {
  const counting: { parent?: Test; child: Test }[] = [];
  const looking: { subject: Test; inside: readonly Test[] }[] = [];
  // `outer` is the compound whose :is(), :not() or the like holds this selector; its last compound is that same element.
  const read = (selector: string, outer?: Test): void => {
    const parts = splitTop(selector);
    const last = parts.length - 1;
    const testAt = (k: number): Test => {
      const own = compoundTest(parts[k] as string);
      return k === last && outer ? both(outer, own) : own;
    };
    // The parent a compound shares with its siblings: what comes before a > that leads to their run of + and ~.
    const parentOf = (k: number): Test | undefined => {
      let at = k;
      while (parts[at - 1] === '+' || parts[at - 1] === '~') at -= 2;
      return parts[at - 1] === '>' && at >= 2 ? compoundTest(parts[at - 2] as string) : undefined;
    };
    parts.forEach((part, k) => {
      if (part === '+' || part === '~') {
        for (const side of [k - 1, k + 1]) {
          if (side >= 0 && side <= last && !isCombinator(parts[side] as string)) counting.push({ parent: parentOf(side), child: testAt(side) });
        }
        return;
      }
      if (isCombinator(part)) return;
      const pseudos = simples(part).filter(simple => simple.kind === 'pseudo');
      if (pseudos.some(pseudo => STRUCTURAL.has(pseudo.name))) counting.push({ parent: parentOf(k), child: testAt(k) });
      if (pseudos.some(pseudo => pseudo.name === 'empty' && pseudo.arg === undefined)) looking.push({ subject: testAt(k), inside: [() => true] });
      for (const { name, arg } of pseudos) {
        if (arg === undefined) continue;
        if (name === 'has') {
          for (const branch of splitList(arg)) {
            const inner = splitTop(branch);
            const lead = inner[0] === '>' || inner[0] === '+' || inner[0] === '~' ? inner[0] : undefined;
            const rest = lead ? inner.slice(1) : inner;
            const inside = rest.filter(p => !isCombinator(p)).map(compoundTest);
            if ((lead === '+' || lead === '~') && inside[0]) counting.push({ parent: parentOf(k), child: testAt(k) }, { parent: parentOf(k), child: inside[0] });
            for (const subject of [testAt(k), ...inside]) looking.push({ subject, inside });
            read(rest.join(''));
          }
        } else if (SAME_ELEMENT.has(name)) {
          const list = name.startsWith('nth-') ? /\bof\s([^]*)$/i.exec(arg)?.[1] : arg;
          for (const branch of list ? splitList(list) : []) read(branch, testAt(k));
        }
      }
    });
  };
  for (const selector of selectors) for (const branch of splitList(selector)) read(branch);
  return {
    siblings: (parent, siblings) => counting.some(rule => (!rule.parent || rule.parent(parent)) && siblings.some(rule.child)),
    has: (element, inside) => {
      const rules = looking.filter(rule => rule.subject(element));
      if (!rules.length) return false;
      const elements = inside();
      return rules.some(rule => elements.some(other => rule.inside.some(test => test(other))));
    },
  };
}

type Test = (element: Element) => boolean;
const both = (a: Test, b: Test): Test => element => a(element) && b(element);

const STRUCTURAL = new Set(['first-child', 'last-child', 'only-child', 'nth-child', 'nth-last-child', 'first-of-type', 'last-of-type', 'only-of-type', 'nth-of-type', 'nth-last-of-type']);
/** Pseudo-classes whose selectors are matched against the element itself. */
const SAME_ELEMENT = new Set(['is', 'where', 'not', 'matches', '-webkit-any', '-moz-any', 'nth-child', 'nth-last-child']);
/** Of those, the ones the element has to match one of. */
const ALTERNATIVES = new Set(['is', 'where', 'matches', '-webkit-any', '-moz-any']);
const isCombinator = (part: string) => part === '>' || part === '+' || part === '~' || part === ' ';

/** For each character, whether it stands at the selector's own level: outside brackets, parentheses, quotes and escapes. */
function topLevel(text: string): boolean[] {
  const top = new Array<boolean>(text.length).fill(false);
  for (let i = 0; i < text.length; i++) {
    const ch = text[i] as string;
    if (ch === '\\') i += /^[0-9a-fA-F]{1,6}\s?/.exec(text.slice(i + 1))?.[0].length ?? 1;
    else if (ch === '"' || ch === "'") {
      for (i++; i < text.length && text[i] !== ch; i++) if (text[i] === '\\') i++;
    } else if (ch === '(' || ch === '[') i = closing(text, i);
    else top[i] = true;
  }
  return top;
}

/** Where the bracket or parenthesis opening at `at` closes, past quotes and escapes. */
function closing(text: string, at: number): number {
  let depth = 0;
  let quote = '';
  for (let i = at; i < text.length; i++) {
    const ch = text[i] as string;
    if (ch === '\\') i++;
    else if (quote) quote = ch === quote ? '' : quote;
    else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(' || ch === '[') depth++;
    else if ((ch === ')' || ch === ']') && --depth === 0) return i;
  }
  return text.length;
}

/** A selector list's selectors, split at its own commas. */
function splitList(list: string): string[] {
  const top = topLevel(list);
  const out: string[] = [];
  let from = 0;
  for (let i = 0; i <= list.length; i++) {
    if (i < list.length && !(top[i] && list[i] === ',')) continue;
    const branch = list.slice(from, i).trim();
    if (branch) out.push(branch);
    from = i + 1;
  }
  return out;
}

/** A selector's compounds and the combinators between them, ' ' for a descendant. A relative selector keeps its leading combinator. */
function splitTop(selector: string): string[] {
  const top = topLevel(selector);
  const parts: string[] = [];
  let current = '';
  let spaced = false;
  const flush = () => {
    if (!current) return;
    if (spaced && parts.length && !isCombinator(parts[parts.length - 1] as string)) parts.push(' ');
    parts.push(current);
    current = '';
    spaced = false;
  };
  for (let i = 0; i < selector.length; i++) {
    const ch = selector[i] as string;
    if (!top[i]) current += ch;
    else if (/\s/.test(ch)) {
      flush();
      spaced = true;
    } else if (ch === '>' || ch === '+' || ch === '~') {
      flush();
      parts.push(ch);
      spaced = false;
    } else current += ch;
  }
  flush();
  return parts;
}

type Simple = { kind: 'tag' | 'class' | 'id' | 'attribute' | 'pseudo'; name: string; arg?: string };

/** A compound's simple selectors: tag, classes, id, attributes (by name), and pseudo-classes with their arguments. */
function simples(compound: string): Simple[] {
  const out: Simple[] = [];
  let i = 0;
  const name = (): string => {
    let read = '';
    while (i < compound.length) {
      const ch = compound[i] as string;
      if (ch === '\\') {
        const hex = /^[0-9a-fA-F]{1,6}\s?/.exec(compound.slice(i + 1))?.[0];
        read += hex ? String.fromCodePoint(Math.min(parseInt(hex, 16), 0x10ffff)) : (compound[i + 1] ?? '');
        i += 1 + (hex?.length ?? 1);
      } else if (/[\w-]/.test(ch) || ch.charCodeAt(0) > 0x7f) {
        read += ch;
        i++;
      } else break;
    }
    return read;
  };
  while (i < compound.length) {
    const ch = compound[i] as string;
    if (ch === '.' || ch === '#') {
      i++;
      out.push({ kind: ch === '.' ? 'class' : 'id', name: name() });
    } else if (ch === '[') {
      const end = closing(compound, i);
      i++;
      while (/\s/.test(compound[i] ?? '')) i++;
      const attribute = name().toLowerCase();
      // A namespaced attribute ([xlink|href]) isn't checked; [lang|=en] is.
      const namespaced = compound[i] === '|' && compound[i + 1] !== '=';
      if (!namespaced) out.push({ kind: 'attribute', name: attribute });
      i = end + 1;
    } else if (ch === ':') {
      i += compound[i + 1] === ':' ? 2 : 1;
      const pseudo = name().toLowerCase();
      if (compound[i] === '(') {
        const end = closing(compound, i);
        out.push({ kind: 'pseudo', name: pseudo, arg: compound.slice(i + 1, end) });
        i = end + 1;
      } else out.push({ kind: 'pseudo', name: pseudo });
    } else if (ch === '*') {
      i++;
    } else if (ch === '|') {
      // svg|rect: what came before was a namespace, not a tag.
      if (out[out.length - 1]?.kind === 'tag') out.pop();
      i++;
    } else if (/[\w-]/.test(ch) || ch === '\\' || ch.charCodeAt(0) > 0x7f) out.push({ kind: 'tag', name: name().toLowerCase() });
    else i++;
  }
  return out;
}

/** Whether an element could match a compound: its tag, classes, id, attribute names, and one alternative of each :is() or :where(). Other pseudo-classes count as matching. */
function compoundTest(compound: string): Test {
  const parts = simples(compound);
  const of = (kind: Simple['kind']) => parts.filter(simple => simple.kind === kind).map(simple => simple.name);
  const [tags, classes, ids, attrs] = [of('tag'), of('class'), of('id'), of('attribute')];
  const alternatives = parts
    .filter(simple => simple.kind === 'pseudo' && simple.arg !== undefined && ALTERNATIVES.has(simple.name))
    .map(simple => splitList(simple.arg as string).map(branch => compoundTest(splitTop(branch).filter(p => !isCombinator(p)).at(-1) ?? '')));
  return element => {
    if (tags.some(tag => element.tag.toLowerCase() !== tag)) return false;
    const own = attributes(element.attrs);
    const have = new Set((own.get('class') ?? '').split(/\s+/));
    return (
      classes.every(c => have.has(c)) &&
      ids.every(id => own.get('id') === id) &&
      attrs.every(attr => own.has(attr)) &&
      alternatives.every(list => !list.length || list.some(test => test(element)))
    );
  };
}

const ENTITIES: Record<string, string> = { amp: '&', quot: '"', lt: '<', gt: '>', apos: "'" };

/** An element's attributes by lowercase name, values unescaped. */
function attributes(attrs: string): Map<string, string> {
  const unescape = (value: string) => value.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (all, code: string) => (code[0] === '#' ? String.fromCodePoint(parseInt(code.slice(code[1] === 'x' || code[1] === 'X' ? 2 : 1), code[1] === 'x' || code[1] === 'X' ? 16 : 10)) : (ENTITIES[code] ?? all)));
  return new Map([...attrs.matchAll(/([^\s=]+)(?:="([^"]*)")?/g)].map(m => [(m[1] ?? '').toLowerCase(), unescape(m[2] ?? '')]));
}
