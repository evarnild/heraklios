<!-- generated-by: heraklios/review@0.4.0 -->
# Round 2 (history) — Drafting an intent claims its id on main, so two computers never draft the same id

- verdict: rework
- tier: reviewed
- reviewed-commit: d7b7daf
- round: 2
- sampled: no
- run: auto
- live-check: owed
- diff-read: not-needed

- Round 1's HIGH (F10) is fixed and proved: a second renumber rewrites from the id the draft holds now (the 7→8→9 test kills F10b). F1-F7, F9, F11 and F12 are fixed; F8's code is right but its test cannot see the abort.
- `rework` on six LOW findings, five of them mechanical, and one decision found by the second reading (F19: does a pushed `origin/` branch of the draft count as past claiming?). The run stops for F19. The next round is round 3, the last.
- `sampled: no` by rule (verdict `rework`; the scan says nth = 52).

## The change (round 2, `git diff ba14810..d7b7daf`)
- `scripts/claim.mjs` — `--status` compares this clone's own folder (tracked on `main`, else on disk) with `origin/main`'s (B12, F1); `pastClaimingFor` takes the current id and counts the folder's untracked files (B9, F10, F12); `renumberCommit(claim, oldId, newId)` rewrites from the id the draft holds now (F10); a failed `rebase --onto` is aborted and fails with "main is where it was" plus the unclaimed sentence (F8); the retry line reads `try n+1 of 3`, the last `no tries left` (F11).
- `scripts/claim.test.mjs` — the git, claim and `isAncestor` helpers refuse a cwd outside `realpath(os.tmpdir())` (F3); new cases: `--status` against another slug (F1), the 7→8→9 race (F10), the next free id (F5), five past-claiming refusals (F2, F12), a two-folder claim commit (F7), a failed replay (F8).
- `scripts/queue.test.mjs` — sandboxed `gitIn`/`queueIn` (F3); origin's `plan-history.md` with `§120` gives 121 (F6).
- `.claude/skills/intent/SKILL.md` — `whoami` before the folder; the claim makes the commit; a non-race rejection reported as claim printed it (B5, B10, F4, F12).
- `README.md` — the §110/§111 paragraphs moved after the orchestrator text (F9). `plan.md` Progress; `metadata.yml` `auto_round: 2`.

## Read before approving
1. `scripts/claim.mjs:100-110`, `pastClaimingFor` — branches and worktrees filtered by the id the draft holds (`cid`); untracked files counted. Kills M7, M8, N1. Second reading: agrees, but line 106 lists `refs/heads` only, while plan subtask 3 and its B9 Tests row say "a local or remote branch" (`feat/111-x`, local or `origin/`): F19.
2. `scripts/claim.mjs:113-126` and `:176-197`, `renumberCommit(claim, oldId, newId)` and its call site — `oldId` is `currentId` before reassignment, so a second renumber rewrites §8 to §9; the commit is rebuilt from a temporary index, CRLF bytes survive, only unpushed commits are rewritten. F10b killed by "a second renumber rewrites from the id it holds: 7 to 8 to 9". Second reading: agrees (nit: `commit-tree` takes the author and date from the environment, harmless for a local draft).
3. `scripts/claim.mjs:145-150`, the abort — right; the abort is harmless when no rebase started. Second reading: agrees. The test cannot show it (F14).
4. `scripts/claim.mjs:50-58`, `--status` — this clone's own folder on `origin/main` as last fetched; the other computer's `<id>-other` does not count; no origin gives `unclaimed`. M26 killed. Second reading: agrees.
5. `scripts/claim.test.mjs:20-28`, `scripts/queue.test.mjs:21-31`, the sandbox guard — fails closed for undefined, empty, missing, the temp root, `..` and another drive; every `execFileSync`/`spawnSync` in both files goes through it; `GIT_ENV` strips inherited `GIT_*`. Second reading: agrees.
6. `.claude/skills/intent/SKILL.md` §4 steps 1-4 — B1, B2, B5, B7, B10, B12 sentences in place. Second reading: agrees, with one objection: step 4's catch-all "fails → report the unclaimed sentence and stop" also covers claim's refusals (B6's non-record commits, B8, past claiming), so the person never sees what to fix (F20). The reviewer also found the `whoami` sentence placed after the step that writes the folder (F13).

## Passes
| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent, spec and plan match | findings (F16, F19, F21) |
| 2 | Tests prove the rule (mutants) | findings (F14, F17, F18) |
| 3 | No git outside a sandbox in tests | pass (F3 fixed, checked by grep) |
| 4 | No force, lease, `+` refspec, other ref | pass (push code unchanged in the rework) |
| 5 | Docs and skills | findings (F13, F20); F9 fixed |
| 6 | Lint cap, sizes | pass (17 of 17) |
| 7 | Merges cleanly with main | pass (`git merge-tree --write-tree main HEAD` clean, `aabcf28`) |

## Type check
```
type-check: FAIL (intent 111, feature)
  error: A live check is owed and not recorded. Do the steps in intents/111-intent-ids-claimed-on-main/review.md → ## Live check, then set live_checked: <stamp> in intents/111-intent-ids-claimed-on-main/metadata.yml.
  note:  25 file(s), 1421 line(s) changed outside intents/.
```
The FAIL is only the owed live check, the owner's to clear.

## Round-1 findings
| Finding | Round 2 |
| --- | --- |
| F10 (HIGH) | fixed and proved (F10b killed) |
| F1 | fixed (M26 killed) |
| F2 | fixed (M7, M8, M10, M11 killed) |
| F3 | fixed |
| F4 | fixed in substance; see F13 |
| F5 | fixed (M33 killed) |
| F6 | fixed (M18 killed) |
| F7 | fixed (M29 killed) |
| F8 | code fixed, test weak; see F14 |
| F9 | fixed |
| F11 | fixed; the last line not pinned, see F17 |
| F12 | fixed (N1 killed) |
| empty-origin LOW | left (the spec does not cover it); acceptable |

## Findings
- **MEDIUM F19** `scripts/claim.mjs:106` — `pastClaimingFor` lists `refs/heads` only. Plan subtask 3 says the check covers "a local or remote branch or worktree", and its B9 Tests row names "a branch `feat/111-x` (local or `origin/`)". Once §112 pushes intent branches, a draft whose own branch is on origin could still be renumbered. Counting every `origin/` branch with the id would be wrong: the other computer's `origin/feat/<id>-<their slug>` is what the renumber steps away from. Found by the second reading. Needs decision:
  - a) count an `origin/` intent branch only when its id is `cid` and its slug is this draft's slug (`remoteIntentBranches(root)` filtered by both), with a test; the plan's "remote branch" is read as "this draft's own branch on origin".
  - b) leave it local-only until §112 lands, and record it in `## Not checked`.
  - Recommend a: it is what the plan's own example (`feat/111-x`, local or `origin/`) means, and §112 is due to land.
- **LOW F14** `scripts/claim.test.mjs:396-417` — the F8 test uses a `pre-rebase` hook, which stops git before any rebase state exists; N2 (delete `tryGit('rebase', '--abort')`) survives. The reviewer showed that a `reference-transaction` hook declining, once, the `prepared` transaction on `refs/heads/main` stops the rebase mid-way (`.git/rebase-merge` present) and that the unchanged test then kills N2. Needs rework: use that hook, remove it before the second claim, correct the Progress sentence. Must kill N2.
- **LOW F17** `scripts/claim.mjs:215` — N4 (`n < TRIES ?` → `true ?`, printing "try 4 of 3") survives; the gave-up test asserts only `try 3 of 3`. Needs rework: in "stops after 3 rejected tries", expect `no tries left` and not `try 4 of 3`. Must kill N4.
- **LOW F18** `scripts/claim.mjs:189-193` — N5 (the outer `fail(...)` replaced by `throw e`) survives: an uncaught throw also exits 1. Needs rework: in the F8 test expect `is unclaimed: the other computer may take the same id` in stderr and no stack frame (`/\n\s+at /`). Must kill N5.
- **LOW F13** `.claude/skills/intent/SKILL.md:82-84` — "run `npm run whoami` before you write the folder" sits in step 3, after step 2 creates `intent.md` (B5: "stops before writing the folder"). Needs rework: move the sentence to the top of §4; step 3 keeps "Set `holder:` to the `whoami` result".
- **LOW F20** `.claude/skills/intent/SKILL.md` §4 step 4 — the catch-all "fails → report the unclaimed sentence and stop" swallows claim's refusals, which B6 requires to name the commits (and B8, past claiming). Found by the second reading. Needs rework: "If claim refuses or fails, report its own output, then the unclaimed sentence."
- **LOW F21** `scripts/claim-lib.mjs:94-95` (`rejectedText`, used at `claim.mjs:214`) — on a non-race rejection the text says "Nothing was renumbered or rewritten", which is false when the same run already renumbered or rebased onto `origin/main`. B10 means the rejection rewrites nothing. Found by both readings. Needs rework: "This rejection renumbered or rewrote nothing" (or print the sentence only when nothing was renumbered or rebased).
- **LOW F16** `intents/111-intent-ids-claimed-on-main/plan.md`, round-2 Progress "Mutants" bullet — says both F10 mutants are killed; F10a (`pastClaimingFor(..., id)`) survives the full suite (reviewer and coordinator, 2387 passed). Needs rework: correct the sentence (F10a survives, near-equivalent: F15).
- **LOW F15** `scripts/claim.mjs:106-107` — F10a is near-equivalent: after a renumber `cid` is the id `nextIdNow` picked, which already skips any id on a local branch. Worth a look; no action proposed.

## Not checked
- A real `github.com` fetch and push: GitHub's rejection text, credentials with `GIT_TERMINAL_PROMPT=0`, the auto-mode check on an agent's push (unchanged from round 1).
- `--next-id` against the real `origin`.
- On Windows the sandbox guard compares `realpathSync` (not `.native`) on both sides; an 8.3 short tmpdir is assumed to resolve alike.
- No e2e: no e2e path changed.

## Live check
- owed: rule 3 — Not checked holds runtime behaviour only a live run shows (a real push to GitHub). Steps as round 1's, run after the rework.
- steps:
  1. [owner only — pushes to the public repo's `main` with your credentials; a claimed folder stays on `main` for good (B14)] In `C:/Users/eric/src/heraklios` on `main`: check `git diff --name-only origin/main main` lists only `intents/` paths; `node C:/Users/eric/src/heraklios-wt/111-intent-ids-claimed-on-main/scripts/queue.mjs --next-id` prints one number `n` (stderr empty when online); write a real draft `intents/<n>-<slug>/` (status `draft`, gates empty, `holder: eric@new-lenovo`); `node …/scripts/claim.mjs <n>` — you should see `committed intents/<n>-…`, `§<n> claimed on origin/main.` and a `pushed:` list, with no credential prompt hang; `git log -1 --format=%s origin/main` is `§<n>: intent drafted (by /intent; claimed by eric@new-lenovo <stamp>)`; `node …/scripts/claim.mjs <n> --status` prints `claimed (on origin/main as last fetched)`.
  2. [owner only — needs the second computer] AC7: on old-lenovo, `npm run queue -- --next-id` prints `n+1`.

## Mutants
| Mutant | Target | Result | Killed by |
| --- | --- | --- | --- |
| F10a | `claim.mjs:183`: `pastClaimingFor(..., id)` | **survives** | none; near-equivalent (F15, F16) |
| N2 | `claim.mjs:148`: delete `rebase --abort` | **survives** | none (F14) |
| N4 | `claim.mjs:215`: `true ?` | **survives** | none (F17) |
| N5 | `claim.mjs:192`: `throw e` for `fail(...)` | **survives** | none (F18) |
| N6 | `claim.mjs:51`: `ownDir` without the tracked lookup | survives | judged equivalent (a tracked folder is also on disk) |
| N7 | `claim.mjs:51`: `ownDir` without the disk fallback | survives | judged equivalent |
| F10b | `claim.mjs:190`: `renumberCommit(claim, id, …)` | killed | "a second renumber rewrites from the id it holds: 7 to 8 to 9…" |
| M26 | `claim.mjs:57`: old `some(startsWith)` | killed | "--status says unclaimed when the other computer took the id under another slug (B12)" |
| M7 | `claim.mjs:106`: branches → none | killed | "…past claiming…: a local branch carrying the id" |
| M8 | `claim.mjs:107`: worktrees → none | killed | "…: a worktree carrying the id" |
| M10 | `claim.mjs:109`: `laterCommitsTouching: []` | killed | "…: a later unpushed commit touching the folder" |
| M11 | `claim.mjs:184`: `if (false) fail(` | killed (5) | the five past-claiming cases |
| M18 | `queue-io.mjs:74`: `originTexts: []` | killed | "counts origin's plan-history.md, which only origin has (B1)" |
| M18b | `queue-io.mjs:74`: drop origin `plan-history.md` only | killed | same |
| M29 | `claim.mjs:178`: drop `if (claim.problem) fail(...)` | killed | "refuses a claim commit that also adds a file in another intents/ folder (F7)" |
| M33 | `claim.mjs:187`: `String(Number(currentId) + 1)` | killed | "the renumber target is the next free id, not the old id plus one (F5)" |
| N1 | `claim.mjs:105`: `files = [...tracked]` | killed | "…: an untracked spec.md" |
| N3 | `claim.mjs:215`: `try ${n} of` | killed (3) | "race: B is rejected…", "stops after 3 rejected tries…", the 7-8-9 test |

## Verified myself vs. taken on trust
- **Reviewer:** HEAD d7b7daf; `npm run verify` exit 0 — 154 files, 2387 passed, 2 skipped, lint 17 (cap 17); `npm run check:intent` FAIL only on the owed live check, 25 files, 1421 lines; `git merge-tree --write-tree main HEAD` clean against d609f41; `npm run sdlc:scan -- --sample-due auto --exclude 111`: nth = 52, sampled: no; 18 mutants on the full suite (table), restored by copy, `git status --short` clean; the F8 `reference-transaction` probe in a temporary untracked test file, deleted afterwards, and reproduced in a scratch repo on git 2.47.0.windows.1.
- **Coordinator, re-run** `npm run verify`: exit 0, 154 files, 2387 passed, 2 skipped (2389); lint 17 warnings. Matches.
- **Coordinator, re-run** `npm run check:intent`: FAIL only on the owed live check, 25 files, 1421 lines. Matches.
- **Coordinator, re-run** 13 mutants on the full suite, restored by copy, `git status --short` clean: F10a, N2, N4, N5 survive (2387 passed each); F10b, M26, M7, M8, M10, M29, M33, M18 killed by one test each, M11 by five — the same tests as the reviewer's. Matches the reviewer. It does not match the implementer's Progress entry, which says F10a is killed: that is F16, found by the review, not a new mismatch.
- **Coordinator** the second reading (a fresh reviewer given the hunks above, the spec and the plan, reading `git show d7b7daf:`): agrees on hunks 2-5; objections on hunk 1 (F19) and hunk 6 (F20); the `rejectedText` wording (F21).
- **Taken on trust:** round 1's verification of the code the rework did not change (push guard, `main-sync`, `claim-lib`); the behaviour against the real remote.

---

# Round 1 (history) — Drafting an intent claims its id on main, so two computers never draft the same id

- verdict: rework
- tier: reviewed
- reviewed-commit: ba14810
- round: 1
- sampled: no
- run: auto
- live-check: owed
- diff-read: not-needed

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
