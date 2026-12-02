---
name: review-loop
description: Run Codex reviews of portfolio work against docs/review-rubric.md and loop fixes until the work passes, and get a second opinion from Neon 4 through Antigravity. Use before merging any workstream into main, before each of Patrick's checkpoints (a QA review with screenshots), when Patrick asks for a Codex review, a second-model review, a score, or a review or check by Neon, Neon 4 or Antigravity, or when an agent says its work is ready for review.
---

# Review loop

Codex, running on Patrick's ChatGPT plan, scores the work so a second model checks what Claude builds. The rubric is [docs/review-rubric.md](../../../docs/review-rubric.md). `tools/review.ts` runs Codex and decides pass or fail: every blocking criterion at 5 and an average of 4 or more.

## Check the setup once per session

- `codex login status` prints "Logged in using ChatGPT". If it doesn't, ask Patrick to run `codex login` and pick ChatGPT. Never use an API key.
- `~/.codex/review.config.toml` exists. It sets high effort and turns off notifications for reviews.

## Code review, before a merge

1. The builder checks its own work first: `pnpm typecheck`, `pnpm build` and a look in the browser.
2. Merge `main` into the branch first, so the review sees the code as it will land and `git diff main...HEAD` shows only the branch's own work. Run typecheck and build again after resolving conflicts.
3. Put the brief in a file: the workstream's section of `docs/roadmap.md` plus Patrick's latest direction, restated in plain text. Without a brief, "Correct" has nothing to check against. Name the deliberate exceptions and why, for example a product replica keeping the product's own sizes, so Codex doesn't score them as defects. After each round, add a short note on what changed.
4. Run `node tools/review.ts --dir <worktree> --brief <brief.md>` in the background. It compares against `main` unless you pass `--base`. A review takes several minutes.
5. Read the exit code.
   - 0: passed. Put the scores in the review package for Patrick.
   - 1: needs another round. Hand the issues to the builder, blocking first, then "should fix". Nits are optional. Run the review again after the fixes.
   - 2: the review didn't run. Read the log in `.review/`, fix the cause, and don't count it as a round.
6. Stop after three rounds without passing. Tell Patrick what's still failing, in plain language, and ask how to proceed.
7. If later rounds keep finding new issues of the same kind, stop patching single findings. Patrick wants the root cause found and fixed. In Phase 0, the lab's music had no single owner, and every round found a new collision between its entry points. One owner plus tests that tried thousands of random sequences ended it.

## QA review, before a checkpoint

1. Take screenshots of each page at 390, 768 and 1440 pixels wide, in light and dark. Name them `<page>-<width>-<theme>.png` and keep them in a scratch folder. Use a headless browser so Patrick's Browser pane stays untouched.
2. Run `node tools/review.ts --kind qa --images <folder> --brief <brief.md> --effort xhigh`. Checkpoint reviews and the final public-repo review run at xhigh; code reviews before a merge stay at the profile's high effort, which is faster and uses less of Patrick's plan.
3. Loop the same way as a code review.

## Neon 4, through Antigravity

Patrick sometimes asks for Neon 4, Google's model in Antigravity, for a code review or another check. It reads the code and answers in prose. It doesn't score against the rubric, so a Codex review still decides whether work merges. In December 2026 it was better than Codex at the risks that matter in practice, the workflow and the mistakes an agent would make, while Codex hunted edge cases.

1. Give it a copy of its own: `git worktree add --detach .claude/worktrees/review-<name> <ref>`, then `pnpm install --frozen-lockfile` there so it can run the tests. To check a branch's fixes, run it in that branch's worktree.
2. Write the prompt in a file. Say what the review is for. Spell out the read-only rule, since nothing enforces it: don't edit, create, move or delete files, don't commit or push, don't install packages, don't start servers. Name what's already known so it doesn't come back. Ask it to rank real risks for this repo above rare cases, cite file and line, and give each fine item one line.
3. Run it from the copy, in the background:

   ```sh
   agy -p "$(cat <prompt.md>)" --model gemini-4-neon-high --sandbox --print-timeout 0 > <out.md> 2> <out.log>
   ```

   `agy` is Antigravity's command-line tool, in `~/.local/bin`. `gemini-4-neon-high` is Neon 4 at high effort. It prints nothing until it's done, often 10 to 20 minutes. Its progress is in the newest folder under `~/.gemini/antigravity-cli/brain/`, in `.system_generated/logs/transcript.jsonl`.
4. When it's done, check that `git status` in the copy is clean.
5. Check each finding in the code before fixing it, as with Codex. To have Neon confirm the fixes, send a second prompt that says what was done with each finding, and ask for one line per fix that's fine.

Don't pass `--mode plan`: it writes a plan file and waits for approval instead of answering. If `agy` seems off, try `agy -p "Reply with the single word ok." --model gemini-4-neon-high` first.

## Models on Patrick's plans

Codex runs on his ChatGPT plan, which accepts `gpt-6.1-sol` and `gpt-6-astra` and rejects `gpt-6.2-sol` and `gpt-6.2-astra` (`model_not_found`). `~/.codex/config.toml` defaults to `gpt-6.2-sol`, so pass `--model gpt-6.1-sol` to `tools/review.ts`. When Patrick asks for Astra, use `gpt-6-astra`.

## Rules

- Codex never edits files during a review; it runs read-only. Claude makes the fixes.
- Codex reviews code only. It doesn't use a browser or computer use (Patrick's call, October 2026). Claude's agents do the visual checks: headless Chrome screenshots, and sampling a scene's state before and after a fix to prove nothing visible changed except what was meant. Launch headless Chrome with `--mute-audio`, since the lab plays music.
- Give review fixes to Opus. A weaker first pass costs more rounds than it saves.
- When a finding contradicts Patrick's direction or AGENTS.md, Patrick's direction wins. Leave it, and say why in the review package. Don't change work just to raise a score.
- Leave the Codex plugin's review gate off (`/codex:setup --enable-review-gate`). It reviews on every stop and drains Patrick's plan.
- For a quick second opinion without a score, the Codex plugin's `/codex:review` and `/codex:adversarial-review <focus>` work in any session.
