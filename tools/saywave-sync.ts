// Copies the Saywave source files the demos reuse into products/saywave/src/vendor
// and regenerates the package's scoped Tailwind stylesheet. Run it after the
// product changes, then review the diff and the README's file map.
//
//   node tools/saywave-sync.ts <path to the saywave repo>
//
// What it changes, and nothing else:
//  1. `@common/…` imports become relative paths, and relative imports get explicit
//     .ts extensions as the portfolio writes them. The vendor folder mirrors the
//     product's src/, so every other import keeps working unchanged.
//  2. transitionCore's three `random: Math.random` become a fixed source, so a
//     replayed frame is identical every time. They only matter at dt 0, where the
//     renderers never draw a random number.
//  3. A non-null assertion (`!`) after each index read the portfolio's
//     noUncheckedIndexedAccess flags. Type-only: the emitted JavaScript is the same.
//  4. Tailwind 3.4 from the product's own node_modules compiles the classes the
//     ported components use into src/tailwind.generated.css, scoped under `.sw`.
//  5. visualizerCore stamps each Pixel guest seven columns ahead of the write
//     head, so the character comes out from behind the caret with the tape. The
//     app stamps it over the seven columns just printed, which reads as bars
//     turning into a sprite once a demo zooms in. A deliberate demo change.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const pkg = join(root, 'products/saywave');
const vendor = join(pkg, 'src/vendor');

/** Product files copied as they are, by their path under the product's src/. */
export const FILES = [
  'common/constants.ts',
  'common/overlayAppearance.ts',
  'common/overlayGeometry.ts',
  'common/product.ts',
  'common/recordingActionCopy.ts',
  'common/voiceFeatures.ts',
  'common/types/prompts.ts',
  'common/types/shortcuts.ts',
  'common/types/visualizer.ts',
  'common/types/windowManager.ts',
  'renderer/components/functional/visualizer/compactVisualizerCore.ts',
  'renderer/components/functional/visualizer/loaderCore.ts',
  'renderer/components/functional/visualizer/transitionCore.ts',
  'renderer/components/functional/visualizer/visualizerCore.ts',
  'renderer/components/functional/visualizer/visualizerHandoff.ts',
  'renderer/components/ui/icons.tsx',
];

const [repoArg] = process.argv.slice(2);
if (!repoArg) {
  console.error('Usage: node tools/saywave-sync.ts <path to the saywave repo>');
  process.exit(1);
}
const repo = resolve(repoArg);
const commit = execFileSync('git', ['-C', repo, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();

// 1–2 and 5. Copy, rewrite @common imports, pin transitionCore's random source, move the Pixel guest anchor.
for (const file of FILES) {
  const to = join(vendor, file);
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(join(repo, 'src', file), to);
  let text = readFileSync(to, 'utf8');
  text = text.replace(/(['"])@common\/([^'"]+)\1/g, (_, quote: string, path: string) => {
    let rel = relative(dirname(to), join(vendor, 'common', path));
    if (!rel.startsWith('.')) rel = `./${rel}`;
    return `${quote}${rel}${quote}`;
  });
  // Explicit extensions, as the portfolio writes them, so Node can load the files too.
  text = text.replace(/(from\s+)(['"])(\.{1,2}\/[^'"]+?)\2/g, (whole, from: string, quote: string, path: string) => {
    if (/\.tsx?$/.test(path)) return whole;
    const resolved = join(dirname(to), path);
    const extension = existsSync(`${resolved}.ts`) || FILES.includes(relative(vendor, `${resolved}.ts`)) ? '.ts' : '.tsx';
    return `${from}${quote}${path}${extension}${quote}`;
  });
  if (file.endsWith('transitionCore.ts')) {
    const count = text.split('random: Math.random,').length - 1;
    if (count !== 3) throw new Error(`transitionCore: expected 3 Math.random sources, found ${count}`);
    text = text.replaceAll('random: Math.random,', 'random: () => 0.5,');
  }
  if (file.endsWith('visualizerCore.ts')) {
    const anchor = 'i0: lastIndex - (lastIndex % 2),';
    if (text.split(anchor).length !== 2) throw new Error('visualizerCore: expected one Pixel guest anchor');
    text = text.replace(anchor, 'i0: lastIndex - (lastIndex % 2) + 14, // demo: emerge from the write head');
  }
  writeFileSync(to, text);
}

// 3. Non-null assertions where noUncheckedIndexedAccess flags an index read.
const base = ts.parseJsonConfigFileContent(ts.readConfigFile(join(root, 'tsconfig.base.json'), ts.sys.readFile).config, ts.sys, root);
const vendorFiles = FILES.filter(file => file.endsWith('.ts')).map(file => join(vendor, file));
const FLAGGED = new Set([2532, 18048, 2345, 2322, 2339, 2538]);
let added = 0;
for (let pass = 0; pass < 12; pass++) {
  const program = ts.createProgram(vendorFiles, { ...base.options, noEmit: true, types: [] });
  const checker = program.getTypeChecker();
  const inserts = new Map<string, Set<number>>();
  const insert = (file: string, at: number) => {
    const set = inserts.get(file) ?? new Set<number>();
    set.add(at);
    inserts.set(file, set);
  };
  for (const file of vendorFiles) {
    const source = program.getSourceFile(file);
    if (!source) continue;
    for (const diagnostic of program.getSemanticDiagnostics(source)) {
      if (!FLAGGED.has(diagnostic.code) || diagnostic.start === undefined) continue;
      let node = covering(source, diagnostic.start, diagnostic.start + (diagnostic.length ?? 0));
      if (diagnostic.code === 2339 && ts.isPropertyAccessExpression(node.parent) && node.parent.name === node) node = node.parent.expression;
      const reads = indexReads(node, checker);
      if (reads.length > 0) {
        for (const read of reads) insert(file, read.end);
        continue;
      }
      const declared = bindingInitializer(node) ?? (ts.isIdentifier(node) ? initializerOf(node, checker) : undefined);
      const fromDeclaration = declared ? indexReads(declared, checker) : [];
      if (fromDeclaration.length > 0) for (const read of fromDeclaration) insert(declared?.getSourceFile().fileName ?? file, read.end);
      else if (!ts.isShorthandPropertyAssignment(node.parent)) insert(file, node.end);
    }
  }
  if (inserts.size === 0) break;
  for (const [file, positions] of inserts) {
    let text = readFileSync(file, 'utf8');
    for (const at of [...positions].sort((a, b) => b - a)) {
      if (text[at] === '!') continue;
      text = `${text.slice(0, at)}!${text.slice(at)}`;
      added++;
    }
    writeFileSync(file, text);
  }
}

/** The smallest node spanning [start, end). */
function covering(source: ts.SourceFile, start: number, end: number): ts.Node {
  let found: ts.Node = source;
  const visit = (node: ts.Node) => {
    if (node.getStart(source) <= start && node.getEnd() >= end) {
      found = node;
      node.forEachChild(visit);
    }
  };
  source.forEachChild(visit);
  return found;
}

/** Index reads inside a node whose type admits undefined, outermost first, skipping assignment targets. */
function indexReads(node: ts.Node, checker: ts.TypeChecker): ts.ElementAccessExpression[] {
  const found: ts.ElementAccessExpression[] = [];
  const visit = (n: ts.Node) => {
    if (ts.isElementAccessExpression(n) && !n.questionDotToken && !isWriteTarget(n) && !ts.isNonNullExpression(n.parent)) {
      const type = checker.getTypeAtLocation(n);
      if (type.isUnion() && type.types.some(t => t.flags & ts.TypeFlags.Undefined)) found.push(n);
    }
    n.forEachChild(visit);
  };
  visit(node);
  return found;
}

function isWriteTarget(node: ts.Expression): boolean {
  const parent = node.parent;
  if (ts.isBinaryExpression(parent) && parent.left === node) return parent.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && parent.operatorToken.kind <= ts.SyntaxKind.LastAssignment;
  return (ts.isPrefixUnaryExpression(parent) || ts.isPostfixUnaryExpression(parent)) && (parent.operator === ts.SyntaxKind.PlusPlusToken || parent.operator === ts.SyntaxKind.MinusMinusToken);
}

/** For a name inside a destructuring declaration such as `const { x, y } = list[i]`, the initializer. */
function bindingInitializer(node: ts.Node): ts.Expression | undefined {
  for (let n: ts.Node = node; !ts.isStatement(n) && n.parent; n = n.parent) {
    if (ts.isVariableDeclaration(n.parent) && n.parent.name === n) return n.parent.initializer;
  }
  return undefined;
}

function initializerOf(identifier: ts.Identifier, checker: ts.TypeChecker): ts.Expression | undefined {
  const declaration = checker.getSymbolAtLocation(identifier)?.valueDeclaration;
  return declaration && ts.isVariableDeclaration(declaration) ? declaration.initializer : undefined;
}

// 4. Tailwind: the product's own version and theme, scoped under .sw, no preflight
// (src/base.css carries the few preflight rules the ported markup relies on).
const work = mkdtempSync(join(tmpdir(), 'saywave-tailwind-'));
const config = join(work, 'tailwind.config.cjs');
writeFileSync(config, `const product = require(${JSON.stringify(join(repo, 'tailwind.config.js'))});
module.exports = {
  ...product,
  content: [${JSON.stringify(join(pkg, 'src/**/*.tsx'))}],
  important: '.sw',
  corePlugins: { preflight: false, container: false },
};
`);
const input = join(work, 'input.css');
writeFileSync(input, '@tailwind base;\n@tailwind components;\n@tailwind utilities;\n');
const output = join(work, 'output.css');
execFileSync(join(repo, 'node_modules/.bin/tailwindcss'), ['-c', config, '-i', input, '-o', output], { cwd: repo, stdio: ['ignore', 'ignore', 'inherit'] });
let css = readFileSync(output, 'utf8');
// Tailwind's base layer sets its --tw-* defaults on every element of the page.
// Keep them inside the product's wrapper, and drop the ::backdrop copy.
css = css.replace(/\*, ::before, ::after \{/, '.sw, .sw *, .sw ::before, .sw ::after {').replace(/::backdrop \{[^}]*\}\s*/, '');
const unscoped = css.split('\n').filter(line => line.trimEnd().endsWith('{') && !/^\s*(@|\.sw[\s,.])/.test(line));
if (unscoped.length > 0) throw new Error(`Tailwind output has unscoped rules: ${unscoped.join(' | ')}`);
writeFileSync(join(pkg, 'src/tailwind.generated.css'), `/* Generated by tools/saywave-sync.ts from Saywave ${commit}'s Tailwind 3.4 config. Do not edit. */\n${css}`);

console.log(`Saywave ${commit}: ${FILES.length} files copied, ${added} non-null assertions, tailwind.generated.css written.`);
