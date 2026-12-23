<!-- generated-by: heraklios/build-plan@0.3.0 -->
# §139 plan — A leftover mutant never hides an open question or overwrites an edit, and the mutant advice covers the cases it leaves out

Intent: [intent.md](intent.md)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

## Decisions

What you decide: Nothing open: approve or say what to change.

### Gaps

None. The intent left one point to the plan, how a half-copied file is told from an edit: it is the beginning of the backup (subtask 1).

### Weak points

- **A cut-off copy is recognised only as the beginning of the backup.** `writeFileSync` empties the file and writes from the start, so that is what an interrupted copy leaves. After a power cut the disk can hold something else. The command then refuses and shows the difference: nothing is lost, and the runbook's way by hand applies.
- **An edit that only cuts off the end of the original is read as a half copy.** It would be restored over. The cut text is in the backup, so what is lost is the wish to delete it.
- **The question rule is text for an agent.** A test pins the sentences, not that a coordinator follows them. §129 (not merged) adds a reader of findings; this plan does not wait for it.
- **Seven files carry the recipe,** and §116, §126, §129 and §131 edit some of them. Expect a text conflict for whichever merges later.

### Answers and amendments

None.

## Goal

After an interruption, `/auto` stops on an unanswered "Needs decision:" finding instead of handing it to the implementer. `npm run mutant -- --restore` finishes a copy that was cut off but refuses a file someone edited. The runbook tells a reused process id from a run in progress, and the mutant recipe says how long to allow and what to do with a line that occurs twice.

## Risks

- **Refusing what must still be restored.** An empty file, the mutant, and the original with a dirty index are all reached in phase `restoring` and must still end in `restore` (T1, T3).
- **A test that proves nothing.** The table in `mutant-lib.test.mjs` computes its expected value with a copy of the rule. T1 writes the new cases out by hand.
- **A stop that never ends.** If an answer is not marked in the report, the new check stops the run again. The same subtask makes `/auto` mark it (T4).
- **Sentences kept identical** in seven files, one of them TOML without backticks: `mutant-rules-docs.test.mjs` compares them.
- **Lint cap (17)** does not move. No game code, so the drift-machine class does not apply.

## Verified against the codebase

Re-read on `main` at `1cb08b29`.

- `scripts/mutant-lib.mjs:30-36` — `restoreAction`; line 33 restores whatever the file holds in phase `restoring` (S1)
- `scripts/mutant-io.mjs:138-147` — `restoreState` reads the file only as a hash (S1)
- `scripts/mutant-io.mjs:112-130` — `restoreNow` sets phase `restoring`, then copies; it is also a run's own restore, which this plan leaves alone (S1)
- `scripts/mutant.mjs:38-64` — `restore()` prints a refusal, the hashes and the diff, exit 1 (S1)
- `scripts/mutant-lib.test.mjs:43-62` — the table that pins `restoring` as always `restore` (S1)
- `scripts/mutant.test.mjs:129`, `:159`, `:231` — a dirty index keeps the record; the second restore fails again with 4; `leftover()` (S1)
- `.claude/skills/auto/SKILL.md:116-129` — the rule for an empty `auto_stopped`, which relaunches the implementer while `review.md` says `rework` (S2)
- `.claude/skills/auto/SKILL.md:136-137` — the rows for `decision needed` and `mutant left in worktree` (S2)
- `.claude/skills/review/SKILL.md:109-115`, `intents/_templates/review.md:35-37` — a "Needs decision:" finding ends in `Recommend <letter>: <reason>`; neither names `→ taken:` (S2)
- `intents/_templates/plan.md:37` — the form `→ taken: <letter>` for a plan's gaps (S2)
- `docs/runbook.md:300-313` — the refusals, `tasklist`, and "copies the backup over whatever the file holds" (S1, S3)
- `scripts/mutant-rules-docs.test.mjs:21-37` — `RULE_FILES` and `SHARED`; `:129` — the pinned part of the mutant row; `:195` — the runbook sentence S1 makes untrue (S1, S2, S3)
- the sentence "A mutant that does not parse proves nothing" in the seven files: `.claude/agents/heraklios-reviewer.md:53`, `.claude/agents/heraklios-konmari.md:98`, `.codex/agents/heraklios-konmari.toml:56`, `.claude/skills/review/SKILL.md:86`, `.claude/skills/auto/SKILL.md:346`, `.claude/skills/konmari/SKILL.md:75`, `REVIEW-POLICY.md:346` (S3)
- `scripts/templates-docs.test.mjs:214-219` — pins `/review`'s version; `scripts/mutant-rules-docs.test.mjs` F17 — both KonMari agents stamp the skill's version (S3)

## Where this goes

- **Modules touched:** `scripts/mutant-lib.mjs` (the decision), `scripts/mutant-io.mjs` (one more fact), the seven recipe files, `docs/runbook.md`, `intents/_templates/review.md`, the tests beside them.
- **New modules:** none.
- **Why there:** the decision stays pure and tested without git (principle 15), and each rule stays in its one home (6).
- **Budget lines:** none.

## Subtasks

0. **Re-read.** On the branch's base, re-read every entry under "Verified against
   the codebase". Note a moved line in `## Progress`; a changed meaning stops
   (`spec or plan amendment needed`). Note which of §116, §126, §129 and §131 have merged; keep their text.
1. **`--restore` spares an edit** (F8).
   - `restoreState` adds `halfCopied`: the file exists and its bytes are the beginning of the backup's (an empty file included).
   - `restoreAction`, after the backup and pid checks: `restore` when the file is the mutant; in phase `restoring`, also when it is the original (the index may be dirty) or `halfCopied`; then `clear` for the original in phase `applied`; else the refusal for an edited file. A missing file in phase `restoring` is refused, as it is in phase `applied`.
   - `mutant.mjs` needs no change: a refusal already prints the hashes and the diff and exits 1, and `/auto` step 1 already stops on it with that output.
   - Runbook, replacing lines 311-313: "A restore that fails (exit 4) is not a refusal: the record stays, in phase `restoring`, and the next `--restore` finishes the copy. It refuses if the file was edited in between." The README's paragraph (`README.md:1242-1249`) stays true and is not edited.
2. **An open question stays a question** (F7, C1).
   - `/auto` step 1, in the rule for an empty `auto_stopped`, before the sentence that relaunches the implementer: "First look for an open question: a "Needs decision:" finding of round `auto_round`'s `review.md` whose `Recommend` line has no `→ taken:` (or that has no such line) is unanswered. Then **stop** with `auto_stopped: decision needed`; never give that report to the implementer." The mutant row already resumes by this rule when there is no `was:`, so both ways into the gap close here.
   - The row for `decision needed`: before the implementer is launched, the coordinator adds `→ taken: <letter>` (or the maintainer's own words) to each answered finding's `Recommend` line and commits it. A finding still without it stops the run again.
   - `/review` step 4 and the comment in `intents/_templates/review.md`: an answered `Recommend` line gains `→ taken: <letter>`; the coordinator writes it, `/review` never does.
   - Pin C1: "(none given: write the earlier reason back and stop)" in the mutant row.
3. **The advice** (F9, F10, F4).
   - Two sentences join `SHARED` and the recipe in all seven files, after "fix the text and run it again.": "Allow ten minutes for the command: it runs the full suite, and a call that is cut off leaves the mutant behind." and "When --find occurs more than once, give a longer piece of the same line; when the whole line occurs twice, or the mutant needs two lines, change another line of the same behaviour, or list it under Not checked." (Backticks where the file uses them.)
   - Runbook, the "still running" bullet: compare when the process started with the record's `startedAt` (UTC, in `mutant.json`). PowerShell: `(Get-Process -Id <pid>).StartTime.ToUniversalTime()`. A run's process started just before `startedAt`; one that started later is another program that got the same id. `tasklist` stays, for the name.
   - Versions: `/auto`, `/review` and `/konmari` take their next free patch version, with the stamps and pins that name them.
4. **Close.** `## Progress`, `status: in-review`.

## Tests

| # | Behaviour | Test | Mutation it catches |
| --- | --- | --- | --- |
| T1 | F8, the decision | `mutant-lib.test.mjs`: written-out cases for phase `restoring`: edited → refused; half copied, mutant, original → `restore`; missing → refused; the table's `want` follows the new rule | drop `halfCopied`; put `\|\| phase === 'restoring'` back |
| T2 | F8, for real (**fails first**) | `mutant.test.mjs`: a leftover with phase `restoring` and an edited file; `--restore` exits 1, shows the diff, and file and record are unchanged | restore anyway |
| T3 | a cut-off copy still finishes | the same: the file cut to half the original, and to nothing; `--restore` exits 0 and gives the original back | compare the whole file; treat an empty file as edited |
| T4 | F7 | `mutant-rules-docs.test.mjs`: `/auto` step 1 holds the open-question sentence before the relaunch sentence; the `decision needed` row writes `→ taken:`; `/review` and the template name the form | drop or move the sentence |
| T5 | F5 C1 | the same: the row contains the "none given" words | turn "stop" into "go on" |
| T6 | F4, F10 | the same: `SHARED` with the two sentences, in the seven files | drop one from one file |
| T7 | F9, F8's text | the same: the runbook names `startedAt` and `StartTime`; the old "over whatever the file holds" is gone | keep the old sentence |

Each is seen to fail on the old code or text first; quote that in `## Progress`.

## Validation

- `npm run verify` green, lint warnings at or under the cap
- `npm run check:intent` PASS (or ROUTE with a reason recorded in review.md)
- `npm run e2e`: not called for, no path under `src/` or `e2e/`
- Live check: not owed — no path of rule 1 or 2, and T2 and T3 run the real command in a throwaway repository.

## Assumptions I made

- **`→ taken:` is written by the coordinator,** as it is in plans and specs today and in the last reports of §126 and §128.
- **`--restore` alone gets the new refusal.** A run that ends restores its own mutant as before: nobody is expected to edit the file while the suite runs (§128 round 2, F2, left as it is).
- **Ten minutes** is the longest a command tool allows here; the full suite takes about three.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->
