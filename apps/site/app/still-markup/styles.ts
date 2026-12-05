// Build only: a page's one block of still styles, cut from its stills' scene
// stylesheets.
//
// Each stylesheet a still's scene uses is cut on its own. A rule stays when
// every class, id, element and attribute its selector names is somewhere in the
// markup of the page's stills that use that stylesheet (states such as :hover
// never are), so it may keep a rule that wouldn't quite match, never drop one
// that would. Then:
//
//   - every selector is scoped with :where() under a class for its stylesheet,
//     which only the stills whose scenes use that stylesheet carry, so nothing
//     else on the page is touched, no specificity changes, and each still gets
//     exactly its own scene's rules, in its scene's order, once per page;
//   - [data-theme=dark] and [data-theme=light] on the stage become the page's
//     theme: the system's, unless the visitor picked one on the root;
//   - custom properties nothing uses are dropped, and @font-face and
//     @keyframes stay only for the families and names the kept rules use, and
//     only if the page's own stylesheets don't already have them.
//
// The block sits in the page's body, after every stylesheet in the head, the
// scene's own included when they arrive later, so inside a still it settles
// every tie: the scene's real rules, arriving after it, say the same things
// and can't change the frame. They never reach into the stage's themed rules,
// since the stage has no data-theme for them to match.
import postcss, { type AtRule, type ChildNode, type Container, type Declaration, type Root, type Rule } from 'postcss';

/** One of the scene stylesheets a page's stills use. */
export type StillSheet = {
  /** Its text, as the build wrote it. */
  css: string;
  /** The class the stills that use it carry, which scopes its rules. */
  scope: string;
  /** The markup of the page's stills that use it. */
  html: string;
};

export type StillStylesInput = {
  /** The stills' scene stylesheets, in the order their scenes link them. */
  sheets: readonly StillSheet[];
  /** The page's own stylesheets' text. */
  page: readonly string[];
  /** Every still's markup on the page, for the custom properties its inline styles use. */
  html: string;
  /** Families to set in another first, such as a font cut down to the page's stills' characters: family → that one. */
  families?: Record<string, string>;
};

const THEME = /\[data-theme(?:=(["']?)(light|dark)\1)?\]/g;
/** Where the stage's data-theme was: StillStage marks the stage with this instead. */
const STAGE_THEME = '[data-still-theme]';
/** States a still never has: nothing is hovered, pressed or focused in it. */
const NEVER = /:(hover|active|focus|focus-visible|focus-within|target|visited)(?![\w-])/;
const FUNCTIONAL = /:(not|is|where|has|matches|nth-child|nth-last-child|nth-of-type|nth-last-of-type|lang|dir|host|host-context|-webkit-any|-moz-any)\(/;

export function stillStyles({ sheets, page, html, families = {} }: StillStylesInput): string {
  const known = new Set<string>();
  for (const css of page) postcss.parse(css).walkAtRules('font-face', face => {
    known.add(keyOf(face));
  });

  const kept: ChildNode[] = [];
  const fonts: AtRule[] = [];
  const frames: AtRule[] = [];
  for (const sheet of sheets) {
    const markup = inventory(sheet.html);
    for (const node of postcss.parse(sheet.css).nodes) kept.push(...keep(node, markup, sheet.scope, fonts, frames));
  }

  // Custom properties: only those the kept declarations or the markup's inline styles use, and what those use in turn.
  const used = new Set(varsIn(html));
  const custom: Declaration[] = [];
  for (const node of kept) walkDecls(node, decl => {
    if (decl.prop.startsWith('--')) custom.push(decl);
    else for (const name of varsIn(decl.value)) used.add(name);
  });
  for (let grew = true; grew; ) {
    grew = false;
    for (const decl of custom) {
      if (!used.has(decl.prop)) continue;
      for (const name of varsIn(decl.value)) {
        if (used.has(name)) continue;
        used.add(name);
        grew = true;
      }
    }
  }
  for (const decl of custom) if (!used.has(decl.prop)) decl.remove();

  const values: string[] = [];
  const animations: string[] = [];
  for (const node of kept) walkDecls(node, decl => {
    values.push(decl.value.toLowerCase().replace(/["']/g, ''));
    if (/^(-webkit-)?animation(-name)?$/.test(decl.prop)) animations.push(...decl.value.split(/[\s,]+/));
  });
  const text = values.join(';');
  const seen = new Set<string>();
  const faces = fonts.filter(face => {
    const family = face.nodes?.find((n): n is Declaration => n.type === 'decl' && n.prop === 'font-family')?.value.replace(/["']/g, '').toLowerCase();
    const key = keyOf(face);
    if (!family || !text.includes(family) || known.has(key) || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const named = new Set<string>();
  const keyframes = frames.filter(rule => {
    const key = keyOf(rule);
    if (!animations.includes(rule.params.trim()) || named.has(key)) return false;
    named.add(key);
    return true;
  });

  for (const [family, first] of Object.entries(families)) {
    const named = new RegExp(`(^|[\\s,/])(["']?)${family}\\2(?=\\s*(,|!|$))`, 'g');
    for (const node of kept) walkDecls(node, decl => {
      if (/^(font|font-family)$/.test(decl.prop) || decl.prop.startsWith('--')) decl.value = decl.value.replace(named, `$1"${first}",$2${family}$2`);
    });
  }

  return [...faces, ...keyframes, ...kept].map(print).filter(Boolean).join('');
}

/** What a scene's rule becomes for the still: nothing, or itself scoped (and themed) with only what's needed. */
function keep(node: ChildNode, markup: Inventory, scope: string, fonts: AtRule[], frames: AtRule[]): ChildNode[] {
  if (node.type === 'comment' || node.type === 'decl') return [];
  if (node.type === 'atrule') {
    if (node.name === 'font-face') {
      fonts.push(node);
      return [];
    }
    if (/keyframes$/.test(node.name)) {
      frames.push(node);
      return [];
    }
    if (!node.nodes) return []; // @import, @charset, @layer statements
    if (node.name === 'property') return [node];
    const children = node.nodes.flatMap(child => keep(child, markup, scope, fonts, frames));
    if (!children.length) return [];
    const copy = node.clone({ nodes: [] });
    copy.append(children);
    return [copy];
  }
  if (node.nodes.some(child => child.type === 'rule' || child.type === 'atrule')) throw new Error(`Nested CSS isn't supported in a markup still: ${node.selector}`);
  const at = `:where(.${scope})`;
  const base: string[] = [];
  const themed: Record<'light' | 'dark', string[]> = { light: [], dark: [] };
  for (const selector of node.selectors) {
    const themes = [...selector.matchAll(THEME)].map(match => match[2] as 'light' | 'dark' | undefined);
    const plain = selector.replace(THEME, STAGE_THEME);
    if (!matches(plain, markup)) continue;
    const scoped = scopeSelector(plain, at);
    const theme = themes.find(Boolean);
    if (theme) themed[theme].push(scoped);
    else base.push(scoped);
  }
  const out: ChildNode[] = [];
  if (base.length) out.push(node.clone({ selectors: base }));
  for (const theme of ['light', 'dark'] as const) {
    const list = themed[theme];
    if (!list.length) continue;
    const other = theme === 'dark' ? 'light' : 'dark';
    // A visitor's pick on the root wins; without one, the system's.
    out.push(node.clone({ selectors: list.map(s => `:where(:root[data-theme=${theme}]) ${s}`) }));
    const media = postcss.atRule({ name: 'media', params: `(prefers-color-scheme:${theme})` });
    media.append(node.clone({ selectors: list.map(s => `:where(:root:not([data-theme=${other}])) ${s}`) }));
    out.push(media);
  }
  return out;
}

/** The selector under the still's element. A leading :root or html is the still's element itself. */
function scopeSelector(selector: string, at: string) {
  const root = /^\s*(?::root|html)(?![\w-])/.exec(selector);
  return root ? `${at}${selector.slice(root[0].length)}` : `${at} ${selector.trim()}`;
}

type Inventory = { tags: Set<string>; classes: Set<string>; ids: Set<string>; attrs: Set<string>; values: Set<string> };

function inventory(html: string): Inventory {
  const found: Inventory = { tags: new Set(), classes: new Set(), ids: new Set(), attrs: new Set(), values: new Set() };
  for (const tag of html.matchAll(/<([a-zA-Z][\w:-]*)((?:\s+[^\s=/>]+(?:="[^"]*")?)*)\s*\/?>/g)) {
    found.tags.add((tag[1] ?? '').toLowerCase());
    for (const attr of (tag[2] ?? '').matchAll(/([^\s=/>]+)(?:="([^"]*)")?/g)) {
      const name = (attr[1] ?? '').toLowerCase();
      const value = decode(attr[2] ?? '');
      found.attrs.add(name);
      found.values.add(`${name}=${value}`);
      if (name === 'class') for (const c of value.split(/\s+/)) if (c) found.classes.add(c);
      if (name === 'id') found.ids.add(value);
    }
  }
  return found;
}

const decode = (value: string) => value.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

/** True when everything the selector names, outside :not(), :is() and the like, is in the markup. */
function matches(selector: string, markup: Inventory): boolean {
  const bare = stripFunctions(selector);
  if (NEVER.test(bare)) return false;
  // Pseudo-elements and the remaining simple pseudo-classes say nothing about which elements exist.
  const simple = bare.replace(/::?[\w-]+/g, '');
  let i = 0;
  const ident = () => {
    let name = '';
    while (i < simple.length) {
      const ch = simple[i] ?? '';
      if (ch === '\\') {
        const hex = /^[\da-fA-F]{1,6} ?/.exec(simple.slice(i + 1));
        if (hex) {
          name += String.fromCodePoint(parseInt(hex[0], 16));
          i += 1 + hex[0].length;
        } else {
          name += simple[i + 1] ?? '';
          i += 2;
        }
      } else if (/[\w-]/.test(ch) || ch.charCodeAt(0) > 127) {
        name += ch;
        i += 1;
      } else break;
    }
    return name;
  };
  while (i < simple.length) {
    const ch = simple[i] ?? '';
    if (ch === '.') {
      i += 1;
      if (!markup.classes.has(ident())) return false;
    } else if (ch === '#') {
      i += 1;
      if (!markup.ids.has(ident())) return false;
    } else if (ch === '[') {
      const end = closing(simple, i, '[', ']');
      const body = simple.slice(i + 1, end).trim();
      i = end + 1;
      const attr = /^([\w:-]+)\s*(?:([~|^$*]?=)\s*(?:"([^"]*)"|'([^']*)'|([^\s\]]+))\s*[is]?)?$/.exec(body);
      if (!attr) continue;
      const name = (attr[1] ?? '').toLowerCase();
      if (!markup.attrs.has(name)) return false;
      const value = attr[3] ?? attr[4] ?? attr[5];
      if (attr[2] === '=' && value !== undefined && !markup.values.has(`${name}=${value}`)) return false;
    } else if (/[a-zA-Z]/.test(ch)) {
      const tag = ident().toLowerCase();
      if (!markup.tags.has(tag)) return false;
    } else i += 1;
  }
  return true;
}

/** The selector without functional pseudo-classes and their arguments. */
function stripFunctions(selector: string): string {
  let out = selector;
  for (let match = FUNCTIONAL.exec(out); match; match = FUNCTIONAL.exec(out)) {
    const open = match.index + match[0].length - 1;
    out = out.slice(0, match.index) + out.slice(closing(out, open, '(', ')') + 1);
  }
  return out;
}

function closing(text: string, open: number, start: string, end: string): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\\') i += 1;
    else if (ch === '"' || ch === "'") i = text.indexOf(ch, i + 1);
    else if (ch === start) depth += 1;
    else if (ch === end && --depth === 0) return i;
    if (i < 0) break;
  }
  return text.length;
}

function varsIn(value: string): string[] {
  return [...value.matchAll(/var\(\s*(--[\w-]+)/g)].map(match => match[1] ?? '');
}

function walkDecls(node: ChildNode, visit: (decl: Declaration) => void) {
  if (node.type === 'decl') visit(node);
  else if ('nodes' in node && node.nodes) (node as Container).walkDecls(visit);
}

/** A rule's identity across files: its at-rule context and its text. */
function keyOf(node: Rule | AtRule): string {
  const context: string[] = [];
  for (let parent = node.parent; parent && parent.type === 'atrule'; parent = parent.parent) context.unshift(`@${(parent as AtRule).name} ${(parent as AtRule).params}`);
  return `${context.join('|')}|${print(node)}`;
}

/** Compact CSS for a node, as the minified stylesheets have it. */
function print(node: ChildNode | Root): string {
  if (node.type === 'decl') return `${node.prop}:${node.value}${node.important ? '!important' : ''}`;
  if (node.type === 'rule') {
    const decls = node.nodes.flatMap(child => (child.type === 'decl' ? [print(child)] : []));
    return decls.length ? `${node.selector}{${decls.join(';')}}` : '';
  }
  if (node.type === 'atrule') {
    if (!node.nodes) return `@${node.name} ${node.params};`;
    const body = node.nodes.map(child => print(child)).join(node.nodes.every(child => child.type === 'decl') ? ';' : '');
    return body ? `@${node.name}${node.params ? ` ${node.params}` : ''}{${body}}` : '';
  }
  if (node.type === 'root') return node.nodes.map(print).join('');
  return '';
}
