// Asks Codex to review work against docs/review-rubric.md, then prints whether it passes.
// Codex runs through its own CLI with Patrick's ChatGPT login and the `review` profile
// (~/.codex/review.config.toml), in a read-only sandbox. Run with Node 22+.
//
//   node tools/review.ts [options]
//
//   --kind code|qa   code (default) reviews a branch's changes; qa reviews screenshots
//   --base <ref>     what a code review compares against; main by default
//   --dir <path>     the checkout to review, such as an agent's worktree; the current directory by default
//   --brief <file>   the workstream brief or Patrick's direction, so "Correct" has something to check
//   --images <dir>   screenshots for a qa review, named <page>-<width>-<theme>[-<mood>].png
//   --effort <level> overrides the profile's high effort; xhigh for checkpoint and final reviews
//   --model <name>   overrides the model in ~/.codex/config.toml, when that one isn't on the ChatGPT plan
//
// Exit codes: 0 passed, 1 needs another round, 2 the review didn't run.
// Codex's JSON and its log land in .review/, which git ignores.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

type Criterion = { name: string; blocking: boolean };
type Severity = 'blocking' | 'should fix' | 'nit';
type Score = { criterion: string; score: number; reason: string };
type Issue = { criterion: string; severity: Severity; file: string | null; line: number | null; problem: string; fix: string };
type Review = { summary: string; scores: Score[]; issues: Issue[] };

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const severities: Severity[] = ['blocking', 'should fix', 'nit'];

function option(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? undefined : process.argv[index + 1];
}

function fail(message: string): never {
  console.error(message);
  process.exit(2);
}

// The rubric's Criteria table is the only list of criteria. The schema and the pass rule follow it.
function readCriteria(markdown: string): Criterion[] {
  const section = markdown.split(/^## /m).find(part => part.startsWith('Criteria'));
  if (!section) fail('docs/review-rubric.md has no "## Criteria" section.');
  return section
    .split('\n')
    .filter(line => line.startsWith('| ') && !line.startsWith('| Criterion '))
    .map(line => line.split('|').map(cell => cell.trim()))
    .map(cells => ({ name: cells[1] ?? '', blocking: cells[2] === 'Yes' }))
    .filter(criterion => criterion.name !== '');
}

function schemaFor(names: string[]) {
  const criterion = { type: 'string', enum: names };
  return {
    type: 'object',
    additionalProperties: false,
    required: ['summary', 'scores', 'issues'],
    properties: {
      summary: { type: 'string' },
      scores: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['criterion', 'score', 'reason'],
          properties: { criterion, score: { type: 'integer', enum: [1, 2, 3, 4, 5] }, reason: { type: 'string' } },
        },
      },
      issues: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['criterion', 'severity', 'file', 'line', 'problem', 'fix'],
          properties: {
            criterion,
            severity: { type: 'string', enum: severities },
            file: { type: ['string', 'null'] },
            line: { type: ['integer', 'null'] },
            problem: { type: 'string' },
            fix: { type: 'string' },
          },
        },
      },
    },
  };
}

const kind = option('kind') ?? 'code';
if (kind !== 'code' && kind !== 'qa') fail('--kind is code or qa.');
const base = option('base') ?? 'main';
const dir = resolve(option('dir') ?? process.cwd());
const briefPath = option('brief');
const imagesDir = option('images');
const effort = option('effort');
const model = option('model');

const images = imagesDir
  ? readdirSync(resolve(imagesDir))
      .filter(file => /\.(png|jpe?g|webp)$/i.test(file))
      .sort()
      .map(file => join(resolve(imagesDir), file))
  : [];
if (kind === 'qa' && images.length === 0) fail('A qa review needs --images <dir> with at least one screenshot.');

const rubric = readFileSync(join(root, 'docs/review-rubric.md'), 'utf8');
const criteria = readCriteria(rubric);
const brief = briefPath
  ? readFileSync(resolve(briefPath), 'utf8')
  : 'No brief was given. Judge "Correct" against AGENTS.md, docs/roadmap.md and the commit messages.';

const task =
  kind === 'code'
    ? [
        `Review the changes on this branch against ${base}.`,
        `Run \`git diff ${base}...HEAD\`, \`git diff\` and \`git status\` to find them, including uncommitted and untracked files. Read each changed file in full, and the code around it.`,
        'For Reuse, search the repo for existing components, engine features and behaviors the change could have used, and for code it copies.',
      ]
    : [
        'Review the attached screenshots of the site. Each file name gives the page, width, theme and, where it applies, the mood.',
        'Judge what a visitor sees against the brief. Read the code only to locate a problem.',
      ];
const prompt = [
  "You are reviewing work on Patrick Pentz's portfolio, which Claude Code agents build. Read AGENTS.md first; its rules apply.",
  ...task,
  'Do not change any file. Score every criterion in the rubric exactly once. List each issue once, with its file and line, or null for both when it is visual.',
  "Be strict but fair. A 5 means there is nothing to fix. Don't invent issues to look thorough.",
  `<rubric>\n${rubric}\n</rubric>`,
  `<brief>\n${brief}\n</brief>`,
].join('\n\n');

const branch = execFileSync('git', ['-C', dir, 'rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8' }).trim();
const outDir = join(root, '.review');
mkdirSync(outDir, { recursive: true });
const name = `${branch.replaceAll('/', '-')}-${kind}-${new Date().toISOString().replace(/[:.]/g, '-')}`;
const outPath = join(outDir, `${name}.json`);
const logPath = join(outDir, `${name}.log`);
const schemaPath = join(outDir, 'schema.json');
writeFileSync(schemaPath, JSON.stringify(schemaFor(criteria.map(criterion => criterion.name)), null, 2));

console.log(`Codex is reviewing ${branch} (${kind}${model ? `, ${model}` : ''}${effort ? `, ${effort} effort` : ''}). This can take several minutes.`);
// No prompt argument: Codex reads it from stdin, which keeps it apart from the --image values.
const run = spawnSync(
  'codex',
  [
    'exec', '-p', 'review', '-s', 'read-only', '-C', dir, '--ephemeral',
    ...(effort ? ['-c', `model_reasoning_effort="${effort}"`] : []),
    ...(model ? ['-m', model] : []),
    '--output-schema', schemaPath, '-o', outPath,
    ...images.flatMap(image => ['--image', image]),
  ],
  { input: prompt, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
);
writeFileSync(logPath, run.stderr ?? '');
if (run.status !== 0) {
  console.error((run.stderr ?? '').split('\n').slice(-20).join('\n'));
  fail(`Codex stopped with exit code ${run.status}. Full log: ${relative(process.cwd(), logPath)}`);
}

const review = JSON.parse(readFileSync(outPath, 'utf8')) as Review;
const scoreOf = (criterion: string) => review.scores.find(score => score.criterion === criterion);
const scored = criteria.flatMap(criterion => scoreOf(criterion.name)?.score ?? []);
const average = scored.reduce((sum, score) => sum + score, 0) / Math.max(scored.length, 1);
const unscored = criteria.filter(criterion => !scoreOf(criterion.name));
const blockingMisses = criteria.filter(criterion => criterion.blocking && scoreOf(criterion.name)?.score !== 5);
const passed = unscored.length === 0 && blockingMisses.length === 0 && average >= 4;

console.log(`\n${passed ? 'Passed' : 'Needs another round'}. Average ${average.toFixed(1)}.`);
console.log(review.summary);
console.log('\nScores');
for (const criterion of criteria) {
  const score = scoreOf(criterion.name);
  const label = `${criterion.name}${criterion.blocking ? ' (blocking)' : ''}`.padEnd(26);
  console.log(`  ${label} ${score ? `${score.score}  ${score.reason}` : '-  not scored'}`);
}
const issues = [...review.issues].sort((a, b) => severities.indexOf(a.severity) - severities.indexOf(b.severity));
console.log(`\nIssues (${issues.length})`);
for (const issue of issues) {
  const where = issue.file ? `${issue.file}${issue.line ? `:${issue.line}` : ''}` : 'visual';
  console.log(`  [${issue.severity}] ${issue.criterion}, ${where}\n    ${issue.problem}\n    Fix: ${issue.fix}`);
}
console.log(`\nJSON: ${relative(process.cwd(), outPath)}`);
process.exit(passed ? 0 : 1);
