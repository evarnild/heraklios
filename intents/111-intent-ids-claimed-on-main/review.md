<!-- generated-by: heraklios/review@0.3.0 -->
# §111 review — Drafting an intent claims its id on main, so two computers never draft the same id

verdict: rework
tier: reviewed
reviewed-commit: ba14810
round: 1
sampled: no
run: auto
live-check: owed
diff-read: not-needed

## The change
- `scripts/queue.mjs` / `queue-io.mjs` / `queue-lib.mjs` — `--next-id` fetches origin first (`--no-fetch` skips it; never prunes), and also counts `origin/main`, the remote intent branches and origin's `plan-history.md`/`OVERVIEW.md`. On a failed fetch it still prints one number, the warning on stderr. Listing modes never fetch (B1-B3, AC1).
- `scripts/claim.mjs`, `claim-lib.mjs` — `npm run claim -- <id> [--commit-only] [--status]`: commits the untracked draft folder alone on `main`, refuses an unpushed commit outside `intents/` or a draft past claiming, renumbers the draft when the id is taken on origin, rebases the record commits and pushes `main` (plain `push origin main`), at most 3 tries (B4-B13).
- `scripts/main-sync-lib.mjs`, `main-sync.mjs` — the push guard (`assertSafePush`), rejection classes (`pushRejection`), fetch and push helpers, shared with §113.
- `CLAUDE.md`, `REVIEW-POLICY.md`, `intents/README.md` — the B7 sentence (a claim push is the one agent push to `main` outside `deliver`); intent skill 0.1.6; `/spec` and `/build-plan` run `--status`; `hold` and spawn print a pointer (B7, B12).

## Read before approving
- `scripts/claim.mjs:149-197` — the claim loop: fetch, `syncPlan`/`recordOnly`, `claimCommit` + `draftProblems`, `takenElsewhere`/`pastClaiming`/renumber, rebase, `pushMain`; a non-fast-forward goes back to the fetch. Second reading: objection — `pastClaimingFor` filters by the module-level `id`, not `currentId`, so a second renumber checks the wrong id (F10).
- `scripts/claim.mjs:103-140` — `renumberCommit`: temporary `GIT_INDEX_FILE`, `read-tree`, rewritten blobs, `commit-tree -p C^`, `rebase --onto C' C main`. Second reading: objection — `oldId: Number(id)` is the original id, so a second renumber rewrites from the wrong id (F10); a failed rebase is not aborted (F8).
- `scripts/main-sync-lib.mjs:13-19` (`assertSafePush`) and `:53-59` (`pushRejection`) — refuses any `-`, `+` or `:` argument, then demands exactly `PUSH_ARGS`; non-fast-forward vs. everything else. Second reading: agrees.
- The B7 sentence in `CLAUDE.md:110`, `REVIEW-POLICY.md:219`, `intents/README.md:144` — word for word, each keeping B7's narrowing. Second reading: agrees ("push `main` once" read as one successful claim push, the spec's words).
- `.claude/skills/intent/SKILL.md` §4 steps 3-4. Second reading: objection — the same contradiction as F4, plus B10's report not passed on (F12).

## Passes
| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent, spec and plan match | findings (F4, F10, F11) |
| 2 | Tests prove the rule (mutants) | findings (F1, F2, F5-F7) |
| 3 | No git outside a sandbox in tests | finding (F3) |
| 4 | No force, lease, `+` refspec, other ref | pass |
| 5 | Docs and skills | findings (F4, F9, F12) |
| 6 | Lint cap, sizes | pass (17 of 17; largest new file 285 lines) |
| 7 | Merges cleanly with main | pass (`merge-tree` against 0bf8b0d clean) |

## Type check
```
type-check: PASS (intent 111, feature)
  note:  25 file(s), 1215 line(s) changed outside intents/.
```

## Findings
- **HIGH F10** `scripts/claim.mjs:96-98,113` — after a first renumber (7→8), a second try that finds 8 taken checks past-claiming for §7's branches and worktrees and calls `renumberCommit` with `oldId` 7, so §8's title, `id:` and folder are not rewritten; claim would push a draft whose folder and title disagree with the id it reports (breaks B9's "renumbering changes exactly …"). Found by the second reading. Needs rework: pass `currentId` to `pastClaimingFor` and `renumberCommit`; add a race test with two renumbers (7→8→9) asserting folder, `id:` and title all end at 9.
- **MEDIUM F1** `scripts/claim.mjs:50-51,68` — `--status` (and `trackedDir`) match any `<id>-*` folder on origin, not this clone's folder, so when the other computer took §7 as `7-a` and this clone holds `7-b`, it says `claimed` (B12). `claim.test.mjs:270`'s `toContain('claimed')` also passes on `unclaimed`; M26 survives. Needs rework: compare against this clone's own folder name; assert `toBe('claimed (on origin/main as last fetched)')`; add the "taken by the other clone" case expecting `unclaimed`.
- **MEDIUM F2** `scripts/claim.mjs:96-98,169` — the past-claiming guard is untested end to end: M7, M8, M10, M11 survive the full suite. Needs rework: `claim.test.mjs` cases with the id taken on origin and the draft holding a `spec.md`, a local `feat/7-b`, a worktree `…/7-b`, or a later unpushed commit touching the folder; expect exit 1, "cannot be renumbered", and local `main`, the folder and origin unchanged.
- **MEDIUM F3** `scripts/claim.test.mjs:20-24`, `scripts/queue.test.mjs` (~224-225) — the test git helpers pass `cwd` through; an undefined `here`/`other` would run `remote set-url` or `push` in the real checkout against the real `origin` (§112's incident). Needs rework: each helper throws unless `cwd` resolves under `os.tmpdir()`, as §112's `test-support/two-clones.mjs` does.
- **MEDIUM F4** `.claude/skills/intent/SKILL.md:82-86,93-94` — step 3 says leave `holder:` empty when `whoami` fails and "always commit the draft"; B5 says stop before writing the folder, and step 4 says don't `git commit` yourself. Needs rework: run `whoami` before writing the folder and stop if it fails; step 3 says step 4's claim makes the commit.
- **LOW F5** `scripts/claim.mjs:172` — the renumber target is only tested as old+1; M33 survives. Needs rework: a race where origin holds `7-a` and `8-c` (or `origin/feat/9-x`), expecting 9 (or 10). F10's test may cover it.
- **LOW F6** `scripts/queue-io.mjs:75` — origin's `plan-history.md`/`OVERVIEW.md` are never counted end to end; M18 survives. Needs rework: the queue origin test pushes a `plan-history.md` holding `§120`; `--next-id` prints 121.
- **LOW F7** `scripts/claim.mjs:163` — a claim commit spanning two `intents/` folders is not tested end to end; M29 survives. Needs rework: one commit adding `intents/7-a/` and `intents/1-seed/x.md`; expect "committed alone".
- **LOW F8** `scripts/claim.mjs:135` — a failed `rebase --onto` is not aborted, against the plan's "A failed step leaves `main` where it was". Needs rework: catch, `git rebase --abort`, fail with a message.
- **LOW F9** `README.md:1136-1147` — the paragraph sits inside the orchestrator section, before "It listens on 127.0.0.1 only". Needs rework: move it (and §110's) after the orchestrator text.
- **LOW F11** `scripts/claim.mjs:195` — the first rejection logs `try 1 of 3`; the plan's Tests row (B9, B11, AC4) says `try 2 of 3`. Needs rework: follow the plan's wording and update the test that pins it.
- **LOW F12** `scripts/claim.mjs:96` and `.claude/skills/intent/SKILL.md:94-97` — an untracked `spec.md` in the draft folder is not counted as past claiming (the spec's Interpretations count a draft with a spec) and would be left behind by a renumber; and the skill reports a non-race rejection with the generic sentence, not git's message and the retry command (B10). Needs rework: include untracked files of the folder in the past-claiming list; the skill passes on claim's own output.
- **LOW** `scripts/claim.mjs:155` — with no `origin/main` after the fetch, claim fails hard; the spec does not cover an empty origin. Worth a look.

The two design calls beyond the plan are settled by the spec (no decision needed): a server-side `cannot lock ref … expected …` counted as non-fast-forward (B9/B10; the next fetch decides), and past-claiming leaving out remote branches (B9 asks to renumber when a remote branch holds the id; Interpretations mean the draft's own branch).

## Not checked
- A real `github.com` fetch and push: GitHub's rejection text, credentials with `GIT_TERMINAL_PROMPT=0`, the auto-mode check on an agent's push (plan Risks).
- `--next-id` against the real `origin` (a fetch would change the real repo's remote refs).
- Vitest's behaviour when a `beforeAll` fails (behind F3) is assumed, not tested.

## Live check
- owed: rule 3 — Not checked holds runtime behaviour only a live run shows (a real push to GitHub).
- steps:
  1. [owner only — pushes to the public repo's `main` with your credentials; a claimed folder stays on `main` for good (B14)] after the rework, in `C:/Users/eric/src/heraklios` on `main`: `git diff --name-only origin/main main` lists only `intents/` paths; `node C:/Users/eric/src/heraklios-wt/111-intent-ids-claimed-on-main/scripts/queue.mjs --next-id` prints one number `n` (stderr empty online); write a real draft `intents/<n>-<slug>/` (status `draft`, gates empty, `holder: eric@new-lenovo`); run `node …/scripts/claim.mjs <n>` — you should see `committed intents/<n>-…`, `§<n> claimed on origin/main.` and a `pushed:` list, no credential prompt hang, and `git log -1 --format=%s origin/main` is `§<n>: intent drafted (by /intent; claimed by eric@new-lenovo <stamp>)`.
  2. [owner only — needs the second computer] AC7: on old-lenovo, `npm run queue -- --next-id` prints `n+1`.

## Verified myself vs. taken on trust
- **Reviewer:** `npm run verify` exit 0 — 154 files, 2376 passed, 2 skipped; lint 17 (cap 17). `npm run check:intent` PASS. `git merge-tree --write-tree main HEAD` clean. 35 mutants on the 6 relevant test files, every survivor then on the full suite; the killed ones: M2-M6, M9, M12-M17, M19-M25, M27, M28, M30-M32, M34; M1 and M35 judged equivalent.
- **Coordinator, re-run** `npm run verify`: exit 0, 154 files, 2376 passed, 2 skipped (2378); lint 17 problems (0 errors, 17 warnings). Matches.
- **Coordinator, re-run** `npm run check:intent`: `type-check: PASS (intent 111, feature)`, 25 files, 1215 lines. Matches.
- **Coordinator, re-run** the eight survivors on the full suite, restored by copy, `git status --short` clean: M26, M7, M8, M10, M11, M18, M29 survive (2376 passed each); M33 (`String(Number(currentId) + 1)`, the reviewer's form) survives (2376 passed). Matches. (A first attempt at M33 as `String(currentId + 1)` concatenates the string id and is killed by 4 tests; it is not the reviewer's mutant.)
- **Coordinator** the second reading (a fresh reviewer given hunks 1-5, the spec and the plan, reading `git show ba14810:`): objections on hunks 1, 2 and 5, recorded as F10, F8, F11, F12 (and F4); agrees on 3 and 4.
- **Taken on trust:** no e2e (no e2e path changed); the real-remote behaviour listed under Not checked.
