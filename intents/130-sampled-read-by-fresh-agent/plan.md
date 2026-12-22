<!-- generated-by: heraklios/build-plan@0.3.0 -->
# §130 plan — Sampled changes are read after merge by a fresh agent, and a maintainer judges its account

Intent: [intent.md](intent.md) · Spec: [spec.md](spec.md)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

## Decisions

What you decide: Nothing open: G1-G2 are answered below.

### Gaps

**G1. What happens to a withheld account once its fix is delivered** (B9 `--withhold`, S3)
B9 withholds the details "until the fix is delivered" and keeps the folder. The result is already recorded by then, so the read is no longer owed, nothing lists the folder, and no command publishes it.
a) `npm run sample -- <id> --publish --words "<words>"`: on a maintainer's words, a second commit replaces the neutral `sample.md` with the full account and removes the folder. The `sample-result:` line stays as it is, and `npm run sample` lists the withheld folders until then · b) never published: `sample.md` keeps the neutral line, `npm run sample` lists the folder, and `--discard` removes it
Recommend a: it keeps the promise the public line makes, for one flag that reuses the text builder of `--record`. → taken: a

**G2. Does a `/drain` that names ids also run due reads?** (B11, S7)
B11 says "`/drain`". A drain narrowed to some ids is not mentioned.
a) only a bare `/drain` runs reads; the inbox lists them either way · b) every drain, narrowed or not
Recommend a: a maintainer who names ids has limited that run to them, and an unasked read costs an `npm ci` and tests. → taken: a

### Weak points

- **Not tried: tests in a copy without `.git`** (B5). S6 tries it before the agent file is written. If the related tests cannot run there for that reason, the spec needs an amendment and the work stops.
- **Not tried: the undo after a recorded result** (B15). Reading the code says it conflicts today; S5 starts with the test that must show it.
- §116 was read at `47b757cb`, in review round 1. Its lines, and perhaps its functions, will move before this branch starts.
- The copy still carries traces of reviews: code comments and test names cite findings ("§112 F14, F21", "§110 R6-3"). The spec's weak point names only `intent.md` and `spec.md`.
- "At most two per drain" is counted in the coordinator's context, because a drain keeps no ledger. A new `/drain` starts a new count.
- The docs test pins words, not conduct. That the sampler stays in its folder, and that the coordinator opens `review.md` last, rests on the briefs. AC9 is the only trial of it.

### Answers and amendments

- 2026-12-22T14:54Z eric@new-lenovo: "130 G1 a G2 a" — G1 a, G2 a (spec A1, A2).

## Goal

Every delivered change marked `sampled: yes` since §104 gets its read without a maintainer having to do it. A tested command exports the merged change without its review, a fresh agent reads it and writes an account outside the repo, the coordinator marks what the review missed, and a maintainer's words record the result in one commit. The inbox, the scan and "push main" all use one definition of an owed read.

## Risks

- **Two definitions of "owed".** If the push kept §116's `readOwed` while `/sample` used B1, the push could wait for a read that `/sample` refuses. S4 deletes `readOwed`; every caller uses `sampleState`.
- **Deleting the wrong folder.** `samples/1105/` beside `samples/105/`, `live-checks/`, or a junction inside `copy/` that points at real `node_modules`. The path is built from a digits-only id, never from a pattern, and AC4 plants all three.
- **Publishing what should stay private.** `--withhold` must keep the finding out of the file, the header, the commit message and the quoted words. The test searches the whole commit for a planted string.
- **Bytes of `review.md`.** The checkout is CRLF on Windows. The line is inserted with the ending of the line above it, tested on LF and CRLF.
- **Tests that pass whatever the code does.** Each refusal is tested with everything else valid, and compares `HEAD`, `git status` and the folder before and after. The 16-header fixture is inline, because the real headers change once results are recorded.
- **Inbox speed.** §116's cut-off kept the number of `git show` calls small. Without it, one call per delivered intent (over 100) would slow the orchestrator's poll. S4 reads all reviews in one `git cat-file --batch`, through `reviewsOnRef`.
- **Windows.** A locked `node_modules` can make a delete fail halfway. `account.md` is removed first, so what is left never shows as waiting for judgement.
- **A half-done record.** If the commit fails (a hook), `review.md` gets its bytes back and `sample.md` is removed.
- **Stale line citations** (subtask 0), and **the lint cap**: it stays where the base has it, with no new warning.
- **Drift-machine fall-through** does not apply: no game code changes.

## Verified against the codebase

Re-read on `main` at `69ad3033`; nothing outside `intents/` changed since the spec's `7a058903`. Entries tagged **[116]** were read on `feat/116-autonomy-levels` at `47b757cb`, because §116 changes them or adds them; the others are on `main`.

- `scripts/session-io.mjs:13`, `:29`, `:49`, `:181-185` — `git`, `mainCheckout`, `findIntentDir`, and `commitPaths`, which commits exactly the named paths (S2, S3)
- `scripts/session-lib.mjs:12`, `:29-33`, `:43` — `WORKTREE_PARENT`, `worktreePathFor` (the parent of the repo), `pathKey` (S1, S2)
- `scripts/maintainers-io.mjs:35` — `whoami(cwd)`; [116] `scripts/maintainers-lib.mjs:100`, `:114`, `:123` — `stampNow`, `parseNamedStamp`, `agentValue` (S3)
- `scripts/test-support/two-clones.mjs:14-49` — `GIT_ENV`, `assertInTemp`, `git`, `run`: the sandbox refuses a cwd outside the temp dir (S2, S3)
- `.claude/skills/live-check/SKILL.md:118-119` — local paths: the worktrees folder by `<worktrees>` first, then the home folder by `<home>`. Prose only, there is no shared function (S1)
- `.claude/agents/heraklios-live-checker.md:1-6`, `.codex/agents/heraklios-live-checker.toml:1-5` — the form of an agent file and its twin (`sandbox_mode = "workspace-write"`) (S6)
- `docs/runbook.md:380` — agent types load from the main checkout (S9)
- [116] `scripts/autonomy-lib.mjs:59` — `parseReviewHeader`, header only; `scripts/intent-check-lib.mjs:354-367` — the accepted `sample-result:` forms (`dashedValue` is not exported) (S1)
- [116] `scripts/deliver-lib.mjs:290`, `:377-381` — `commitMessage`; `setSampled`, the pattern for a one-line edit that keeps every other byte (S1, S3)
- [116] `scripts/deliver-cleanup.mjs:18-33` — `Stop`, `gitOk`, `errText` (S2, S3)
- [116] `scripts/main-sync.mjs:237-244` — `reviewsOnRef(root, ref)` gives `{ id, text, deliveredBy }` for every review on a ref in one batch (S2, S4)
- [116] `scripts/inbox-lib.mjs:11-28` — `RANKS` (`'owed-read': 6.3`, `push: 6.6`, `held: 9` the last); `:75-76` the words; `:124-127` `readOwed`; `:176-183` `pushItems`; `:198-224` `inboxItems`; `:227-232` `formatInbox` (S4)
- [116] `scripts/inbox-io.mjs:49-66` — `owedReadsOf` with the merge cut-off; `:99-100` `pushPending` and the `inboxItems` call (S4)
- [116] `scripts/deliver-push.mjs:10`, `:72-81` — `checkBatch` uses `readOwed`; `scripts/deliver-batch-lib.mjs:39-44` — `pushPlan` and its message (S4)
- [116] `scripts/deliver-push.mjs:141-155` — `revertStep` stops on any conflicted path except `metadata.yml`; `:174-177` — `runUndo` reverts the `§<id>: merged (` commit, then the merge, and nothing else (S5)
- [116] `scripts/deliver-auto.test.mjs:43-62` — `makeIntent` (its reviews say `diff-read: not-needed`); `:200-216` — the refused push; `:261-269` — undo of a sampled delivery; `:279-289` — a file the merge added and a later commit edited makes the undo stop (S4, S5)
- [116] `scripts/scan-lib.mjs:146-147` — the comment "gets a full diff read after merge" and `SAMPLE_EVERY`; `:181-208` — `parseReviewFields`, `sampledReads`; `:210-211` — `unrecordedReads` (S7, S8)
- [116] `scripts/sdlc-scan.mjs:61-69`, `:169`, `:191-192` — the review row, the JSON key, the "Sampled reads" line (S8)
- [116] tests this change edits: `scripts/inbox-lib.test.mjs:201-218` (the owed-read item, `readOwed`), `:219-230` (the cut-off), `scripts/scan-lib.test.mjs:397-399` (`unrecordedReads`) (S4, S8)
- `scripts/push-rules-docs.test.mjs:30-35`, `:70-76` — the `NEVER` list: each file must match `/never[^.]*push|push from nowhere/i` and not contain `push-branch` (S6)
- [116] `REVIEW-POLICY.md:62-89`, `:237`; `sdlc.md:169-170`, `:193-196`; `README.md:1118-1120` (S7)
- [116] `.claude/skills/auto/SKILL.md:387-388`, `:458-461`; `review/SKILL.md:155-160`; `deliver/SKILL.md:35-38`; `drain/SKILL.md:86-90` (heavy steps), `:128-137` (the loop ends); `grid/SKILL.md:22-32` (S7, S8)
- [116] `CLAUDE.md:39` (command list), `:86-90` (skills); `intents/README.md:18-27` (layout), `:276-284` ("Who edits what") (S7)
- [116] `package.json:26` — `inbox`; the new `sample` script goes beside it (S2)

## Where this goes

- **New modules:**
  - `scripts/sample-lib.mjs`: decides what is owed and builds every text of a sampled read. Pure.
  - `scripts/sample-io.mjs`: makes, reads and removes `samples/<id>/`, and commits the result.
  - `scripts/sample.mjs`: the command line.
  - `.claude/skills/sample/SKILL.md`, `.claude/agents/heraklios-sampler.md`, `.codex/agents/heraklios-sampler.toml`.
- **Modules touched:** `inbox-lib`, `inbox-io`, `deliver-batch-lib`, `deliver-push`, `scan-lib`, `sdlc-scan`, `package.json` (one script), and the documents of S7 and S8.
- **Why there** (`docs/architecture.md`): kit tooling stays in `scripts/` (principle 4); one definition of owed (6); each file has one job (12) and stays under 500 lines (13); no new dependency (14); decisions are pure and tested without git (15).
- **Budget lines:** none. The largest touched script is `scan-lib.mjs`, 256 lines on [116].

## Subtasks

0. **Re-read.** On the branch's base (`main` with §116 merged), re-read every entry under "Verified against the codebase". Note a moved line in `## Progress`; a changed meaning stops (`spec or plan amendment needed`). Take the next free version of `auto`, `review`, `drain`, `deliver` and `grid` there.
1. **`sample-lib.mjs` and `sample-lib.test.mjs`** (B1, B3, B6, B9, B11).
   - `sampleState({ merged, reviewText })` gives `owed`, `recorded`, `not-sampled`, `not-merged`, `read-before-merge` or `before-104`; `notOwedReason(state)` is the text of a refusal.
   - `inReadingOrder(reads)`: auto-delivered first, then the oldest merge.
   - `keptInCopy(path, dir)`: the allow-list. `samplePath(root, id, env)`: the folder, for a digits-only id.
   - `withSampleResult(text, value)`: after the header's `sampled:` line, with that line's ending; an empty `sample-result:` line is filled in.
   - `proposedOf(account)`, `neutralPaths(text, { worktrees, home })` for both slash forms, `sampleText(…)` for the forms of `sample.md`, `parseSampleArgs(argv)`.
2. **`--prepare`, `--discard` and the list** (B1, B2, B3, B8): `sample-io.mjs`, `sample.mjs`, the `sample` script, `sample.test.mjs`.
   - Export: `git ls-tree -r -z --name-only <merge>` through the allow-list, `git read-tree` into a temporary index inside `samples/<id>/` (`GIT_INDEX_FILE`), `git checkout-index -z --stdin --prefix=<copy>/`, then the index is removed.
   - `change.diff` and `files.txt` come from `git diff <merge>^1 <merge>` and its `--numstat`, both with `-- . ':(exclude)intents'`.
   - A failure halfway removes the folder it made. `HERAKLIOS_SAMPLES_DIR` replaces the default folder for tests and the live check.
3. **`--record`** (B9, G1): one commit of `review.md` and `sample.md` through `commitPaths`, with `--own-read`, `--withhold`, `--trailer` and *(G1)* `--publish`. Every check runs before the first write.
4. **Inbox and push** (B13, B15). `readOwed` and the cut-off go; `inbox-io` joins `reviewsOnRef(root, 'main')` with the shipped rows and looks for `account.md`.
   - New kinds `sample-judge` (one per account) and `sample-due` (one combined item), ranked after `held`. A read of a change in `pushPending` is its own item at §116's 6.3 instead.
   - `pushPlan` also takes the ids that have an account. The refusal says `/sample <id>` without one, and today's words with one. The phrase "a sampled diff read is owed" stays, so §116's test passes unedited.
5. **Undo after a result** (B15). First add the AC7 test and see it fail on the conflict in `review.md`; note that run in `## Progress`. Then `runUndo` reverts every `§<id>: sampled read recorded` commit in `<merge>..main`, newest first, before the bookkeeping commit.
6. **The trial in a copy, then the agent** (B4, B5, B6).
   - First, when the heavy slot is free: `--prepare` on §109 with `HERAKLIOS_SAMPLES_DIR` in a temp folder, `npm ci` in `copy/`, then `npx vitest run scripts/deliver-lib.test.mjs scripts/deliver.test.mjs`; the same on §117 with `src/ui/unitMarkSpec.test.ts`. Record the counts and times in `## Progress`, then `--discard`. If they fail for want of `.git`, stop: `spec or plan amendment needed`.
   - Then both agent files: the brief, the forbidden files, the probe limit and baseline rule, `npm ci` and never a junction, the form of `account.md` (written last), and the safety rules. Add both to the `NEVER` list. Start `sample-docs.test.mjs`.
7. **`/sample` and the documents** (B2, B7, B8, B10, B11, B16).
   - `/sample`, in this order: list or refuse, prepare, launch the sampler, reproduce the findings in `copy/`, only then open `review.md` and `review-history.md`, write `checked.md`, report, record on a maintainer's words, offer the fix.
   - After a `found` judgement on a confirmed, missed CRITICAL or HIGH, the coordinator adds `## What the review should have had` to `checked.md` before `--record`, so B9's one commit carries it.
   - `/drain` section 4: before the loop ends, a bare drain *(G2)* takes the first due reads of `npm run sample`, one at a time, at most two; none after a red or an interruption. Section 2 names a read among the heavy steps.
   - `REVIEW-POLICY.md`, `/review`, `/auto`, `/deliver`, `sdlc.md`, `CLAUDE.md`, `intents/README.md` (`sample.md` in the layout; who writes it), `README.md`, and the comment at `scan-lib.mjs:146`. The `/drain` authorisation sentence is not touched.
8. **Scan and `/grid`** (B12, B14). `sampleBacklog(rows)` in `scan-lib` gives the owed ids and the count from before §104, from `sampleState`; it replaces `unrecordedReads` and its JSON key. `sampledReads` and `sampleDue` keep their code. `/grid` copies found out of read.
9. **Manual trial, by the coordinator before the merge** (AC9), not by the implementer: `--prepare` on §109 in the default folder, a general-purpose agent told to follow the new agent file, then B7. The result goes into `review.md` as AC9 says. The account stays for the maintainer.

## Tests

Which test fails if the line is mutated:

| Behaviour | Test | Mutation it catches |
| --- | --- | --- |
| B1 (AC1) | `sample-lib.test.mjs`: one row per state, plus the 16-header fixture giving exactly 105, 108, 109, 117, 121, 122 | drop the `diff-read` condition (16 ids); drop `merged`; read `sampled:` below the header |
| B1 due or waiting | `inbox-io.test.mjs`: the same intent with and without `account.md` | ignore the account |
| B2 | `sample.test.mjs`: the list, and each refused state with its own reason | one reason for every state |
| B3 (AC2) | `sample.test.mjs`: six artefacts, `live-check/` and an unknown file planted; the exact list under `copy/intents/`; no `intents/` in `change.diff`; git fails in `copy/`; worktrees, refs and status equal before and after | a deny-list instead of the allow-list; `git worktree add`; the second parent as base |
| B3 refusals | the same: an existing folder keeps its files; a one-parent commit | overwrite; skip the parent check |
| B4, B5, B6 (AC8) | `sample-docs.test.mjs`, each agent file: every forbidden name, the three-probe limit, the baseline rule, the first line of the account | drop a name; change the limit |
| B7 (AC8) | the same: in `/sample`, the step that opens `review.md` comes after the step that reads `account.md` | swap the steps |
| B8, B9 (AC4) | `sample.test.mjs`: `samples/1<id>/`, `live-checks/` and the target of a planted junction survive `--discard` and `--record` | delete by prefix; follow the junction |
| B9 (AC3) | the same, LF and CRLF: one commit, two paths, `review.md` equal to the old bytes plus one line, the bare origin unchanged | rewrite the line endings; push; `git add -A` |
| B9 refusals | the same: bad result, not owed, no account, no `checked.md`, no words, wrong checkout or branch, uncommitted `review.md`, a failing commit hook | write before the check; no restore |
| B9 options | the same: `--withhold` with a planted string in the account, marks, result and words, absent from the commit's message and diff, folder kept; `--own-read` says a person read it | quote the words; delete the folder |
| G1 | the same: `--publish` makes one commit of `sample.md` only and removes the folder; refused when nothing was withheld | touch `review.md` |
| Paths in `sample.md` | `sample-lib.test.mjs`: `C:/`, `C:\` and `/c/` forms, a worktree path inside the home folder | replace the home folder first |
| B10 (AC8) | `sample-docs.test.mjs`: `/sample` offers `/intent --fix` only when asked, and names the section of the proposal | drop the condition |
| B11 (AC8) | `sample-lib.test.mjs` for the order; `sample-docs.test.mjs` for the heavy step, "at most two" and *(G2)* the bare drain | order by id; drop the limit |
| B12 (AC6) | the existing `sampleDue` tests, unedited | change a rate |
| B13 (AC5) | `inbox-lib.test.mjs`: items, words, order after `held`, 6.3 for an unpushed change; `inbox-io.test.mjs`: nothing once a result is recorded | one item per due read; the wrong rank |
| B14 (AC6) | `scan-lib.test.mjs`: `sampleBacklog` over every state | count `read-before-merge` as owed |
| B15 undo (AC7) | `deliver-auto.test.mjs`: undo after `--record` leaves no `sample.md` and a clean tree; with a later edit it stops and `main` is unchanged | skip the record commit; revert it last |
| B15 push (AC7) | the same: refused with `/sample 34` when there is no account, with the judgement words when there is one, and pushed after `--record` | one message for both |
| B16 (AC8) | `sample-docs.test.mjs`: no file of B16 matches `full (diff )?read` with line breaks folded, and a planted wrapped copy does | search line by line |

`sample.test.mjs` and the new `deliver-auto` cases use a temp sandbox with a bare origin, and call the real scripts through `run` or `ship`.

## Validation

- `npm run verify` green, lint warnings at or under the cap (AC10)
- `npm run check:intent` PASS (AC10)
- `npm run e2e`: not called for, no path under `src/scenes/`, `src/ui/`, `src/main.ts` or `e2e/`
- Live check: owed (rule 3: a real export of this repo, and the real inbox). Commands only, in the §130 worktree, with `HERAKLIOS_SAMPLES_DIR` set to a folder inside the evidence folder. `--record` is not run on the real `main`.
  1. `agent` — note `git status --short`, `git worktree list` and `git for-each-ref`; run `npm run sample`. It lists §105 as owed.
  2. `agent` — `npm run sample -- 105 --prepare`. The folder holds `copy/`, `change.diff` and `files.txt`; `copy/intents/` holds only the allowed files; `git status` in `copy/` fails.
  3. `agent` — `npm run inbox`. One item, last in the list, names the due reads, §105 among them.
  4. `agent` — write a small `account.md` with `proposed: clean` in that folder; `npm run inbox`. §105 now has its own item with the path and the words, and has left the combined one.
  5. `agent` — `npm run sample -- 105 --discard`, then the three commands of step 1. The folder is gone and their output is the same.

## Assumptions I made

- **Splitting the due item.** B13 asks for one item for all due reads and also keeps §116's rank for an unpushed change. An unpushed change therefore gets its own item (`say: /sample <id>`), and the combined item names the rest.
- **`--record` also refuses** a missing `checked.md` (B9 commits the marks), a missing `--words`, an uncommitted `review.md` or `sample.md`, and any place but the main checkout on `main`. The other commands also run from a worktree and read `main`, which S9 and the live check need.
- **`--own-read` refuses while a folder exists**, so an account is not dropped unseen; the message names `--discard`. It cannot be combined with `--withhold`.
- **`--withhold` leaves out the maintainer's words** as well, and needs a `found` result: the words may describe the defect.
- **The scan's "not owed" count** holds only reviews without a usable `diff-read:` line. One with `diff-read: needed` is in neither count, because the line's text would be wrong for it.
- **`/deliver` changes too** (one line, S7), though B16 does not name it: it relays the push refusal that S4 rewords.
- **The sampler runs on `opus`** with the live checker's tools (Read, Write, Bash, Glob, Grep).

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->
