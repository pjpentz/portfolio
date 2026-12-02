// Copies the site's source into the public repo. It takes a ref of this repo, main
// by default, leaves out what docs/private/publish-leave-out.json lists, and checks
// the copy. Then it commits it in the public repo, lists what's new and never
// pushes. Run with Node 22.22+.
//
//   node tools/publish.ts --out <public repo>          export main and commit it there
//   node tools/publish.ts --out <public repo> --check  export and check, without committing
//   node tools/publish.ts --out <public repo> --ref <ref>
//
// The public repo is generated, like the site build. Never edit it by hand, and
// never give it this repo's history. It starts as an empty `git init` folder. The
// first export adds .public-copy, and the tool writes only into a repo that has it.
// Only the top-level places and docs in PUBLIC_TOP and PUBLIC_DOCS go out, so
// anything new stays private until someone lists it. The leave-out list and the
// words that must never be public (docs/private/publish-blocklist.txt, one per line
// with # for comments) both live in docs/private, which never goes out, and the
// export refuses to run without them.
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, posix, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));

/** A path the public copy leaves out, and why. */
export type LeaveOut = { pattern: RegExp; why: string };

/** The one rule built in: private notes never go out. The rest are in docs/private/publish-leave-out.json. */
export const ALWAYS_LEFT_OUT: LeaveOut[] = [{ pattern: /^docs\/private\//, why: 'private notes' }];

/**
 * Reads the leave-out list: a JSON array of { "pattern", "why" } and an optional
 * "flags", each pattern a regular expression on a path from the repo root.
 */
export function readLeaveOut(text: string): LeaveOut[] {
  const rules: unknown = JSON.parse(text);
  if (!Array.isArray(rules)) throw new Error('the leave-out list is not an array');
  return rules.map((rule: { pattern?: unknown; why?: unknown; flags?: unknown }) => {
    if (typeof rule.pattern !== 'string' || typeof rule.why !== 'string') throw new Error('each leave-out rule needs a "pattern" and a "why"');
    return { pattern: new RegExp(rule.pattern, typeof rule.flags === 'string' ? rule.flags : ''), why: rule.why };
  });
}

/**
 * Everything else goes out only from these places, so a new folder at the top or a
 * new doc stays private until someone decides it's public: add it here, or move it
 * to docs/private.
 */
export const PUBLIC_TOP = new Set(['.claude', '.gitignore', '.public-copy', 'AGENTS.md', 'CLAUDE.md', 'README.md', 'apps', 'content', 'docs', 'package.json', 'packages', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', 'products', 'scenes', 'tools', 'tsconfig.base.json', 'vercel.json']);
export const PUBLIC_DOCS = new Set(['README.md', 'design-system-audit.md', 'design-system-implementation.md', 'coded-product-demos.md', 'review-rubric.md', 'studio-and-design-system.md']);

/** Why a kept path isn't allowed out, or null when it is. */
export function notListed(path: string): string | null {
  const [top = '', ...rest] = path.split('/');
  if (!PUBLIC_TOP.has(top)) return `${path} is in a new top-level place. Add "${top}" to PUBLIC_TOP in tools/publish.ts if it's meant to be public.`;
  if (top === 'docs' && !PUBLIC_DOCS.has(rest.join('/'))) return `${path} is a new doc. Add it to PUBLIC_DOCS in tools/publish.ts if it's meant to be public, or move it to docs/private.`;
  return null;
}

/** Files that hold secrets by their name alone. */
const SECRET_FILES = /(?:^|\/)(?:\.env(?:\.(?!example$)[^/]*)?|id_[a-z0-9]+|[^/]+\.(?:pem|p12|pfx|key))$/i;

/** The file the public repo carries to show this tool made it; the tool won't write into a repo without it. */
export const MARKER = '.public-copy';
export const MARKER_TEXT = 'This repo is generated from a private working repo by tools/publish.ts. Every update replaces it whole, so edits made here are lost.\n';

/** Strings that look like keys or tokens. */
const SECRETS = /sk-ant-[\w-]{10,}|sk-(?:proj|svcacct|admin)-[\w-]{20,}|sk-[A-Za-z0-9]{32,}|gh[oprsu]_[A-Za-z0-9]{30,}|github_pat_\w{20,}|AKIA[0-9A-Z]{16}|AIza[\w-]{35}|xox[abprs]-[\w-]{10,}|BEGIN [A-Z ]*PRIVATE KEY|figd_[\w-]{20,}|hf_[A-Za-z0-9]{30,}|[sr]k_live_[A-Za-z0-9]{20,}|sk_[a-f0-9]{40,}|eyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{10,}/;

/** GitHub warns about files over 50 MB and refuses them over 100 MB. */
const MAX_BYTES = 50 * 1024 * 1024;

export const leftOut = (path: string, rules: readonly LeaveOut[] = ALWAYS_LEFT_OUT) => rules.find(rule => rule.pattern.test(path));

/** The blocklist's words, lowercased, without blank lines and comments. */
export function readBlocklist(text: string): string[] {
  return text.split('\n').map(line => line.replace(/#.*/, '').trim().toLowerCase()).filter(Boolean);
}

function files(dir: string, base = dir): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return files(path, base);
    return [relative(base, path).split(sep).join('/')];
  });
}

/** The bytes with ASCII letters lowercased, so a word matches in any case, in any encoding that keeps ASCII. */
function lowerAscii(bytes: Buffer): Buffer {
  const lower = Buffer.from(bytes);
  for (let i = 0; i < lower.length; i++) {
    const byte = lower[i] ?? 0;
    if (byte >= 65 && byte <= 90) lower[i] = byte + 32;
  }
  return lower;
}

/**
 * Whether `word` is anywhere in the lowercased bytes: as UTF-8, or as UTF-16 in
 * either byte order. Buffer.indexOf tries every offset, so a word that starts at
 * an odd byte inside a binary file is found too.
 */
function hasWord(lower: Buffer, word: string): number {
  const utf16 = Buffer.from(word, 'utf16le');
  for (const pattern of [Buffer.from(word, 'utf8'), utf16, Buffer.from(utf16).swap16()]) {
    const at = lower.indexOf(pattern);
    if (at !== -1) return at;
  }
  return -1;
}

const ascii = (bytes: Buffer, at: number, length: number) => bytes.toString('latin1', at, at + length);

const MEDIA = /\.(jpe?g|png|webp|gif|tiff?|avif|heic|heif|mp4|mov|m4a)$/;

/** A PNG text chunk's text, inflated when it's compressed (zTXt, and iTXt with its flag set). */
function pngText(type: string, data: Buffer): string {
  const keywordEnd = data.indexOf(0);
  if (keywordEnd === -1) return data.toString('latin1');
  try {
    if (type === 'zTXt') return inflateSync(data.subarray(keywordEnd + 2)).toString('latin1');
    if (type === 'iTXt' && data[keywordEnd + 1] === 1) {
      // Keyword, flag, method, language tag, translated keyword, then the text.
      const language = data.indexOf(0, keywordEnd + 3);
      const translated = data.indexOf(0, language + 1);
      return inflateSync(data.subarray(translated + 1)).toString('utf8');
    }
  } catch {
    // Text that won't inflate is checked as it is.
  }
  return data.toString('latin1');
}

/**
 * Text a file keeps compressed, inflated so it gets the same checks as the rest:
 * a PNG's text chunks, and a PDF's Flate streams (the resume's text is in those).
 */
export function compressedText(path: string, bytes: Buffer): string[] {
  const lower = path.toLowerCase();
  const texts: string[] = [];
  if (lower.endsWith('.png') && ascii(bytes, 1, 3) === 'PNG') {
    for (let at = 8; at + 8 <= bytes.length;) {
      const length = bytes.readUInt32BE(at), type = ascii(bytes, at + 4, 4);
      if (type === 'zTXt' || type === 'iTXt') texts.push(pngText(type, bytes.subarray(at + 8, at + 8 + length)));
      if (type === 'IEND') break;
      at += 12 + length;
    }
  } else if (lower.endsWith('.pdf')) {
    // A stream's data follows its dictionary's ">>", the keyword and a line break, up to "endstream".
    const source = bytes.toString('latin1');
    for (const match of source.matchAll(/>>\s*stream\r?\n/g)) {
      const start = match.index + match[0].length;
      const end = source.indexOf('endstream', start);
      if (end === -1) break;
      try {
        texts.push(inflateSync(bytes.subarray(start, end)).toString('latin1'));
      } catch {
        // Not a Flate stream, or not one this can read: its raw bytes are checked already.
      }
    }
  }
  return texts;
}

/**
 * What an image or video carries that could say where it was made: Exif, location
 * in XMP, or a video's location atom. Read from the file's own structure, all the
 * way through, not from a fixed number of bytes at the start. Null when there's none.
 */
export function mediaMetadata(path: string, bytes: Buffer): string | null {
  const lower = path.toLowerCase();
  // XMP is plain text wherever a format keeps it, as in an AVIF's or HEIC's XMP item.
  if (MEDIA.test(lower) && (bytes.includes('GPSLatitude') || bytes.includes('GPSLongitude'))) return 'location in its XMP';
  if (/\.jpe?g$/.test(lower) && bytes[0] === 0xff && bytes[1] === 0xd8) {
    // Segments from the start of the image to the start of its scan.
    for (let at = 2; at + 4 <= bytes.length && bytes[at] === 0xff;) {
      // A marker can be padded with extra 0xFF bytes.
      if (bytes[at + 1] === 0xff) { at += 1; continue; }
      const marker = bytes[at + 1] ?? 0;
      if (marker === 0xda || marker === 0xd9) break;
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { at += 2; continue; }
      const length = bytes.readUInt16BE(at + 2);
      const segment = bytes.subarray(at + 4, at + 2 + length);
      if (marker === 0xe1 && ascii(segment, 0, 6) === 'Exif\0\0') return 'Exif data';
      if (marker === 0xe1 && segment.includes('GPS')) return 'location in its XMP';
      at += 2 + length;
    }
  } else if (lower.endsWith('.png') && ascii(bytes, 1, 3) === 'PNG') {
    for (let at = 8; at + 8 <= bytes.length;) {
      const length = bytes.readUInt32BE(at), type = ascii(bytes, at + 4, 4);
      if (type === 'eXIf') return 'Exif data';
      if (/^(?:tEXt|zTXt|iTXt)$/.test(type) && pngText(type, bytes.subarray(at + 8, at + 8 + length)).includes('GPS')) return 'location in its text';
      if (type === 'IEND') break;
      at += 12 + length;
    }
  } else if (lower.endsWith('.webp') && ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP') {
    for (let at = 12; at + 8 <= bytes.length;) {
      const type = ascii(bytes, at, 4), length = bytes.readUInt32LE(at + 4);
      if (type === 'EXIF') return 'Exif data';
      if (type === 'XMP ' && bytes.subarray(at + 8, at + 8 + length).includes('GPS')) return 'location in its XMP';
      at += 8 + length + (length % 2);
    }
  } else if (/\.(avif|heic|heif|mp4|mov|m4a)$/.test(lower)) {
    // ISO media boxes: Exif is an item in the meta box; a video's location is a ©xyz atom.
    // The classic ©xyz atom, or QuickTime's location key (com.apple.quicktime.location.ISO6709).
    if (/\.(mp4|mov|m4a)$/.test(lower) && (bytes.includes(Buffer.from([0xa9, 0x78, 0x79, 0x7a])) || bytes.includes('location.ISO6709'))) return 'a location atom';
    // Exif's own header, wherever its box sits (a video keeps its meta box inside moov).
    if (bytes.includes('Exif\0\0')) return 'Exif data';
    for (let at = 0; at + 8 <= bytes.length;) {
      let length = bytes.readUInt32BE(at);
      const type = ascii(bytes, at + 4, 4);
      if (length === 1 && at + 16 <= bytes.length) length = Number(bytes.readBigUInt64BE(at + 8));
      if (length === 0) length = bytes.length - at;
      if (length < 8) break;
      if (type === 'meta' && bytes.subarray(at, at + length).includes('Exif')) return 'Exif data';
      at += length;
    }
  }
  return null;
}

/** Everything in an exported copy that mustn't be public. Empty when it's clean. */
export function findProblems(dir: string, blocked: readonly string[], rules: readonly LeaveOut[] = ALWAYS_LEFT_OUT): string[] {
  const problems: string[] = [];
  for (const path of files(dir)) {
    const full = join(dir, path);
    // A link would point the public repo at a path on this machine.
    if (lstatSync(full).isSymbolicLink()) { problems.push(`${path} is a symbolic link; the public copy holds only files.`); continue; }
    const rule = leftOut(path, rules);
    if (rule) problems.push(`${path} is ${rule.why}; it should have been left out.`);
    const unlisted = notListed(path);
    if (unlisted) problems.push(unlisted);
    if (path.endsWith('.md') && /<!-- \/?private/.test(readFileSync(full, 'utf8'))) problems.push(`${path} still has a <!-- private --> marker in it.`);
    if (SECRET_FILES.test(path)) problems.push(`${path} is the kind of file that holds keys; it can't be public.`);
    const lowerPath = path.toLowerCase();
    for (const word of blocked) if (lowerPath.includes(word)) problems.push(`${path}: its name has a blocked word.`);
    const size = statSync(full).size;
    if (size > MAX_BYTES) problems.push(`${path} is ${Math.round(size / 1048576)} MB, over GitHub's 50 MB.`);
    const bytes = readFileSync(full);
    const metadata = mediaMetadata(path, bytes);
    if (metadata) problems.push(`${path} has ${metadata}, which can say where it was made. Strip it.`);
    // Where something is: a line in a text file; a binary file only says so.
    const text = bytes.includes(0) ? null : bytes.toString('utf8');
    const where = (at: number) => (text !== null && at >= 0 ? `line ${bytes.subarray(0, at).toString('utf8').split('\n').length}` : 'in binary data');
    const lower = lowerAscii(bytes);
    const decompressed = compressedText(path, bytes);
    // Back to bytes as UTF-8, the encoding the blocklist's words are matched in.
    const inflated = decompressed.map(t => lowerAscii(Buffer.from(t, 'utf8')));
    for (const word of blocked) {
      const at = hasWord(lower, word);
      if (at !== -1) problems.push(`${path} has a blocked word (${where(at)}).`);
      else if (inflated.some(t => hasWord(t, word) !== -1)) problems.push(`${path} has a blocked word (in compressed data).`);
    }
    // Keys as ASCII, as UTF-16 with its zero bytes dropped, and in compressed text.
    const asText = bytes.toString('latin1');
    const secret = SECRETS.exec(asText);
    if (secret) problems.push(`${path} has something that looks like a key or token (${where(secret.index)}).`);
    else if (text === null && SECRETS.test(Buffer.from(bytes.filter(byte => byte !== 0)).toString('latin1'))) problems.push(`${path} has something that looks like a key or token (in binary data).`);
    else if (decompressed.some(t => SECRETS.test(t))) problems.push(`${path} has something that looks like a key or token (in compressed data).`);
  }
  return problems;
}

/** A remote's repository however it's spelled: https, ssh or scp-style, with or without a user, a port or .git. */
export function repoIdentity(url: string): string {
  return url
    .trim()
    .replace(/^[a-z+]+:\/\//i, '')
    .replace(/^[^@/]+@/, '')
    .replace(/^([^/:]+):\d+\//, '$1/')
    .replace(/^([^/:]+):(?!\d)/, '$1/')
    .replace(/\.git\/?$/, '')
    .replace(/\/+$/, '')
    .toLowerCase();
}

const git = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();

/**
 * Whether any commit in `other` is also in `source`: a clone of it, even a
 * shallow one, or a repo that ever fetched from it. Pushing one would publish
 * private history.
 */
function sharesHistory(other: string, source: string): boolean {
  const commits = git(other, 'rev-list', '--all');
  if (!commits) return false;
  const check = spawnSync('git', ['cat-file', '--batch-check'], { cwd: source, input: commits, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  // If git can't answer, assume the worst.
  if (check.error || check.status !== 0) return true;
  return check.stdout.split('\n').some(line => line && !line.endsWith(' missing'));
}

const remotes = (dir: string) => git(dir, 'remote', '-v').split('\n').map(line => line.split(/\s+/)[1]).filter((url): url is string => Boolean(url));

/**
 * Why `outPath` can't take the public copy, or null when it can. The public repo
 * is its own repo, outside this one once symlinks are resolved, with its own
 * remote and none of this one's commits.
 */
export function destinationProblem(outPath: string, source = root): string | null {
  if (!existsSync(outPath)) return `${outPath} doesn't exist. Make a fresh repo there first: git init -b main ${outPath}`;
  const out = realpathSync(outPath), home = realpathSync(source);
  if (out === home || out.startsWith(home + sep)) return `${out} is inside this repo. The public repo lives in its own folder.`;
  // Clearing a folder that holds this repo would delete it.
  if (home.startsWith(out + sep)) return `${out} holds this repo. The public repo lives in its own folder, beside this one.`;
  if (!existsSync(join(out, '.git'))) return `${out} isn't a git repo. Make one first: git init -b main ${out}`;
  const ours = new Set(remotes(home).map(repoIdentity));
  if (remotes(out).some(url => ours.has(repoIdentity(url)))) return `${out} pushes to this repo's own remote. The public repo needs its own GitHub repo.`;
  if (sharesHistory(out, home)) return `${out} shares history with this repo, so pushing it would publish every private commit. Use a fresh repo.`;
  // Every update replaces the folder whole, so only a repo this tool made, or a brand new empty one.
  const made = spawnSync('git', ['rev-parse', '--verify', '--quiet', 'HEAD'], { cwd: out }).status === 0;
  if (made) {
    if (!existsSync(join(out, MARKER))) return `${out} has commits but no ${MARKER}, so this tool didn't make it. It won't replace another repo's files.`;
    if (git(out, 'status', '--porcelain')) return `${out} has changes of its own. The public repo is never edited by hand: commit or discard them first.`;
  } else if (readdirSync(out).some(entry => entry !== '.git' && entry !== '.vercel')) {
    return `${out} is a new repo but not an empty one. Start from an empty folder: git init -b main <folder>`;
  }
  if (spawnSync('git', ['symbolic-ref', '--quiet', 'HEAD'], { cwd: out }).status !== 0) return `${out} isn't on a branch. Check out its main branch first.`;
  return null;
}

/** The options: --out <dir>, --ref <ref> and --check, and nothing else, so a typo never turns a check into a commit. */
export function parseArgs(argv: readonly string[]): { out: string; ref: string; check: boolean } | string {
  let out: string | undefined, ref = 'main', check = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--check') check = true;
    else if (arg === '--out' || arg === '--ref') {
      const value = argv[i + 1];
      if (!value || value.startsWith('--')) return `${arg} needs a value.`;
      if (arg === '--out') out = value;
      else ref = value;
      i++;
    } else return `Unknown option ${arg}. The options are --out <public repo>, --ref <ref> and --check.`;
  }
  if (!out) return 'Name the public repo with --out <dir>.';
  return { out, ref, check };
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

/**
 * Applies the private-repo markers in a Markdown file. A line `<!-- private -->`
 * opens a passage that runs to `<!-- /private -->`, and any other line holding
 * `<!-- private -->` (a table row, say) is one line on its own: the public copy
 * drops both. `<!-- public: text -->` shows its text in the public copy only. In
 * the private repo the comments are invisible and everything reads as usual.
 * Returns the new text, or a problem when a passage never closes.
 */
export function applyMarkers(text: string): { text: string } | { problem: string } {
  const out: string[] = [];
  let open = -1;
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    const bare = line.trim();
    if (open !== -1) {
      if (bare === '<!-- /private -->') open = -1;
      return;
    }
    if (bare === '<!-- private -->') { open = i; return; }
    if (bare === '<!-- /private -->') return;
    if (line.includes('<!-- private -->')) return;
    out.push(line.replace(/<!-- public: ([\s\S]*?) -->/g, '$1'));
  });
  if (open !== -1) return { problem: `a <!-- private --> passage opened on line ${open + 1} never closes` };
  // Where a passage came out, no more than one blank line is left.
  return { text: out.join('\n').replace(/\n{3,}/g, '\n\n') };
}

/** Applies the markers to every Markdown file in the copy. Returns the files it changed and any problems. */
function applyAllMarkers(dir: string): { changed: number; problems: string[] } {
  let changed = 0;
  const problems: string[] = [];
  for (const path of files(dir).filter(p => p.endsWith('.md'))) {
    const full = join(dir, path);
    const before = readFileSync(full, 'utf8');
    if (!before.includes('<!-- private') && !before.includes('<!-- /private') && !before.includes('<!-- public:')) continue;
    const result = applyMarkers(before);
    if ('problem' in result) { problems.push(`${path}: ${result.problem}.`); continue; }
    if (result.text !== before) { writeFileSync(full, result.text); changed++; }
  }
  return { changed, problems };
}

/**
 * A Markdown link, image links aside: its text (with at most one level of brackets
 * inside), a destination without spaces or parentheses, and an optional "title".
 * A destination with parentheses doesn't match at all, so it's left as it is.
 */
const LINK = /(?<!!)\[((?:[^[\]\n]|\[[^[\]\n]*\])+)\]\(([^()\s]+)(?:\s+"[^"\n]*")?\)/g;

/** Rewrites the links in a line, leaving `code spans` alone. */
function relinkLine(line: string, relink: (link: string, text: string, target: string) => string): string {
  return line.split(/(`+[^`]*`+)/).map((part, i) => (i % 2 === 1 ? part : part.replace(LINK, relink))).join('');
}

/**
 * Turns links in the copy's Markdown that point at a file it doesn't have, such as
 * a left-out doc, into their plain text, so the public docs have no dead links. The
 * private repo keeps its links. Code, fenced or in a span, stays as it is. Returns
 * how many links it changed.
 */
export function unlinkMissing(dir: string): number {
  let count = 0;
  for (const path of files(dir).filter(p => p.endsWith('.md'))) {
    const full = join(dir, path);
    const before = readFileSync(full, 'utf8');
    const relink = (link: string, text: string, target: string) => {
      // Web addresses, site routes and anchors on the same page stay.
      if (/^(?:[a-z][a-z+.-]*:|#|\/)/i.test(target)) return link;
      let file: string;
      try {
        file = decodeURIComponent(target.split(/[#?]/)[0] ?? '');
      } catch {
        return link;
      }
      const resolved = posix.normalize(posix.join(posix.dirname(path), file));
      if (!file || resolved.startsWith('..') || existsSync(join(dir, resolved))) return link;
      count++;
      return text;
    };
    let fence: string | null = null;
    const after = before.split('\n').map(line => {
      const opener = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
      if (fence) {
        if (opener && opener[0] === fence[0] && opener.length >= fence.length) fence = null;
        return line;
      }
      if (opener) {
        fence = opener;
        return line;
      }
      return relinkLine(line, relink);
    }).join('\n');
    if (after !== before) writeFileSync(full, after);
  }
  return count;
}

/** Exports `ref` into a temporary folder, without what's left out. Returns the folder and what was dropped. */
function exportCopy(ref: string, work: string, rules: readonly LeaveOut[]): { copy: string; dropped: string[]; unlinked: number; markerProblems: string[] } {
  const copy = join(work, 'copy');
  mkdirSync(copy);
  execFileSync('git', ['archive', '--format=tar', '-o', join(work, 'source.tar'), ref], { cwd: root });
  execFileSync('tar', ['-xf', join(work, 'source.tar'), '-C', copy]);
  const dropped = files(copy).filter(path => leftOut(path, rules));
  for (const path of dropped) rmSync(join(copy, path));
  // Folders the left-out files leave empty.
  execFileSync('find', [copy, '-type', 'd', '-empty', '-delete']);
  writeFileSync(join(copy, MARKER), MARKER_TEXT);
  const markers = applyAllMarkers(copy);
  const unlinked = unlinkMissing(copy);
  return { copy, dropped, unlinked, markerProblems: markers.problems };
}

/** What an export would add and remove, against the public repo's last commit. */
function changes(copyFiles: readonly string[], out: string): string {
  // -z keeps names with accents or spaces as they are, unquoted.
  const before = new Set(spawnSync('git', ['ls-files', '-z'], { cwd: out, encoding: 'utf8' }).stdout.split('\0').filter(Boolean));
  const now = new Set(copyFiles);
  const added = copyFiles.filter(path => !before.has(path));
  const removed = [...before].filter(path => !now.has(path));
  const list = (label: string, paths: string[]) => (paths.length ? `\n${label} (${paths.length}):\n${paths.slice(0, 60).map(path => `  ${path}`).join('\n')}${paths.length > 60 ? `\n  … and ${paths.length - 60} more` : ''}` : '');
  return list('New in the public repo', added) + list('Gone from the public repo', removed) || '\nNo files added or removed.';
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = parseArgs(process.argv.slice(2));
  if (typeof args === 'string') fail(args);
  const { ref, check: checkOnly } = args;

  const blocklistFile = join(root, 'docs/private/publish-blocklist.txt');
  if (!existsSync(blocklistFile)) fail(`No blocklist at ${relative(root, blocklistFile)}: the export won't run without one.`);
  const blocked = readBlocklist(readFileSync(blocklistFile, 'utf8'));
  if (!blocked.length) fail(`${relative(root, blocklistFile)} has no words in it: the export won't run without them.`);
  const leaveOutFile = join(root, 'docs/private/publish-leave-out.json');
  if (!existsSync(leaveOutFile)) fail(`No leave-out list at ${relative(root, leaveOutFile)}: the export won't run without one.`);
  let rules: LeaveOut[];
  try {
    rules = [...ALWAYS_LEFT_OUT, ...readLeaveOut(readFileSync(leaveOutFile, 'utf8'))];
  } catch (error) {
    fail(`${relative(root, leaveOutFile)} can't be read: ${error instanceof Error ? error.message : String(error)}.`);
  }

  const problem = destinationProblem(resolve(args.out));
  if (problem) fail(problem);
  const out = realpathSync(resolve(args.out));

  const sha = git(root, 'rev-parse', '--verify', `${ref}^{commit}`);
  const short = sha.slice(0, 7);
  const work = mkdtempSync(join(tmpdir(), 'publish-'));
  let message: string;
  let ok = false;
  try {
    const { copy, dropped, unlinked, markerProblems } = exportCopy(sha, work, rules);
    const problems = [...markerProblems, ...findProblems(copy, blocked, rules)];
    if (problems.length) {
      message = `The public copy of ${ref} (${short}) has ${problems.length} problem${problems.length === 1 ? '' : 's'}; nothing was committed:\n${problems.map(p => `  ${p}`).join('\n')}`;
    } else {
      const copyFiles = files(copy);
      message = `Exported ${ref} (${short}): ${copyFiles.length} files, ${dropped.length} left out, ${unlinked} link${unlinked === 1 ? '' : 's'} to them made plain text, no problems.${changes(copyFiles, out)}`;
      ok = true;
      if (!checkOnly) {
        // Replace the public repo's files with the copy, keeping its .git and Vercel's link to its project (.vercel, which git ignores).
        for (const entry of readdirSync(out)) if (entry !== '.git' && entry !== '.vercel') rmSync(join(out, entry), { recursive: true, force: true });
        cpSync(copy, out, { recursive: true });
        git(out, 'add', '--all');
        // `git diff --cached --quiet` exits 1 when something is staged.
        if (spawnSync('git', ['diff', '--cached', '--quiet'], { cwd: out }).status === 0) {
          message += `\n${out} already matches; nothing to commit.`;
        } else {
          git(out, 'commit', '--quiet', '-m', `Source as of ${new Date().toISOString().slice(0, 10)}`, '-m', `Exported from ${short} by tools/publish.ts.`);
          message += `\nCommitted in ${out}: ${git(out, 'log', '-1', '--format=%h %s')}. Nothing is pushed: look over the list above, then push it.`;
        }
      }
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
  if (!ok) fail(message);
  console.log(message);
}
