<!-- generated-by: heraklios/review@0.4.0 -->
# §113 review, round 2 — Delivery copes with main moving on the other computer, and the shared counts stay right

**What changed.** The rework of round 1 and the merge of `main`: a resumed push now re-runs the full re-check before it pushes (F1 a); the merge took §112's helper homes, so sessions fetches by default (F3 a); new tests kill all five round-1 survivors.

**Verdict.** rework — F1 is closed and no path pushes an unverified `main`; still open: a regression from the merge (sessions counts "behind" before it fetches, F11) and three surviving mutants (F12, F14).

**You.** Nothing now: all of it is mechanical. The implementer reworks, then round 3, the last of the run, runs.

verdict: rework
tier: reviewed
reviewed-commit: 80d9f8b
round: 2
sampled: no
run: auto
live-check: owed
diff-read: not-needed

## Findings

**F11 · MEDIUM** `scripts/sessions.mjs:39` — the merge resolution (0b5dcec) computes `const base = behindBase(root)` before §112's fetch at `:42`; before the merge it came after §113's own fetch. The run that fetches the other computer's delivery prints `origin/main moved: +N` while every row's behind count is still taken against `main` (`-0`, no `Behind main …` line). Breaks B13 and B14 on exactly the run where the move is new. Reproduced by the reviewer in a two-clone sandbox; found independently by the second reading. The test "counts a branch behind against origin/main…" (`scripts/deliver-sync.test.mjs:626-635`) fetches by itself at `:631`, which hides the order.
Needs rework: move `:39` below the fetch (beside `mainBehindOrigin`); delete the explicit fetch at `deliver-sync.test.mjs:631`, so the case fails on the old order.

**F12 · LOW** `scripts/main-sync.mjs:293, 307-311` — R1 (`recheckBeforeResume` passes `null` as the lock base) and R2 (the lock condition → `true`) survive: no test reaches the `LOCK_CHANGED` line on a resumed red re-check, and none checks its absence when the lock did not change.
Needs rework: in "a resumed push re-checks first" (`deliver-sync.test.mjs:561`), assert neither run prints `package-lock.json changed on the other computer` (R2); a resumed case whose race commit changes `package-lock.json`, re-check red, re-run still red, expecting the line (R1).

**F13 · LOW** `scripts/main-sync.mjs:307-311` — the resumed lock base `merge-base origin/main <branch tip>` is safe but over-reports: it counts the intent's own lock change and any lock change on `main` since the branch forked, so a red stop can blame "the other computer" wrongly (second reading too). G1 a's "after the merge" points at `main` before B11's first merge, which is this delivery's bookkeeping commit.
Worth a look: use the bookkeeping commit (`git log -1 --format=%H --grep=^§<id>: merged main`) as the base, so the resumed check equals `mergeOriginAndRecheck`'s.

**F14 · LOW** `scripts/sdlc-scan.mjs:71` — M21 survives: replacing the `origin/main` read with `null` passes all 2537 tests; only the pure `unionReviews`/`sampleDueCommand` are tested.
Needs rework: in the two-clone sandbox, clone b delivers two auto-run reviews and clone a fetches without merging; `node scripts/sdlc-scan.mjs --sample-due auto --exclude <id>` in a prints `sampled: yes`.

**F15 · LOW** `scripts/deliver-sync.test.mjs` — the cases share clones a and b and restore state only at their end (`:419`, `:464`, `:585`); under M17 one line failed 12 cases, 11 unrelated.
Worth a look: `try/finally` for the restoring lines, or a `beforeEach` reset.

**F16 · LOW** `.claude/skills/deliver/SKILL.md:71-72` and `.claude/skills/grid/SKILL.md:70-72` — "a conflict while merging `origin/main` … is aborted and names the paths" leaves out B6 (a shared-counts-only conflict is resolved) and the commands `conflictStop` gives, which are main-checkout commands beside "Never run those commands from the main checkout" (second reading); the grid skill's remedy `git merge --ff-only origin/main` fails on a diverged `main` (second reading).
Worth a look: "…is resolved when it is only the shared counts (B6); otherwise it is aborted and names the paths and the commands to run in the main checkout; relay them"; and for a diverged `main`, "the next delivery carries it (B3), or `git rebase origin/main` of the unpushed local commits".

Not a finding (second reading): on a resume where `origin/main` did not move, a re-check edit is committed as `shared counts re-checked after origin/main moved`, a subject that is then untrue; and `runVerify` checks the main checkout's working tree, not the `main` ref (older than §113).

## The change

- `scripts/main-sync.mjs` — `recheckMain` (verify, the budget, `sharedCountEdits`, the re-check commit, `LOCK_CHANGED` on red) and `recheckBeforeResume`; `mergeOriginAndRecheck` calls `recheckMain`; `--no-autostash` on the fast-forward and the rebase, `--no-update-refs` on the rebase; a `review.md` without `sampled:` left alone (F1 a, F8, F10).
- `scripts/deliver.mjs` `afterMerge` — a bookkept, unpushed delivery runs `recheckBeforeResume` before `pushWithRetry` and reports `re-checked before the resumed push` (F1 a).
- `scripts/deliver-lib.mjs` — imports `LIMIT` (F4).
- `scripts/deliver-sync.test.mjs` — six new cases, the race seams, the count of `Merge origin/main` commits, a 60 s `beforeAll` (F1, F2, F9, F10).
- Docs: `REVIEW-POLICY.md`'s §113 block, the deliver, grid and sessions skills (F6, F7); the plan's Progress (F5).
- The merge 0b5dcec (F3 a): §112's homes for `Stop`, `gitOk`, `errText` and `fetchOrigin` (which gains an additive `detail` field); `--fetch` and `fetchForSessions` removed; `checkStart` runs `syncMain`, then `remoteStartProblem`; both sides' session and orchestrator fields.

## Read before approving

1. `REVIEW-POLICY.md:269-276` — the carry's lock stop. Second reading: agrees.
2. `REVIEW-POLICY.md:294-303` — a red verify after merging `origin/main` pushes nothing; a resumed, bookkept `main` re-checks before it pushes. Second reading: agrees.
3. `.claude/skills/deliver/SKILL.md:62-78` (the merge resolution and the rework's lines 69-76). Second reading: agrees; a LOW wording gap (F16).
4. `.claude/skills/sessions/SKILL.md:35`, `:43-44` — "no committed attest or escalate review"; sessions fetches by default. Second reading: agrees.
5. `.claude/skills/grid/SKILL.md:70-72` — stop when `origin/main` has commits `main` lacks. Second reading: agrees; the remedy misses a diverged `main` (F16).
6. `scripts/deliver.mjs:292-308` with `scripts/main-sync.mjs:282-321` — the fix for round 1's HIGH. Second reading: agrees; traced every path to `pushMain` (fresh, resumed, lost race, conflict, third loss) and found none that pushes a `main` not verified green in the same process.
7. `scripts/sessions.mjs:35-45` (the merge resolution). Second reading: objection, the behind base is computed before the fetch (F11).

## Live check

owed by rule 3 (AC11's orchestrator line, untouched by the rework). In a disposable folder: `git clone --bare <main checkout> origin.git`, then `git clone origin.git A` and `git clone origin.git B`; in each, `npm ci`, `git config heraklios.computer <label>`, a `maintainers.yml` entry and a test intent with an escalate `review.md`. Never the real `saves/`, never a Claude session.
1. [agent] In B, `HERAKLIOS_SHIP_VERIFY='node -e "process.exit(0)"' node scripts/deliver.mjs <id>`. In A, with a spawned worktree, `node scripts/sessions.mjs` (fetches by default): first line `origin/main moved: +N (§<id> delivered by <handle>@<computer>), fetched 0s ago — …`; after F11, the worktree row already shows `-N` and a `Behind main …` line on this first run. Then push one more commit from B; in A, `node scripts/sessions.mjs --no-fetch` leaves `git rev-parse origin/main` unchanged.
2. [agent, owner judges] In A, `npm run orchestrator -- --port 5399`: the same line above the Worktrees table, gone after `git merge --ff-only origin/main` and a refresh; a screenshot of each. Press no gate, Auto, Implementer or Review button.
3. [owner only — this machine's credential helper and the real origin] On the next real delivery, `npm run deliver` pushes without a prompt (`GIT_TERMINAL_PROMPT=0`), and the report shows the sync and ratchet lines.

## Not checked

- The orchestrator page line (the live check); a real push to GitHub and the 15 s fetch cap against the real origin.
- The eslint summary format in real `npm run verify` output (it matched the parser this run).
- The sampling forecast without a fetch (`origin/main` as last fetched).
- Mutant R5 (merge-base against `main` instead of `origin/main`): not run; it would survive like R1.
- §123's semantic interaction with B14; only its textual conflicts were seen.
- An `ahead` `main` holding another intent's red-stopped, unpushed merge: the next delivery verifies the combined tree before pushing, but the first delivery's `sampled:` is never re-checked (outside the spec).
- `git` older than 2.38 with `--no-update-refs` (reasoned: the rebase fails, is aborted, and stops).

## Earlier rounds

- r1: rework — F1 HIGH decided a and F3 decided a (eric@new-lenovo, "113 F1 a F3 a"), both fixed (F3 a in the merge 0b5dcec, which brought F11); F2's five survivors killed; F4-F10 fixed.

---
Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | finding: F11 (B13, B14); F1 a matches the amendment |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | not applicable (tooling) |
| 4 | Tests prove the rule | findings: F12, F14, F15; 12 mutants, 9 killed, 3 survived |
| 5 | Boundary and conventions | pass (F4 fixed) |
| 6 | Numbers in prose | pass (F5's counts reproduced) |
| 7 | Documentation | finding: F16; F6, F7 fixed |
| 8 | Guardrails and hygiene | pass (lint 17, cap 17; `deliver.mjs` 369 lines, `main-sync.mjs` 363, `main-sync-lib.mjs` 284) |
| 9 | Footguns | pass (F8's flags; no force; `--prune` on the start fetch drops only stale remote-tracking refs) |
| 10 | Architecture | pass |

## Type check

```
type-check: FAIL (intent 113, feature)
  error: A live check is owed and not recorded. Do the steps in intents/113-delivery-with-a-moving-main/review.md → ## Live check …
  note:  28 file(s), 2094 line(s) changed outside intents/.
```

The only error is the owed live check, the owner's gate.

## Mutants

| Mutant | Result |
| --- | --- |
| M21 `sdlc-scan.mjs:71` remote reviews → `null` | survived (F14) |
| R1 `main-sync.mjs:310` resumed lock base → `null` | survived (F12) |
| R2 `main-sync.mjs:293` lock condition → `true` | survived (F12) |
| M7 `main-sync.mjs:340` `>=` → `>` | killed by deliver-sync "three lost races stop at push, and a re-run resumes and pushes (B11)" |
| M16 `main-sync.mjs:121` carry lock check off | killed by deliver-sync "a carry stops at start with the npm ci line … (G1 a, B3)" |
| M17 `main-sync.mjs:183` `every` → `some` | killed by deliver-sync "a conflict on the cap AND another file aborts…" (12 failed, cascade: F15) |
| M18 `main-sync.mjs:293` lock line off | killed by deliver-sync "a race whose pushed commit changes package-lock.json and a red re-verify…" |
| M24 `main-sync.mjs:297` re-check commit off | killed by deliver-sync "a race that lowers the cap elsewhere is re-checked…" |
| F1 `deliver.mjs:306` `recheckBeforeResume` call off | killed by deliver-sync "a resumed push re-checks first…" |
| M23 `check-intent.mjs:176` shared errors dropped | killed by check-intent "fails a branch that raises the lint cap…" |
| R3 `main-sync.mjs:291` re-check skips verify | killed (4 deliver-sync cases) |
| R4 `main-sync.mjs:257` `sampled:` guard off | killed by deliver-sync "a review.md with no sampled: line is nothing to change (F10)" |

## Verified myself vs. taken on trust

- **Reviewer:** HEAD 80d9f8b; read `git diff 0b5dcec..HEAD`, `git show --remerge-diff 0b5dcec`, the whole of `main-sync.mjs`, `sessions.mjs` and `deliver.mjs:60-370`; `npm run verify` exit 0, 165 files, 2537 passed, 2 skipped, lint 17; `check:intent` FAIL on the owed live check only (28 files, 2094 lines); 12 mutants on the full suite, restored by copy, `git status --short` clean; F11 reproduced in a two-clone sandbox; every path to `origin` hand-traced; `git merge-tree --write-tree main HEAD` clean, 0 behind; overlaps: §111 add/add in `main-sync-lib.mjs`, `main-sync-lib.test.mjs`, `main-sync.mjs`; §123 in the deliver skill, `check-intent.mjs`, `scan-lib.test.mjs`; §125 none; `--sample-due auto --exclude 113` nth 54, sampled: yes (a forecast; not applicable to a rework).
- **Second reading:** the seven hunks above at 80d9f8b, given only the spec and plan; found F11 independently and F16's two gaps.
- **Coordinator, re-run:** `npm run verify` exit 0, 2537 passed, 2 skipped, 17 warnings; `npm run check:intent` FAIL on the owed live check only (28 files, 2094 lines); M21, R1, R2, M7, M16, M17, M18, M24 and F1's on the full suite, with the reviewer's results and killing tests (M21, R1, R2 survive at 2537 passed; M17 fails 12). A first run was stopped by the system for low memory during M21; `sdlc-scan.mjs` was restored from its backup after checking it against HEAD, and the mutants re-ran in batches. `git status --short` clean. Matches the reviewer.
- **Taken on trust:** the implementer's claim that each mutant also fails its own test alone (run here on the full suite only).
