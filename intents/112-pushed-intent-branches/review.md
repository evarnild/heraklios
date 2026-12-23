<!-- generated-by: heraklios/review@0.4.0 -->
# §112 review, round 3 — Intent branches are pushed while in progress, and queue, sessions and the orchestrator show the other computer's work

**What changed.** Round 2's F13 is fixed as decided a (the last-fetch time is a file of the clone's own, written only on a successful fetch, with a clock-proof test), and F14-F21 are fixed.

**Verdict.** escalate — no finding needs rework; Reviewed tier: read `## Read before approving`, then approve.

**You.** After KonMari, the live check (its agent steps run by `/live-check`; steps 1, 4 and 5 are yours), then `live check approved, /deliver 112`.

verdict: escalate
tier: reviewed
reviewed-commit: c828fc4
round: 3
sampled: no
run: auto
live-check: owed
diff-read: not-needed

## Findings

**F22 · LOW** `tools/orchestrator/fetch-timer.mjs:26-27` — the orchestrator's 60 s fetch and deliver's own fetches (`deliver.mjs:106`, `deliver-cleanup.mjs:80`) do not write `heraklios-last-fetch`, so after one of them a failed CLI fetch prints an older time than the refs shown. Consistent with B7 ("in memory only") and the amendment ("written by `fetchOrigin`"); it understates freshness, never overstates it. The second reading agrees.
Worth a look: a follow-up could let the timer call a shared `recordFetch` (amending B7), or a line in the Assumptions.

**F23 · LOW** `CLAUDE.md:32` — mutant OWN4 (drop "never another branch") survives: the F15 test needs the phrase once per file and `CLAUDE.md:111` has it. The second reading adds that `orchestrator-lib.mjs`, `session-lib.mjs` and `heraklios-implementer.md` pass the filter only by word order; adding them to the required list at `push-rules-docs.test.mjs:89` closes it.
Worth a look.

**F24 · LOW** `scripts/queue-two-clones.test.mjs:58-64` — the unreachable-origin test relies on an earlier test in the file having fetched in `t.b`; run alone with `-t` it would see "never".
Worth a look: fetch in the test itself first.

**F27 · LOW** (second reading) `scripts/branch-copy-io.test.mjs` — runs on a plain clone, where git dir and common dir are the same, so writing the file to `--git-dir` would survive; `hold.test.mjs:151-156` asserts one of the two printed `git log` commands; `.claude/skills/spawn/SKILL.md:55-59` says "never forced" but not "never main, never another branch" (a description, not a rule).
Worth a look.

**LOW** (from round 2, unchanged) unguarded `cwd: repo` git calls in `holder.test.mjs` and `queue.test.mjs`; B7's `<why>` is git's last stderr line.
Worth a look.

## The change

- `scripts/branch-copy-io.mjs:27-79` — `fetchOrigin` records the time in `<git-common-dir>/heraklios-last-fetch` on success only; `lastFetch` reads it (missing or unreadable: "never"); `FETCH_HEAD` no longer used (B7, F13 a).
- `scripts/branch-copy-io.test.mjs:37-66` — a fixed 2020 time survives a failed fetch and the line names it; a good fetch moves it; a fresh repo says null (F13).
- `scripts/test-support/two-clones.mjs:22-27`, `scripts/two-clones-guard.test.mjs` (new) — `inTemp` exported, with the separator; `git`, `gitWith`, `run` refuse an undefined cwd and this repository (F14, F21).
- `scripts/push-rules-docs.test.mjs:87-93` — every caller stating "never forced, never main" also says "never another branch" (F15). `CLAUDE.md:30,32` — the `hold` line (B10, B11) and the `push-branch` line (B1, B5) (F16, F17).
- `scripts/deliver-cleanup.mjs:78-79` comment (F18); `deliver.test.mjs` imports `assertInTemp` (F19); `hold.test.mjs:151-156` asserts the printed `git log` and an unchanged `main` (F20).
- `plan.md` — the Assumption amended, `## Amendments` (F13 a), a Progress entry. `metadata.yml` — `auto_round: 3`.

## Read before approving

1. `scripts/branch-copy-io.mjs:27-79`:
   ```
   +const LAST_FETCH_FILE = 'heraklios-last-fetch';
   +function lastFetchPath(root) {
      const common = tryGit(root, 'rev-parse', '--path-format=absolute', '--git-common-dir');
   +  return common ? join(resolve(root, common), LAST_FETCH_FILE) : null;
   ...
   +    const ms = Date.parse(readFileSync(file, 'utf8').trim());
   +    return Number.isNaN(ms) ? null : stamp(ms);
   ...
   -  if (!r.error && r.status === 0) return { ok: true, skipped: false, line: null };
   +  if (!r.error && r.status === 0) {
   +    recordFetch(root);
   +    return { ok: true, skipped: false, line: null };
   +  }
   ```
   Amendment F13 a word for word: written on success only, in the common dir every worktree shares, never tracked. M37, NOW, FAILREC, OWN1, OWN2, OWN5 killed. Second reading: agrees (F22 as a note).
2. `scripts/branch-copy-io.test.mjs:37-66` — every assertion on the fixed 2020 value; the URL restored in a `finally`; 4 of 4 runs alone. Second reading: agrees (F27: a worktree case would pin the common dir).
3. `scripts/test-support/two-clones.mjs:22-27` and `scripts/two-clones-guard.test.mjs` — refusals before any `execFileSync`/`spawnSync`; a sibling `<tmp>2` refused. M21, NOSEP, OWN3 killed. Second reading: agrees.
4. `scripts/hold.test.mjs:151-156` — B15's "refuses before creating anything, with the commands"; DIVLATE killed. Second reading: agrees (F27).
5. `scripts/push-rules-docs.test.mjs:87-93` and `CLAUDE.md:30,32` — B1, B5, B10, B11; nine caller files state the exception, all with "another branch". M29 killed, OWN4 survives (F23). Second reading: agrees (F23).

## Live check

- owed: rule 3 — AC10 and AC11 are runtime behaviour only a live run shows. Everything happens in a temp folder with a local bare origin, never GitHub.
- steps:
  1. [owner only — pushes, and acts on your own repo copies] In `%TEMP%\h112-live`: `git clone --bare C:/Users/eric/src/heraklios-wt/112-pushed-intent-branches origin.git`, `git -C origin.git update-ref refs/heads/main refs/heads/feat/112-pushed-intent-branches`, `git clone origin.git a`, `git clone origin.git b`; `git config heraklios.computer old-lenovo` in `a`, `new-lenovo` in `b`, your own `user.email` in both; `npm ci` in each. In `a`, commit a probe intent `intents/990-live-probe/` (`id: 990`, `type: fix`, `status: accepted`, `intent_accepted` set, `holder:` empty) on `main`, then `npm run spawn -- 990 --no-install` — you should see `§990 is now held by eric@old-lenovo` and `push-branch: pushed (new) …`.
  2. [agent] In `b`, `git remote set-url --push origin DISABLED`, then `npm run queue` — a `§990` line with `held eric@old-lenovo  elsewhere`, source `origin`; `npm run sessions` — one row `§990 … elsewhere (eric@old-lenovo)` with empty port, dirty and session, and a `pushed` column.
  2a. [agent] (F13) In `b`, with the push URL disabled, `npm run queue` once (a successful fetch) — `<git-common-dir>/heraklios-last-fetch` exists and `git status --short` does not list it.
  2b. [agent] (F13) Point `origin`'s fetch URL at a missing path, wait at least a minute, `npm run queue` — the `origin not reached (…)` line names 2a's time, not now. Restore the URL.
  2c. [agent] (F22) With the orchestrator running in `b`, wait for its 60 s fetch, then repeat 2b — the CLI line still names the CLI's last fetch; the page shows its own "remote as fetched" time.
  3. [agent, owner judges] In `b`, `npm run orchestrator -- --port 5312`, open `http://127.0.0.1:5312`, click nothing — the §990 row says `elsewhere (held by eric@old-lenovo)`, Spawn, Auto, Implementer, Review and the gate buttons are disabled with that reason as tooltip, and the status line ends `remote as fetched <time>` within a minute. Stop the server.
  4. [owner only — pushes] In `b`, restore the push URL, `npm run hold -- 990` — `last pushed <age> ago from eric@old-lenovo; work there may be unpushed`, the holder committed on `main` and the branch, `push-branch: pushed …`. In `a`, an empty commit in its worktree, then `npm run push-branch -- 990` — exit 1, `rejected: …`, the look commands, "never forces". In `a`, `npm run hold -- 990 --check` — exit 1, `§990 is held by eric@new-lenovo (origin/fix/990-live-probe pushed <age> ago) …`.
  5. [owner only — needs an interactive auto-mode Claude Code session, AC10] In `a`'s worktree, ask an auto-mode session to run `npm run push-branch -- 990`; record whether it runs without a denial.
  Afterwards delete `%TEMP%\h112-live` by hand.
- result: pass pending owner (owner-only steps 1, 4 and 5; step 3 for you to judge). Steps 2 and 3 ran on a step-1 state the checker built without any push (commits inside the bare origin's own worktree).
  - 1 [owner only] not done · 2 [agent] pass (simulated state) · 2a [agent] pass · 2b [agent] pass · 2c [agent] pass · 3 [agent, owner judges] recorded: Spawn, Review and Auto disabled with the held-elsewhere tooltip, Implementer and gate buttons absent rather than disabled, a stray `(none)` in the next-step cell, "updated" in local time beside "remote as fetched" in UTC · 4 [owner only] not done · 5 [owner only] not done.
  - **Coordinator, re-run** 2a and 2b in a fresh pair of clones (push URL `DISABLED`): `heraklios-last-fetch` written, `git status --short` empty; after 65 s with a missing fetch URL, `origin not reached (and the repository exists.); remote branches as last fetched 2026-12-21T21:48Z` (its own 2a time), list printed, exit 0. Agrees with the agent.
  - Page (private): https://claude.ai/artifact/AF2taqNdiij4ufNNuZKFk1 · copy: [live-check/result.md](live-check/result.md), [step 3 row](live-check/step-3-row-990.png), [step 3 page](live-check/step-3-page.png), [step 2c row](live-check/step-2c-row-990.png)

## Not checked

- AC10: whether auto mode approves `npm run push-branch -- <id>` without a denial.
- AC11 live: two real clones, the orchestrator page, the handover, how the page looks.
- Real GitHub credential failures, and concurrent pushes.
- Two processes writing `heraklios-last-fetch` at once: the write is not atomic, a reader catching it half-written sees "never" (rare, harmless).

## Earlier rounds

- r2: rework — F14-F21 fixed, F13 decided a (eric@new-lenovo)
- r1: rework — F1-F12 fixed in round 2

---
Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent, spec and plan match | pass (F13 a as amended; F22 consistent with B7) |
| 2 | Type check | pass (the build in `verify`) |
| 3 | Rulebook fidelity | not applicable (kit tooling) |
| 4 | Tests prove the rule | 15 of 16 mutants killed; OWN4 survives (F23); F24 |
| 5 | Boundary and conventions | pass (no `src/` change) |
| 6 | Numbers in prose | pass (2427 passed, 2 skipped reproduces; 60 files, 2719 lines) |
| 7 | Documentation | pass |
| 8 | Guardrails | pass (lint 17, cap 17) |
| 9 | Safety: no force, no push from tests | pass (`git ls-remote origin` shows nothing for 112) |
| 10 | Architecture | pass (the guard declared once) |

## Type check

```
type-check: FAIL (intent 112, feature)
  error: A live check is owed and not recorded. …
  note:  60 file(s), 2719 line(s) changed outside intents/.
```

## Mutants

| Mutant | Result |
| --- | --- |
| OWN4 `CLAUDE.md:32` "never another branch" removed | survived (2427 passed) |
| M37 `lastFetch` from FETCH_HEAD's mtime | killed by `branch-copy-io.test.mjs` "--no-fetch skips; a fetch records its time; an unreachable origin … keeps the recorded time" |
| NOW `lastFetch` returns `stamp(Date.now())` | killed by the same test |
| FAILREC `recordFetch` before the status check | killed by the same test |
| OWN1 time file under `root` | killed by the same test |
| OWN2 `lastFetch` always null | killed by the same test and `queue-two-clones` "an unreachable origin …" |
| OWN5 `recordFetch` never called | killed by the same two |
| DIVLATE diverged check after `commitHolder` | killed by `hold.test.mjs` "spawn refuses a diverged branch …" |
| M16 diverged check `if (false)` | killed by the same |
| NOSEP `inTemp` without the separator | killed by `two-clones-guard.test.mjs` "inTemp accepts the temp dir …" |
| OWN3 `inTemp` without `dir === tmp` | killed by the same |
| M21 `assertInTemp` a no-op | killed by `two-clones-guard.test.mjs` "git, gitWith and run refuse …" |
| M29 drain `:34` cut to "never forced)" | killed by `push-rules-docs.test.mjs` (F15) |
| M12, M13 push stop reasons dropped | killed by `stops-lib.test.mjs` |
| M14 `remoteInMain = remoteExists` | killed by `deliver.test.mjs` "LEFT, not deleted, when origin's tip is not in main …" |

## Verified myself vs. taken on trust

- **Reviewer:** HEAD c828fc4; `npm run verify` exit 0, 161 files, 2427 passed, 2 skipped, lint 17; `check:intent` fails only on the owed live check (60 files, 2719 lines); `branch-copy-io.test.mjs` alone 4 times, 6 of 6 each; `git merge-tree --write-tree main HEAD` clean (`0f73744`); `git ls-remote origin` nothing for 112; 16 mutants on the full suite, restored by copy, `git status --short` clean; `sdlc:scan --sample-due auto --exclude 112` nth = 52, sampled: no.
- **Coordinator, re-run:** `npm run verify` exit 0, 161 files, 2427 passed, 2 skipped, 17 warnings; `npm run check:intent` FAIL only on the live check, 60 files, 2719 lines; NOW, FAILREC, NOSEP killed by one test each and OWN5 by two, the same tests as the reviewer's; OWN4 survives (2427 passed); `git status --short` clean. Matches the reviewer and the implementer's Progress entry.
- **Coordinator:** the second reading (a fresh reviewer given the five hunks, the spec and the plan, reading `git show c828fc4:`): agrees on all five, with LOW notes (F22, F23, F27).
- **Taken on trust:** rounds 1 and 2's reading of the unchanged code; no e2e (no e2e path changed).

## KonMari check

- Record: `konmari.md` (1818cf3), `outcome: kept`, base 9118f07, five tidy-ups: 533daaf (one home for B7's fetch arguments and cap, shared with the orchestrator's timer), 0a34b0d (`worktreeOf` through `parseWorktreeList`), 9b25fe6 (`runPushBranch`), c28cc6b (`verdictHere`), d126141 (small rewrites). Proposed refactor: one `myself(root)` helper (code from before §112).
- **Coordinator, re-run** `npm run verify`: 161 files, 2427 passed, 2 skipped, 17 warnings — the review's counts, neither fallen nor risen.
- **Coordinator, re-run** `npm run check:intent`: FAIL only on the owed live check, 60 files, 2719 lines.
- **Coordinator, re-run** the killed mutants in the files the tidy-up changed (`branch-copy-io.mjs`, `spawn-intent.mjs`), on the full suite, restored by copy, `git status --short` clean: NOW, FAILREC killed by "--no-fetch skips; a fetch records its time; …"; OWN5 by that test and `queue-two-clones` "an unreachable origin …"; M16 by `hold.test.mjs` "spawn refuses a diverged branch that nobody else holds …". A first run was stopped by the system for low memory mid-mutant; `branch-copy-io.mjs` was restored from its backup after checking the backup against HEAD, then the mutants were re-run.
- **Coordinator, re-run** `npm run size:baseline`: `scripts/size-baseline.json` unchanged (no budgeted file touched).
- **Reviewer's read** of `git diff 9118f07..HEAD` only: within reach, no behaviour change (same fetch arguments, cap and environment on both sides; `worktreeOf` the same for detached, bare and prunable entries; same child arguments, cwd and exit handling; the same fallback), no test, dependency or `eslint-disable` changed, principles 5-12 respected (6 improved), `konmari.md` accurate. One optional LOW: `Object.freeze` on `FETCH_ARGS`.
