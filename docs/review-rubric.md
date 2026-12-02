# Review rubric

Codex scores work against this rubric before it merges and before each of Patrick's checkpoints, so a second model checks what Claude builds. `tools/review.ts` sends this file to Codex as written and reads the criteria from the table below. To change the rubric, edit this file and nothing else.

## Scoring

Each criterion gets a score from 1 to 5.

| Score | Means |
|---|---|
| 5 | Nothing to fix |
| 4 | Small fixes, nothing a visitor or the next agent would trip on |
| 3 | Real problems to fix before merging |
| 2 | Wrong in places |
| 1 | Doesn't work |

Work passes when every blocking criterion scores 5 and the average of all criteria is 4 or higher. The script decides that, not Codex. After three rounds without passing, the producer stops and asks Patrick.

## Criteria

| Criterion | Blocking | What to check |
|---|---|---|
| Correct | Yes | It does what the brief and Patrick's last direction say. Nothing that worked before breaks. Empty, long, slow and first-visit cases behave. |
| Repo rules | Yes | It follows AGENTS.md: token variables and `.type-*` classes instead of literal values, motion tokens, the spacing scale, props-only product components, demo state derived from time, strict TypeScript with no `any`, and the portability rule for the engine, products and scenes. |
| Accessible | Yes | Keyboard use and visible focus work. Every animation has a reduced-motion version. Every hover effect has a touch version or deliberately none. Demo stages have one image label and their worlds are hidden from assistive tech. Text contrast holds in both themes. |
| Responsive | Yes | It works at 390, 768 and 1440 pixels wide, in light and dark, and in both moods where Mood applies. |
| Private and safe | Yes | Nothing that can't go in a public repo: no keys, tokens or secrets, no private files (writing samples, internal documents, photo originals with location data), no unconfirmed numbers in copy, no unsafe HTML. |
| Reuse | No | Everything exists once. Shared demo behavior (cursor, camera, typing, timing) lives in `packages/demo-engine`. Product UI lives in `products/<product>` and is shared by that product's scenes. Portfolio components and repeated interaction effects live in `packages/ui`. Data lives in `content/`. A scene holds only what is unique to it. A copied or near-duplicate component is a finding, and so is a one-off workaround for something the engine should do. |
| Readable | No | Names say what things are. Files are small and do one job. Comments explain why, only where it isn't obvious. It matches the code around it. No dead code or leftover debugging. Someone new to the repo, person or agent, can follow it. |
| Light and fast | No | No new dependency without a clear need. Heavy code and media load only when needed. Images and video are compressed and sized for 2x screens. One WebGL canvas at most. Animations use transform, opacity and filter only. No work every frame that could be skipped. Budget: largest contentful paint under 2.5 s and interactions under 200 ms on a mid-range phone. |
| Restraint | No | Nothing extra: no decorative icons, counts, labels or duplicate headings. It is one layer simpler than feels finished. |

## Two kinds of review

| Kind | When | Codex looks at |
|---|---|---|
| Code | Before a workstream merges into main | The branch's changes against main, including uncommitted files, read in context. It searches the repo for existing pieces the change could have reused. |
| QA | Before a checkpoint | Screenshots at each width, theme and mood, plus the brief. It judges what a visitor sees against the brief and Patrick's approved picks. |

Codex never edits files during a review.

## Output

Codex returns JSON: a summary, one score with a reason for each criterion, and a list of issues. Each issue names its criterion, a severity (blocking, should fix or nit), the file and line where it applies (empty for visual issues), the problem and the fix. The script prints the result and saves the JSON in `.review/`, which git ignores.
