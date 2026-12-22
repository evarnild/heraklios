<!-- generated-by: heraklios/review@0.4.0 -->
# §113 review, round 3 — Delivery copes with main moving on the other computer, and the shared counts stay right

**What changed.** Round 2's rework: `sessions` takes its behind base after it fetches (F11); a resumed push checks `package-lock.json` against this delivery's bookkeeping commit (F13); new tests kill R1, R2 and M21; a top-level `afterEach` resets the shared clones; the deliver and grid skills reworded.

**Verdict.** escalate — the reviewer's verdict was escalate (13 mutants, all killed; nothing pushes an unverified `main`); the second reading's F3, the one rework, is fixed by hand after round 3 (see `## Decisions applied after round 3`), so nothing needs rework. Reviewed tier: read `## Read before approving`, then approve.

**You.** After KonMari, the live check (still owed): read its result and do its owner-only step, then `live check approved, /deliver 113`.

verdict: escalate
tier: reviewed
reviewed-commit: 280f7ee
round: 3
sampled: no
run: auto
live-check: owed
diff-read: not-needed

## Findings

**F3 · LOW** `.claude/skills/grid/SKILL.md:74` (second reading) — the advice for a diverged `main`, "the next delivery carries it (B3), or `git rebase origin/main` of the unpushed local commits", leaves out B3's refusal: when `origin/main..main` holds a merge commit (a delivery whose push failed), the next delivery stops at `start` and points at `npm run deliver -- <that id>`; and a plain `git rebase origin/main` would flatten that unpushed delivery merge, which B3 and B11 ("never rewritten") exist to prevent.
Fixed by hand (db74ef1, f3d0fce), see below. Was: Needs rework: "for a diverged `main`, the next delivery carries it (B3); if `origin/main..main` holds a merge commit (a delivery whose push failed), first finish it with `npm run deliver -- <that id>`"; drop the raw `git rebase origin/main`, or limit it to local commits that are all non-merges.

**F1 · LOW** `scripts/deliver-sync.test.mjs:96-101` (`reset`) with the `afterEach` at `:169-178` — round 2's F15 is not closed: `reset` runs `git checkout -q main` before `git reset --hard`, which fails on a conflicted merge, so under M17 16 cases fail (15 unrelated), not 12. It hides no mutant and changes nothing a passing run asserts (O3 shows the cap restore is load-bearing).
Worth a look: in `reset`, `git reset -q --hard` (and `git rebase --abort`, failure ignored) before `checkout -q main`.

**F2 · LOW** `scripts/main-sync.mjs:310` — `--grep=^§<id>: merged (` follows the user's `grep.patternType`: with `extended` or `perl`, git exits 128, the lock base is null, and a resumed red stop drops the `npm ci` line (safe: only the hint is lost; this machine has no such setting).
Worth a look: `--basic-regexp`, or `[(]`.

## The change

- `scripts/sessions.mjs:47` — `behindBase(root)` below `fetchOrigin`, beside `mainIsBehindOrigin` (F11).
- `scripts/main-sync.mjs:309-312` — `recheckBeforeResume` takes `git log -1 --grep=^§<id>: merged ( HEAD` as the lock base, null when none (F13).
- `scripts/deliver-sync.test.mjs` — a top-level `afterEach` (origin url, race marker, `reset` of both clones, cap at 17) replacing four inline restores (F15); R2's absence asserts; two resumed cases (R1; the intent's own lock change, F13); a `--sample-due` describe against a fetched, unmerged `origin/main` (M21, F14); the explicit fetch dropped from the sessions behind case (F11).
- `.claude/skills/deliver/SKILL.md:72-74`, `.claude/skills/grid/SKILL.md:73-74` — wording (F16).
- `plan.md` Progress; `metadata.yml` `auto_round: 3`.

## Read before approving

1. `scripts/sessions.mjs:39-47` (F11) — the base computed after the fetch, so the run that first sees the other computer's delivery counts against `origin/main`. Second reading: agrees.
2. `scripts/main-sync.mjs:309-312` (F13) — the bookkeeping commit as the lock base: the `main` verified green before any `Merge origin/main`, `mergeOriginAndRecheck`'s `before` on the first retry. Second reading: agrees (checked the pattern on `main`'s `§112: merged (b9e69d8)`).
3. `.claude/skills/deliver/SKILL.md:72-74` (F16) — a conflict while merging `origin/main` is resolved when it is only the shared counts (B6), else aborted with the paths and the main-checkout commands. Second reading: agrees.
4. `.claude/skills/grid/SKILL.md:73-74` (F16) — `--ff-only` when `main` is only behind; a diverged `main` carried (B3) or rebased. Second reading: objection (F3).

## Live check

owed by rule 3 (AC11's orchestrator line; untouched by the rework; no `src/` path, so no e2e scenario stands in). In a disposable folder: `git clone --bare <main checkout> origin.git`, then `git clone origin.git A` and `git clone origin.git B`; in each, `npm ci`, `git config heraklios.computer <label>`, a `maintainers.yml` entry and a test intent with an escalate `review.md`. Never the real `saves/`, never a Claude session.
1. [agent] In B, `HERAKLIOS_SHIP_VERIFY='node -e "process.exit(0)"' node scripts/deliver.mjs <id>`. In A, with a spawned worktree, `node scripts/sessions.mjs` (fetches by default): first line `origin/main moved: +N (§<id> delivered by <handle>@<computer>), fetched 0s ago — …`, and on this first run the worktree row already shows `-N` and a `Behind main …` line (F11). Push one more commit from B; in A, `node scripts/sessions.mjs --no-fetch` leaves `git rev-parse origin/main` unchanged.
2. [agent, owner judges] In A, `npm run orchestrator -- --port 5399`: the same line above the Worktrees table, gone after `git merge --ff-only origin/main` and a refresh; a screenshot of each. Press no gate, Auto, Implementer or Review button.
3. [owner only — this machine's credential helper and the real origin] On the next real delivery, `npm run deliver` pushes without a prompt (`GIT_TERMINAL_PROMPT=0`), and the report shows the sync and ratchet lines.

result: pass pending owner (round 3, commit b57b1d1, after KonMari; a fresh `heraklios-live-checker` in two disposable clones of a bare origin made from that commit)
- 1 [agent]: pass — B's delivery merged §990, bookkept and pushed; A's first `sessions` run printed `origin/main moved: +4 (§990 delivered by tester@clone-b), fetched 0s ago — …`, the row `+2/-4` and `Behind main, reviewed (deliver merges it as is; do not rebase): §991 (-4)`; `--no-fetch` left `origin/main` unchanged. **Coordinator, re-run** in the same sandbox: a fetch moved `origin/main` 9b8b6bb → 087870e with `origin/main moved: +1 …` and the Behind line at `-6`; `--no-fetch` after a further push left it at 087870e. Agrees.
- 2 [agent, owner judges]: recorded — the moved line between the Worktrees heading and its table (and `/api/state.originMainLine`), gone after `git merge --ff-only origin/main` and a reload; two screenshots.
- 3 [owner only]: not done.
- Page: https://claude.ai/artifact/Dje2DBKLAdqJXL7c4qAcS3 (private). Copy: `live-check/result.md`, `live-check/step-2a-orchestrator-moved.png`, `live-check/step-2b-orchestrator-after-ff.png`.
- Seen, outside the steps: after the fast-forward, "Waiting on you" (CLI and page) lists `§991 · behind main by 5 · say: rebase 991` under the Behind line's "do not rebase" for the same reviewed branch: opposite advice (the inbox's `rebase <id>` is §115's; §123 changes it to an update by merge). B's first delivery stopped at `remove` because the checker never pushed the test branch; after `push-branch` the re-run resumed (a setup artefact).

## Not checked

- The orchestrator page line (the live check); a real push to GitHub and the 15 s fetch cap against the real origin.
- A rebase left in progress in the sandbox (`reset` would not clear `.git/rebase-merge` either; reasoned).
- §123's semantic interaction with B14; only its textual conflicts were seen.
- `git` older than 2.38 with `--no-update-refs`.

## Decisions applied after round 3 (db74ef1, f3d0fce)

- The owner: "113 F3 by hand" (answered "yes"). db74ef1 rewords `.claude/skills/grid/SKILL.md` §5 (version 0.1.3): for a diverged `main`, the next delivery carries it (B3); a merge commit in `origin/main..main` is finished with `npm run deliver -- <that id>`, never rebased.
- A fresh reviewer read db74ef1 against spec B3 and B17 and the code (`deliverSyncPlan`, `syncMain`, deliver's resume path): every claim true, three objections. O1 MEDIUM, decision: with the rebase advice gone, a diverged `main` holding only non-merge commits (a holder record, a grid edit) has no route while nothing is ready to deliver. O2 LOW: not every merge commit is a delivery; the code's own stop says to look at it with `git log origin/main..main`. O3 LOW: the test did not pin the "never rebase it" warning.
- The owner: "113 O1 a". f3d0fce: the merge case reads as the code's stop does (normally an unfinished delivery, `npm run deliver -- <that id>` finishes it, otherwise `git log origin/main..main` first; never `git rebase origin/main` it); when every commit in `origin/main..main` is a non-merge commit, `git rebase origin/main` of them is the safe route. Four assertions in `scripts/main-sync-lib.test.mjs`.
- **Coordinator, re-run** at 280f7ee: `npm run verify` exit 0, 165 files, 2540 passed, 2 skipped, 17 warnings; `check:intent` FAIL only on the live check, 28 files, 2182 lines. Deleting ", which would flatten that merge" from the skill fails the `/grid` doc test (1 failed, 31 passed); restored by copy, status clean.
- F1 and F2 stay "Worth a look".

## Earlier rounds

- r2: rework — F11, F12, F13, F14, F16 fixed; F15 only in part (r3 F1).
- r1: rework — F1 decided a and F3 decided a (eric@new-lenovo, "113 F1 a F3 a"), both fixed; F2's five survivors killed; F4-F10 fixed.

---
Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass (F11 restores B13, B14; F13 matches G1 a) |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | not applicable (tooling) |
| 4 | Tests prove the rule | pass with F1; 13 mutants, all killed |
| 5 | Boundary and conventions | pass |
| 6 | Numbers in prose | pass (Progress's 165 files, 2540 passed, 2 skipped, lint 17, 28 files, 2171 lines reproduced) |
| 7 | Documentation | finding: F3 (second reading) |
| 8 | Guardrails and hygiene | pass (lint 17, cap 17; `main-sync.mjs` 364 lines, `sessions.mjs` 124) |
| 9 | Footguns | finding: F2; no force |
| 10 | Architecture | pass |

## Type check

```
type-check: FAIL (intent 113, feature)
  error: A live check is owed and not recorded. Do the steps in intents/113-delivery-with-a-moving-main/review.md → ## Live check, then set live_checked: <stamp> …
  note:  28 file(s), 2171 line(s) changed outside intents/.
```

The only error is the owed live check, the owner's gate.

## Mutants

| Mutant | Result |
| --- | --- |
| F11 `sessions.mjs:47` base before the fetch | killed by deliver-sync "counts a branch behind against origin/main and splits reviewed from unreviewed" |
| R1 `main-sync.mjs:311` resumed lock base → `null` | killed by deliver-sync "a resumed push that is still red names the npm ci line … (R1, F13)" |
| R2 `main-sync.mjs:293` lock condition → `true` | killed by deliver-sync "a resumed push re-checks first …" and "a resumed red re-check does not blame the other computer … (F13)" |
| M21 `sdlc-scan.mjs:71` remote reviews → `null` | killed by deliver-sync "a fetched, unmerged delivery from the other computer counts … (M21)" |
| M7 `main-sync.mjs:341` `>=` → `>` | killed by "three lost races stop at push, and a re-run resumes and pushes (B11)" |
| M16 `main-sync.mjs:121` carry lock check off | killed by "a carry stops at start with the npm ci line … (G1 a, B3)" |
| M17 `main-sync.mjs:183` `every` → `some` | killed by "a conflict on the cap AND another file aborts …" (16 failed, cascade: F1) |
| M18 `main-sync.mjs:293` lock line off | killed by "a race whose pushed commit changes package-lock.json …" and the R1 case |
| M24 `main-sync.mjs:297` re-check commit off | killed by "a race that lowers the cap elsewhere is re-checked …" |
| F1 `deliver.mjs:306` `recheckBeforeResume` call off | killed by "a resumed push re-checks first …" and both new resumed cases |
| O1 back to round 2's merge-base lock base | killed by "a resumed red re-check does not blame the other computer …" |
| O2 grep against `origin/main` instead of `HEAD` | killed by the R1 case |
| O3 the `afterEach` cap restore off | killed by "the bookkeeping commit holds exactly metadata.yml … (AC7)" |

## Verified myself vs. taken on trust

- **Reviewer:** HEAD 46d0ea0, 0 behind `main`, 19 ahead; read `git diff 80d9f8b..HEAD` and the code it relies on; `npm run verify` exit 0, 165 files, 2540 passed, 2 skipped, lint 17; `check:intent` FAIL on the owed live check only (28 files, 2171 lines); 13 mutants on the full suite, restored by copy, `git status --short` clean; the grep probed under `grep.patternType=extended` and `perl`; the `reset` failure reproduced on a mid-merge repo; `git merge-tree --write-tree main HEAD` clean; overlaps: §111 add/add in `main-sync-lib.mjs`, `main-sync-lib.test.mjs`, `main-sync.mjs`; §123 in the deliver skill, `check-intent.mjs`, `scan-lib.test.mjs`; §125 clean; `--sample-due auto --exclude 113` nth 54, sampled: yes (a forecast; the verdict is now rework).
- **Second reading:** the four hunks above at 46d0ea0, given only the spec and plan; three agree, one objection (F3).
- **Coordinator, re-run:** `npm run verify` exit 0, 165 files, 2540 passed, 2 skipped, 17 warnings; `npm run check:intent` FAIL on the owed live check only (28 files, 2171 lines); F11, R1, R2 and M21 on the full suite: killed, with the reviewer's tests and counts (1, 1, 2, 1 failed). A first run was stopped by the system for low memory during F11; `sessions.mjs` was restored from its backup after checking it against HEAD, and the four re-ran in two batches. `git status --short` clean. Matches the reviewer.
- **Taken on trust:** that each mutant also fails its own test alone (full suite only).

## KonMari check

`konmari.md`: outcome kept, base bf1ecd9; tidied cb1c092 (`commitEdits` calls `commitPaths` from `session-io.mjs`), 2db777b (one `textsOnRef` for `measureRef` and `reviewsOnRef`), 63e0798 (a dead `paths.length &&` in `onMergeConflict`), 575a0c1 (`export const ageText`), 40db26d (a comment's capital); record 0939c4a. Proposed, not done: one writer for `scripts/size-baseline.json` (three places write it, two keep line endings, `size:baseline --write` writes LF), best after §111 and §113 merge. The record says "four" `rev-parse --verify -q origin/main` probes; there are three (not amended: history is not rewritten).

- **Coordinator, re-run:** `npm run verify` exit 0, 165 files, 2540 passed, 2 skipped (the review's count), 17 warnings (not up); `check:intent` FAIL only on the live check, 28 files, 2184 lines. No e2e path changed. No file in `scripts/size-baseline.json` changed.
- **Coordinator, re-run** — killed mutants on `main-sync.mjs` (the file the tidy-up changed most), re-applied by content: M17 (`every` → `some`) killed (16 failed, the known cascade); R2 (lock condition → `true`) killed (2 failed); M24 (the re-check's `commitEdits` off, the path cb1c092 changed) killed (1 failed); M7 (`>=` → `>`) killed (1 failed). Restored by copy, status clean. F11 (`sessions.mjs`) not re-run: only a comment changed there.
- **Reviewer's read** (fresh `heraklios-reviewer`, the KonMari commits only): agrees. Within reach (`main-sync.mjs` is new in this intent; `ageText` and the `sessions.mjs` comment were added by it); `commitPaths` is the replaced code line for line, inside the same `try`, so the restore-on-failure is reached as before; `textsOnRef` keeps each caller's empty-list return, missing-ref handling and `?? ''`; `paths.length` is always true after the early throw. One LOW, a comment only: `main-sync.mjs:91` says an absent path is "undefined"; `parseCatFileBatch` gives `null` (both callers use `??`).

