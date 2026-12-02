import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { deflateSync } from 'node:zlib';
import { destinationProblem, findProblems, leftOut, MARKER, MARKER_TEXT, mediaMetadata, notListed, parseArgs, readBlocklist, readLeaveOut, repoIdentity, unlinkMissing, applyMarkers } from './publish.ts';

function copy(files: Record<string, string | Buffer>) {
  const dir = mkdtempSync(join(tmpdir(), 'publish-test-'));
  for (const [path, body] of Object.entries(files)) {
    mkdirSync(join(dir, path, '..'), { recursive: true });
    writeFileSync(join(dir, path), body);
  }
  return dir;
}

test('private notes are always left out; other rules come from the leave-out list', () => {
  assert.ok(leftOut('docs/private/a.md'));
  assert.equal(leftOut('apps/site/app/root.tsx'), undefined);
  const rules = readLeaveOut(JSON.stringify([{ pattern: '^notes/', why: 'notes' }, { pattern: '\\.MOV$', flags: 'i', why: 'recordings' }]));
  assert.equal(leftOut('notes/today.md', rules)?.why, 'notes');
  assert.equal(leftOut('media/take.mov', rules)?.why, 'recordings');
  assert.equal(leftOut('apps/site/app/root.tsx', rules), undefined);
  assert.throws(() => readLeaveOut('{"pattern": "x"}'), /not an array/);
  assert.throws(() => readLeaveOut('[{"pattern": "x"}]'), /"why"/);
});

test('the blocklist skips comments and blank lines and ignores case', () => {
  assert.deepEqual(readBlocklist('# a comment\n\nSecret Thing\n  other # why\n'), ['secret thing', 'other']);
});

test('a clean copy has no problems', () => {
  const dir = copy({ 'README.md': '# Portfolio', 'apps/site/app/root.tsx': 'export {};' });
  assert.deepEqual(findProblems(dir, ['secret thing']), []);
  rmSync(dir, { recursive: true });
});

test('a blocked word in a file or a file name is a problem, in any case', () => {
  const dir = copy({ 'docs/notes.md': 'line one\nAbout the Secret Thing\n', 'secret-thing/a.ts': 'export {};' });
  const problems = findProblems(dir, readBlocklist('secret thing\nsecret-thing'));
  assert.ok(problems.some(p => p.startsWith('docs/notes.md has a blocked word (line 2)')), problems.join('\n'));
  assert.ok(problems.some(p => p.startsWith('secret-thing/a.ts: its name')), problems.join('\n'));
  rmSync(dir, { recursive: true });
});

test('something that looks like a key is a problem', () => {
  const dir = copy({ 'tools/x.ts': `const key = 'ghp_${'a'.repeat(36)}';` });
  assert.match(findProblems(dir, []).join('\n'), /looks like a key or token/);
  rmSync(dir, { recursive: true });
});

test('a JPEG with Exif data is a problem; one without is fine', () => {
  // A JPEG's start, one metadata segment, then the start of its scan.
  const jpeg = (marker: number, body: string) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, marker, 0, body.length + 2]), Buffer.from(body, 'latin1'), Buffer.from([0xff, 0xda, 0, 2])]);
  const dir = copy({ 'content/media/a.jpg': jpeg(0xe1, 'Exif\0\0MM'), 'content/media/b.jpg': jpeg(0xe0, 'JFIF\0') });
  const problems = findProblems(dir, []);
  assert.equal(problems.length, 1, problems.join('\n'));
  assert.match(problems[0] ?? '', /^content\/media\/a\.jpg has Exif data/);
  rmSync(dir, { recursive: true });
});

test('a file that should have been left out is a problem', () => {
  const dir = copy({ 'docs/private/kit.md': 'notes' });
  assert.match(findProblems(dir, []).join('\n'), /private notes; it should have been left out/);
  rmSync(dir, { recursive: true });
});

test("OpenAI's project and service-account keys are caught", () => {
  const dir = copy({ 'a.ts': `const k = 'sk-proj-${'A1b2'.repeat(24)}';`, 'b.ts': `const k = 'sk-svcacct-${'x9'.repeat(20)}';` });
  assert.equal(findProblems(dir, []).filter(p => p.includes('key or token')).length, 2);
  rmSync(dir, { recursive: true });
});

test('a blocked word or key inside a binary file, or in UTF-16 text, is caught', () => {
  const binary = Buffer.concat([Buffer.from([0, 1, 2, 0]), Buffer.from('notes on the Secret Thing'), Buffer.alloc(8)]);
  const utf16 = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from('About the secret thing', 'utf16le')]);
  const key = Buffer.concat([Buffer.alloc(4), Buffer.from(`ghp_${'a'.repeat(36)}`), Buffer.alloc(4)]);
  const dir = copy({ 'media/a.bin': binary, 'docs/b.txt': utf16, 'media/c.bin': key });
  const problems = findProblems(dir, ['secret thing']).join('\n');
  assert.match(problems, /media\/a\.bin has a blocked word \(in binary data\)/);
  assert.match(problems, /docs\/b\.txt has a blocked word/);
  assert.match(problems, /media\/c\.bin has something that looks like a key/);
  rmSync(dir, { recursive: true });
});

test('Exif is found wherever it sits in a JPEG, past the first 64 KB too', () => {
  const segment = (marker: number, body: Buffer) => Buffer.concat([Buffer.from([0xff, marker]), Buffer.from([(body.length + 2) >> 8, (body.length + 2) & 0xff]), body]);
  const padding = Array.from({ length: 3 }, () => segment(0xe2, Buffer.alloc(30000, 1)));
  const late = Buffer.concat([Buffer.from([0xff, 0xd8]), ...padding, segment(0xe1, Buffer.from('Exif\0\0data')), Buffer.from([0xff, 0xda, 0, 2])]);
  const clean = Buffer.concat([Buffer.from([0xff, 0xd8]), ...padding, Buffer.from([0xff, 0xda, 0, 2]), Buffer.from('Exif in the scan data is just pixels')]);
  assert.ok(late.indexOf('Exif') > 65536);
  assert.equal(mediaMetadata('a.jpg', late), 'Exif data');
  assert.equal(mediaMetadata('b.jpg', clean), null);
});

test('Exif in a PNG or WebP, and a location atom in a video, are found', () => {
  const chunk = (type: string, body: Buffer) => { const length = Buffer.alloc(4); length.writeUInt32BE(body.length); return Buffer.concat([length, Buffer.from(type), body, Buffer.alloc(4)]); };
  const png = Buffer.concat([Buffer.from([0x89]), Buffer.from('PNG\r\n\x1a\n'), chunk('IHDR', Buffer.alloc(13)), chunk('eXIf', Buffer.from('MM')), chunk('IEND', Buffer.alloc(0))]);
  const webpChunk = (type: string, body: Buffer) => { const length = Buffer.alloc(4); length.writeUInt32LE(body.length); return Buffer.concat([Buffer.from(type), length, body]); };
  const webp = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP'), webpChunk('VP8 ', Buffer.alloc(10)), webpChunk('EXIF', Buffer.from('MM'))]);
  const video = Buffer.concat([Buffer.from('....ftypisom'), Buffer.from([0xa9, 0x78, 0x79, 0x7a]), Buffer.from('+34.05-118.24/')]);
  assert.equal(mediaMetadata('a.png', png), 'Exif data');
  assert.equal(mediaMetadata('a.webp', webp), 'Exif data');
  assert.equal(mediaMetadata('a.mp4', video), 'a location atom');
});

test('a remote is the same repo however it is spelled', () => {
  const same = ['https://github.com/pjpentz/my-design-portfolio.git', 'https://github.com/pjpentz/my-design-portfolio', 'git@github.com:pjpentz/my-design-portfolio.git', 'ssh://git@github.com/pjpentz/my-design-portfolio', 'https://pjpentz@github.com/PJPentz/my-design-portfolio/'];
  for (const url of same) assert.equal(repoIdentity(url), 'github.com/pjpentz/my-design-portfolio', url);
  assert.notEqual(repoIdentity('git@github.com:pjpentz/portfolio.git'), repoIdentity(same[0] ?? ''));
});

test('a destination that is this repo by another path, or shares its remote or history, is refused', () => {
  const sh = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, stdio: 'ignore' });
  const base = mkdtempSync(join(tmpdir(), 'publish-dest-'));
  const source = join(base, 'source');
  mkdirSync(source);
  sh(source, 'init', '-q', '-b', 'main');
  sh(source, '-c', 'user.email=t@example.com', '-c', 'user.name=t', 'commit', '-q', '--allow-empty', '-m', 'one');
  sh(source, 'remote', 'add', 'origin', 'https://github.com/someone/private.git');
  // A fresh repo nested inside the source, reached through a symlink outside it.
  const nested = join(source, 'nested');
  mkdirSync(nested);
  sh(nested, 'init', '-q', '-b', 'main');
  symlinkSync(nested, join(base, 'alias'));
  assert.match(destinationProblem(join(base, 'alias'), source) ?? '', /inside this repo/);
  // A fresh repo whose remote is the source's, spelled the ssh way.
  const sameRemote = join(base, 'same-remote');
  mkdirSync(sameRemote);
  sh(sameRemote, 'init', '-q', '-b', 'main');
  sh(sameRemote, 'remote', 'add', 'origin', 'git@github.com:someone/private');
  assert.match(destinationProblem(sameRemote, source) ?? '', /this repo's own remote/);
  // A clone.
  sh(base, 'clone', '-q', source, 'clone');
  sh(join(base, 'clone'), 'remote', 'remove', 'origin');
  assert.match(destinationProblem(join(base, 'clone'), source) ?? '', /shares history/);
  // A fresh repo of its own is fine.
  const fresh = join(base, 'fresh');
  mkdirSync(fresh);
  sh(fresh, 'init', '-q', '-b', 'main');
  assert.equal(destinationProblem(fresh, source), null);
  rmSync(base, { recursive: true });
});

test('every GitHub token prefix is caught', () => {
  for (const prefix of ['ghp', 'gho', 'ghr', 'ghs', 'ghu']) {
    const dir = copy({ 'a.ts': `const t = '${prefix}_${'Ab1'.repeat(26)}';` });
    assert.match(findProblems(dir, []).join('\n'), /key or token/, prefix);
    rmSync(dir, { recursive: true });
  }
});

test('UTF-16 text starting at an odd byte inside a binary file is caught', () => {
  for (const encoding of ['le', 'be'] as const) {
    const text = Buffer.from('the secret thing', 'utf16le');
    const body = encoding === 'le' ? text : Buffer.from(text).swap16();
    const dir = copy({ 'media/a.bin': Buffer.concat([Buffer.from([7]), body, Buffer.from([0])]) });
    assert.match(findProblems(dir, ['secret thing']).join('\n'), /blocked word \(in binary data\)/, encoding);
    rmSync(dir, { recursive: true });
  }
});

test("QuickTime's location key and XMP location in an AVIF are found", () => {
  const mov = Buffer.concat([Buffer.from('....ftypqt  ....keys'), Buffer.from('mdtacom.apple.quicktime.location.ISO6709'), Buffer.from('+34.05-118.24/')]);
  const avif = Buffer.concat([Buffer.from('....ftypavif'), Buffer.from('<x:xmpmeta><exif:GPSLatitude>34,3.0N</exif:GPSLatitude></x:xmpmeta>')]);
  assert.equal(mediaMetadata('a.mov', mov), 'a location atom');
  assert.equal(mediaMetadata('a.avif', avif), 'location in its XMP');
  assert.equal(mediaMetadata('b.avif', Buffer.from('....ftypavif....mdat')), null);
});

test('location in compressed PNG text (zTXt and iTXt) is found; plain compressed text is fine', () => {
  const chunk = (type: string, body: Buffer) => { const length = Buffer.alloc(4); length.writeUInt32BE(body.length); return Buffer.concat([length, Buffer.from(type), body, Buffer.alloc(4)]); };
  const png = (...chunks: Buffer[]) => Buffer.concat([Buffer.from([0x89]), Buffer.from('PNG\r\n\x1a\n'), chunk('IHDR', Buffer.alloc(13)), ...chunks, chunk('IEND', Buffer.alloc(0))]);
  const xmp = deflateSync(Buffer.from('<exif:GPSLatitude>34</exif:GPSLatitude>'));
  const ztxt = chunk('zTXt', Buffer.concat([Buffer.from('Raw profile\0\0'), xmp]));
  const itxt = chunk('iTXt', Buffer.concat([Buffer.from('XML:com.adobe.xmp\0'), Buffer.from([1, 0]), Buffer.from('\0\0'), xmp]));
  const plain = chunk('zTXt', Buffer.concat([Buffer.from('Comment\0\0'), deflateSync(Buffer.from('Made in Figma'))]));
  assert.equal(mediaMetadata('a.png', png(ztxt)), 'location in its text');
  assert.equal(mediaMetadata('b.png', png(itxt)), 'location in its text');
  assert.equal(mediaMetadata('c.png', png(plain)), null);
});

test('a remote with its default port spelled out is the same repo', () => {
  assert.equal(repoIdentity('ssh://git@github.com:22/owner/repo.git'), 'github.com/owner/repo');
  assert.equal(repoIdentity('https://github.com:443/owner/repo'), 'github.com/owner/repo');
});

test('a destination that holds this repo is refused before anything is cleared', () => {
  const sh = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, stdio: 'ignore' });
  const parent = mkdtempSync(join(tmpdir(), 'publish-parent-'));
  sh(parent, 'init', '-q', '-b', 'main');
  const source = join(parent, 'source');
  mkdirSync(source);
  sh(source, 'init', '-q', '-b', 'main');
  assert.match(destinationProblem(parent, source) ?? '', /holds this repo/);
  rmSync(parent, { recursive: true });
});

test('a symbolic link in the copy is a problem', () => {
  const dir = copy({ 'README.md': '# Portfolio' });
  symlinkSync('/etc/hosts', join(dir, 'hosts'));
  assert.match(findProblems(dir, []).join('\n'), /hosts is a symbolic link/);
  rmSync(dir, { recursive: true });
});

test('blocked words and keys in compressed PNG text or a PDF stream are caught; plain ones are fine', () => {
  const chunk = (type: string, body: Buffer) => { const length = Buffer.alloc(4); length.writeUInt32BE(body.length); return Buffer.concat([length, Buffer.from(type), body, Buffer.alloc(4)]); };
  const png = (...chunks: Buffer[]) => Buffer.concat([Buffer.from([0x89]), Buffer.from('PNG\r\n\x1a\n'), chunk('IHDR', Buffer.alloc(13)), ...chunks, chunk('IEND', Buffer.alloc(0))]);
  const token = `ghp_${'Ab1'.repeat(13)}`;
  const pdf = (text: string) => Buffer.concat([Buffer.from('%PDF-1.7\n1 0 obj\n<< /Filter /FlateDecode >>\nstream\n'), deflateSync(Buffer.from(text)), Buffer.from('\nendstream\nendobj\n')]);
  const dir = copy({
    'content/a.png': png(chunk('zTXt', Buffer.concat([Buffer.from('Comment\0\0'), deflateSync(Buffer.from('about the secret thing'))]))),
    'content/b.png': png(chunk('iTXt', Buffer.concat([Buffer.from('Comment\0'), Buffer.from([1, 0]), Buffer.from('\0\0'), deflateSync(Buffer.from(token))]))),
    'content/c.png': png(chunk('zTXt', Buffer.concat([Buffer.from('Comment\0\0'), deflateSync(Buffer.from('Made in Figma'))]))),
    'content/d.pdf': pdf('BT (A note on the secret thing) Tj ET'),
    'content/e.pdf': pdf('BT (Senior Product Designer) Tj ET'),
  });
  const problems = findProblems(dir, ['secret thing']).join('\n');
  assert.match(problems, /a\.png has a blocked word \(in compressed data\)/);
  assert.match(problems, /b\.png has something that looks like a key/);
  assert.match(problems, /d\.pdf has a blocked word/);
  assert.doesNotMatch(problems, /c\.png|e\.pdf/);
  rmSync(dir, { recursive: true });
});

test('only listed top-level places and docs go out; anything new is a problem', () => {
  assert.equal(notListed('apps/site/app/root.tsx'), null);
  assert.equal(notListed('docs/review-rubric.md'), null);
  assert.match(notListed('docs/meeting-notes.md') ?? '', /new doc/);
  assert.match(notListed('notes/today.md') ?? '', /new top-level place/);
  assert.match(notListed('.env') ?? '', /new top-level place/);
});

test('key files, ElevenLabs-style keys and JWTs are caught; an example env file is fine', () => {
  const jwt = ['eyJ' + 'hbGciOiJIUzI1NiJ9', 'eyJ' + 'zdWIiOiIxMjM0NTY3ODkwIn0', 'SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'].join('.');
  const dir = copy({ 'apps/site/.env': 'X=1', 'apps/site/.env.example': 'X=', 'tools/id_ed25519': 'k', 'tools/a.ts': `const k = 'sk_${'0a'.repeat(24)}';`, 'tools/b.ts': `const t = '${jwt}';` });
  const problems = findProblems(dir, []).join('\n');
  assert.match(problems, /apps\/site\/\.env is the kind of file that holds keys/);
  assert.doesNotMatch(problems, /\.env\.example/);
  assert.match(problems, /tools\/id_ed25519 is the kind of file/);
  assert.match(problems, /tools\/a\.ts has something that looks like a key/);
  assert.match(problems, /tools\/b\.ts has something that looks like a key/);
  rmSync(dir, { recursive: true });
});

test('options other than --out, --ref and --check are refused', () => {
  assert.deepEqual(parseArgs(['--out', '/tmp/p']), { out: '/tmp/p', ref: 'main', check: false });
  assert.deepEqual(parseArgs(['--out', '/tmp/p', '--check', '--ref', 'dev']), { out: '/tmp/p', ref: 'dev', check: true });
  assert.match(parseArgs(['--out', '/tmp/p', '--chek']) as string, /Unknown option --chek/);
  assert.match(parseArgs(['--out', '--check']) as string, /--out needs a value/);
  assert.match(parseArgs(['--check']) as string, /Name the public repo/);
});

test('the tool writes only into an empty new repo or a clean one it made', () => {
  const sh = (cwd: string, ...args: string[]) => execFileSync('git', ['-c', 'user.email=t@example.com', '-c', 'user.name=t', ...args], { cwd, stdio: 'ignore' });
  const base = mkdtempSync(join(tmpdir(), 'publish-mine-'));
  const source = join(base, 'source');
  mkdirSync(source);
  sh(source, 'init', '-q', '-b', 'main');
  const repo = (name: string, files: Record<string, string>, commit: boolean) => {
    const dir = join(base, name);
    mkdirSync(dir);
    sh(dir, 'init', '-q', '-b', 'main');
    for (const [path, text] of Object.entries(files)) writeFileSync(join(dir, path), text);
    if (commit) { sh(dir, 'add', '--all'); sh(dir, 'commit', '-q', '-m', 'one'); }
    return dir;
  };
  // Someone else's repo, such as the voice repo: commits, but no marker.
  assert.match(destinationProblem(repo('other', { 'samples.md': 'mine' }, true), source) ?? '', /didn't make it/);
  // A new repo with files in it.
  assert.match(destinationProblem(repo('busy', { 'notes.md': 'x' }, false), source) ?? '', /not an empty one/);
  // One this tool made, with an edit of its own.
  const edited = repo('edited', { [MARKER]: MARKER_TEXT, 'README.md': '# Portfolio' }, true);
  writeFileSync(join(edited, 'README.md'), '# Changed');
  assert.match(destinationProblem(edited, source) ?? '', /changes of its own/);
  // One this tool made, clean.
  assert.equal(destinationProblem(repo('made', { [MARKER]: MARKER_TEXT }, true), source), null);
  rmSync(base, { recursive: true });
});

test('a PDF with "upstream" before a real stream still has that stream read', () => {
  const pdf = Buffer.concat([Buffer.from('%PDF-1.7\n% upstream note\n1 0 obj\n<< /Filter /FlateDecode >>\nstream\n'), deflateSync(Buffer.from('the secret thing')), Buffer.from('\nendstream\nendobj\n')]);
  const dir = copy({ 'content/a.pdf': pdf });
  assert.match(findProblems(dir, ['secret thing']).join('\n'), /blocked word \(in compressed data\)/);
  rmSync(dir, { recursive: true });
});

test('a JPEG marker padded with fill bytes is read past; Exif in a video inside moov is found', () => {
  const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xff, 0xff, 0xe1, 0, 10]), Buffer.from('Exif\0\0MM'), Buffer.from([0xff, 0xda, 0, 2])]);
  const mp4 = Buffer.concat([Buffer.from('\0\0\0\x10ftypisom\0\0\0\0\0\0\0\x18moov\0\0\0\x10meta'), Buffer.from('Exif\0\0MM\0*')]);
  assert.equal(mediaMetadata('a.jpg', jpeg), 'Exif data');
  assert.equal(mediaMetadata('a.mp4', mp4), 'Exif data');
});

test('an accented blocked word in compressed PNG text is caught', () => {
  const chunk = (type: string, body: Buffer) => { const length = Buffer.alloc(4); length.writeUInt32BE(body.length); return Buffer.concat([length, Buffer.from(type), body, Buffer.alloc(4)]); };
  const itxt = chunk('iTXt', Buffer.concat([Buffer.from('Comment\0'), Buffer.from([1, 0]), Buffer.from('\0\0'), deflateSync(Buffer.from('notes from the café', 'utf8'))]));
  const png = Buffer.concat([Buffer.from([0x89]), Buffer.from('PNG\r\n\x1a\n'), chunk('IHDR', Buffer.alloc(13)), itxt, chunk('IEND', Buffer.alloc(0))]);
  const dir = copy({ 'content/a.png': png });
  assert.match(findProblems(dir, ['café']).join('\n'), /blocked word \(in compressed data\)/);
  rmSync(dir, { recursive: true });
});

test('links to files the copy lacks become plain text; the rest stay', () => {
  const dir = copy({
    'docs/README.md': '| [Roadmap](roadmap.md) | Private. |\n| [Architecture](architecture.md) | How |\n| [Context](context/) | Private. |\n[web](https://example.com) and [top](#docs) and ![shot](missing.png) and [notes](context/site/experience.md#playback)\n',
    'docs/architecture.md': '# Architecture',
  });
  assert.equal(unlinkMissing(dir), 3);
  assert.equal(readFileSync(join(dir, 'docs/README.md'), 'utf8'), '| Roadmap | Private. |\n| [Architecture](architecture.md) | How |\n| Context | Private. |\n[web](https://example.com) and [top](#docs) and ![shot](missing.png) and notes\n');
  rmSync(dir, { recursive: true });
});

test('code, link titles, bracketed text and parentheses in a destination are handled', () => {
  const md = [
    'Use `[example](missing.md)` in a span.',
    '```md',
    '[inside a fence](missing.md)',
    '```',
    '[Roadmap](missing.md "The plan") and [Roadmap [private]](missing.md)',
    '[Plan](plan(draft).md) stays, its destination has parentheses.',
  ].join('\n');
  const dir = copy({ 'docs/a.md': md });
  assert.equal(unlinkMissing(dir), 2);
  assert.equal(readFileSync(join(dir, 'docs/a.md'), 'utf8'), [
    'Use `[example](missing.md)` in a span.',
    '```md',
    '[inside a fence](missing.md)',
    '```',
    'Roadmap and Roadmap [private]',
    '[Plan](plan(draft).md) stays, its destination has parentheses.',
  ].join('\n'));
  rmSync(dir, { recursive: true });
});

test('private passages and rows come out of the public copy; public-only text shows', () => {
  const md = ['# Title', '', '<!-- public: Notes aren\'t included. -->', '', '| A | one |', '| B | two <!-- private --> |', '', '<!-- private -->', '## Workshop only', '', 'Secret steps.', '<!-- /private -->', '', '', 'The end.'].join('\n');
  const result = applyMarkers(md);
  assert.ok('text' in result);
  assert.equal(result.text, ['# Title', '', "Notes aren't included.", '', '| A | one |', '', 'The end.'].join('\n'));
  assert.match((applyMarkers('<!-- private -->\nnever closed') as { problem: string }).problem, /line 1 never closes/);
});
