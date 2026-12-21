<!-- generated-by: heraklios/review@0.4.0 -->
# Round 2 (history) — Intent branches are pushed while in progress, and queue, sessions and the orchestrator show the other computer's work

- verdict: rework
- tier: reviewed
- reviewed-commit: f4563de
- round: 2
- sampled: no
- run: auto
- live-check: owed
- diff-read: not-needed

- Round 1's fixes hold: the remote-delete guard (F1), spawn's diverged refusal (F2) and the two push stops (F5) are now proved by tests; F3, F6, F7, F9, F10, F11 are fixed, F4 and F8 in part, F12 recorded.
- `rework` on one decision (F13: B7's "last fetched" time is wrong after a failed fetch on this git, and that is the flake the implementer saw) and eight LOW mechanical findings. The run stops for F13. The next round is round 3, the last.
- `sampled: no` by rule (verdict `rework`).

## The change (round 2, `git diff 1eae846..f4563de`, 21 files, +268/−51)
- F1 `scripts/deliver.test.mjs:865-889` — deliver once with `receive.denyDeletes` (LEFT), unset it, another clone pushes a commit to `origin/<b>`, `--cleanup`: `LEFT origin/<b> (its tip is not in main)` with the command, origin's tip unchanged.
- F2 `scripts/hold.test.mjs:133-157` — spawn refused on a free intent whose local and origin copies diverged.
- F3 — 60 s hook timeouts in the five two-clone files. F8 — `two-clones.mjs` exports `assertInTemp` and `gitWith`; `deliver.test.mjs`, `branch-copy-io.test.mjs`, `hold.test.mjs` guarded.
- F7 — `push-branch.mjs` imports `tryGit`; `fetch-timer.mjs` imports `PROMPT_FREE_ENV` and `stamp` (its env also sets `LC_ALL=C`, `LANG=C`; harmless); `deliver-cleanup.mjs`'s `worktreeOf` → `worktreeRowOf`. F12 — a comment at `deliver-cleanup.mjs:75-78`.
- F4, F5, F6, F9, F10, F11 — wording in `CLAUDE.md:30`, `intents/README.md:138-143`, the auto skill (`:44-45`, `:321-323`, `:356-359`), drain (`:34`), konmari (`:113`), the codex implementer brief (`:15`); `stops-lib.test.mjs:43-46`.

## Read before approving
1. `scripts/deliver.test.mjs:865-889` and `scripts/deliver-cleanup.mjs:71-84` — the guard (`remoteInMain` `:81`, repeated in `pushOk` `:82`) and its test, which reaches the guard and not the push (M14, M28 killed). Second reading: agrees; "a few milliseconds" in the race comment understates the window (F18).
2. `scripts/hold.test.mjs:133-157` — Second reading: agrees on what it tests, but it does not assert the printed `git log <b>..origin/<b>` command nor that `main` is unchanged, so a check moved after `commitHolder` (`spawn-intent.mjs:124`) would pass, against B15's "before creating anything" (F20).
3. `scripts/test-support/two-clones.mjs:21-31` — the guard and `gitWith`. Second reading: agrees; nit, `startsWith(resolve(tmpdir()))` has no separator, so `…\Temp2\…` passes (F21). No test proves the guard (F14).
4. `.claude/skills/auto/SKILL.md:319-324`, `:354-360`; `.claude/skills/drain/SKILL.md:34`; `.claude/skills/konmari/SKILL.md:113`; `.codex/agents/heraklios-implementer.toml:15`; `intents/README.md:136-145` — the push exception with its three limits, the push stops, the holder handover. Second reading: agrees (optional: `CLAUDE.md:30` "and pushes the branch" → "(when the branch exists)", B10). No test guards drain and konmari (F15); `CLAUDE.md:32` lacks "never another branch" (F16).
5. `scripts/branch-copy-io.mjs:20-60` (`fetchOrigin`, `lastFetch`) and `scripts/branch-copy-io.test.mjs:35-50` — Second reading: objection, the same as F13, found independently: `FETCH_HEAD`'s mtime is not the last successful fetch's time, and the test compares minute stamps 1.1 s apart.

## Passes
| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent, spec and plan match | findings (F13, F16, F17) |
| 2 | Type check | pass (build in `verify`) |
| 3 | Rulebook fidelity | not applicable (kit tooling) |
| 4 | Tests prove the rule | findings (F13, F14, F15, F20) |
| 5 | Boundary and conventions | pass (no `src/` change) |
| 6 | Numbers in prose | finding (F18); Progress counts reproduce (2423 passed, 2 skipped) |
| 7 | Documentation | findings (F16, F17) |
| 8 | Guardrails | pass (lint 17 of 17; `deliver.mjs` 406, `deliver-cleanup.mjs` 113 lines) |
| 9 | Safety: no force, no push from tests | pass (nothing from this branch on origin); F21 hardening |
| 10 | Architecture | finding (F19) |

## Type check
```
type-check: FAIL (intent 112, feature)
  error: A live check is owed and not recorded. …
  note:  59 file(s), 2640 line(s) changed outside intents/.
```
The FAIL is only the owed live check, the owner's to clear.

## Round-1 findings
| Finding | Round 2 |
| --- | --- |
| F1 (HIGH) | fixed and proved (M14, M28 killed) |
| F2 | fixed (M16 killed); assertions short, F20 |
| F3 | fixed (no hook timeout in 3 reviewer runs) |
| F4 | half: in `intents/README.md`, not at `CLAUDE.md` (F17) |
| F5 | fixed (M12, M13 killed) |
| F6, F7, F9, F10, F11 | fixed |
| F8 | fixed for its files; guard unproven (F14), a re-declared copy (F19) |
| F12 | recorded; wording F18 |
| the two unnumbered LOWs | stay "worth a look" (rare; closing either is a B1 or B9 amendment, a follow-up intent) |

## Findings
- **MEDIUM F13** `scripts/branch-copy-io.mjs:27-35,53` — B7's "remote branches as last fetched <time> (the time of the last successful fetch)" shows the failed attempt's time: with git 2.47.0.windows.1 a failed `git fetch` truncates `FETCH_HEAD` to 0 bytes and sets its mtime to now (the reviewer reproduced it outside the repo with the real `fetchOrigin`/`lastFetch`: `origin not reached (and the repository exists.); remote branches as last fetched <now>`); a fetch killed by the 15 s cap mid-transfer does the same (second reading). The plan says (`plan.md:708-712`): "A test proves that a failed fetch leaves it unchanged. If that test cannot pass on this git, the implementer stops for a plan amendment." Its test (`branch-copy-io.test.mjs:47`) compares minute stamps 1.1 s apart, so it passes by luck; when a minute boundary falls between, `:47` fails, `:42`'s broken origin URL is never restored (no `finally`), and the next three tests fail — exactly the 4 failures the implementer saw. Found by the reviewer and, independently, by the second reading. Needs decision (it changes the plan's recorded "mtime of FETCH_HEAD … no new state file"):
  - a) on a successful fetch only, write the time to a file of the clone's own in the git common dir (`<common>/heraklios-last-fetch`, never committed), or to `git config heraklios.lastFetch`; `lastFetch` reads it.
  - b) keep `FETCH_HEAD`, but trust its mtime only when the file is non-empty; otherwise say the time is unknown.
  - Recommend a: it is the only one that gives B7's "time of the last successful fetch" in every case; b still misreports a partial failure that wrote `FETCH_HEAD`.
  - Either way the test is made deterministic: after the successful fetch, set the recorded time to a fixed past instant (`utimesSync`, e.g. 2020-01-01T00:00Z), fail the fetch, assert `failed.line` ends with `remote branches as last fetched 2020-01-01T00:00Z` and `lastFetch` still returns it; restore the URL in `try/finally`. Must kill M37 (today's `lastFetch`) and a `lastFetch` returning `stamp(Date.now())`.
- **LOW F14** `scripts/test-support/two-clones.mjs:24` — the temp-dir guard is unproven: M21 (`if (false) throw …`) survives. Needs rework: a test that `git(undefined, 'status')`, `gitWith(process.cwd(), {}, 'status')` and `run(undefined, 'queue.mjs')` throw `/outside the temp dir/`. Must kill M21.
- **LOW F15** `scripts/push-rules-docs.test.mjs:78-85` — the "all three limits" check reads three files; drain and konmari are unguarded: M29 (drain `:34` cut to "never forced)") survives. Needs rework: extend it to every file in `CALLERS` that states the exception (at least auto, drain, konmari, `CLAUDE.md`, `REVIEW-POLICY.md`, the codex toml) and require `never another branch`. Must kill M29.
- **LOW F16** `CLAUDE.md:32` — the `push-branch` line says "never forced, never main" without "never another branch". Needs rework: add it.
- **LOW F17** `CLAUDE.md:30` — F4's confirming "yes" is not at the `hold` mention. Needs rework: one clause (or a pointer to `intents/README.md` → "The holder"): for an intent held elsewhere and not stale, the agent runs `--check`, states the holder and age, and asks for a confirming "yes". Also say "(when the branch exists)" for the branch push (B10; second reading).
- **LOW F18** `scripts/deliver-cleanup.mjs:77` — "the window is a few milliseconds" is wrong; it spans at least one push round trip. Needs rework: "the time between this fetch and the push (about one round trip to origin)".
- **LOW F19** `scripts/deliver.test.mjs:32-35` re-declares `inTemp` and `guard`. Needs rework: import `assertInTemp` from `two-clones.mjs` (principle 6).
- **LOW F20** `scripts/hold.test.mjs:133-157` — the diverged-refusal test checks no printed commands and not that `main` is unchanged (B15/AC5 "refuses … before creating anything, with the commands"). Found by the second reading. Needs rework: `expect(r.stderr).toContain(\`git log ${b}..origin/${b}\`)` and `git(t.b, 'rev-parse', 'main')` equal before and after. Should kill a mutant moving the check after `commitHolder`.
- **LOW F21** `scripts/test-support/two-clones.mjs:22` — `startsWith(resolve(tmpdir()))` has no separator; compare against `resolve(tmpdir()) + sep` (or `relative()` not starting with `..`). Found by the second reading. Needs rework.
- **LOW** `scripts/holder.test.mjs:24-25`, `scripts/queue.test.mjs:23-24` (touched by this branch) and nine files on `main` still run git at `cwd: repo` unguarded. Worth a look (predates the branch).
- **LOW** `scripts/branch-copy-io.mjs:52` — B7's `<why>` is git's last stderr line ("and the repository exists."). Worth a look: use the first `fatal:` line.

## Not checked
- AC10: whether auto mode approves `npm run push-branch -- <id>` without a denial.
- AC11 live: two real clones, the orchestrator page, the handover; how the page looks.
- Real GitHub credential failures; concurrent pushes.
- Whether a failed fetch over the network (rather than to a missing local path) also truncates `FETCH_HEAD` (likely; not tested).

## Live check
- owed: rule 3 — AC10 and AC11 are runtime behaviour only a live run shows. In a temp folder with a local bare origin, never GitHub.
- steps: round 1's steps 1-5 (`# Round 1 (history)` → `## Live check`), unchanged, with one addition to step 2 [agent]: in `b`, with the push URL disabled and after one successful fetch, point `origin`'s fetch URL at a missing path, wait at least a minute, run `npm run queue` — the `origin not reached` line names the earlier successful fetch's time (today it names now: F13).

## Mutants
| Mutant | Target | Result | Killed by |
| --- | --- | --- | --- |
| M21 | `two-clones.mjs:24`: guard → no-op | **survives** | none (F14) |
| M29 | drain `:34` cut to "never forced)" | **survives** | none (F15) |
| M12 | drop `'branch push rejected'` at `stops-lib.mjs:42` | killed | `stops-lib.test.mjs` "every reason the auto skill writes is in a list", "the two push stops are known stops (§112 B4)" |
| M13 | drop `'branch push refused'` at `:43` | killed | the same two |
| M14 | `remoteInMain = remoteExists` at `deliver-cleanup.mjs:81` | killed | `deliver.test.mjs` "LEFT, not deleted, when origin's tip is not in main …" |
| M28 | `pushOk` without `remoteInMain` at `:82` | killed | the same |
| M16 | `if (false)` at `spawn-intent.mjs:118` | killed | `hold.test.mjs` "spawn refuses a diverged branch that nobody else holds …" |
| M23 | `lastOk` as a raw ISO string at `fetch-timer.mjs:27` | killed | `fetch-timer.test.mjs` "last() is the last success …" |
| M35 | `gitWith` ignores its env at `two-clones.mjs:30` | killed | `hold.test.mjs` "prints the stale text for a branch pushed more than 7 days ago" |

## Verified myself vs. taken on trust
- **Reviewer:** HEAD f4563de; `npm run verify` exit 0 — 160 files, 2423 passed, 2 skipped, lint 17 (cap 17); two more full runs green (204 s, 235 s) and three loaded runs of the two-clone files, green; `npm run check:intent` FAIL only on the owed live check, 59 files, 2640 lines; `git merge-tree --write-tree main HEAD` clean (`1ef33b9`, main at d609f41); `git ls-remote origin` holds nothing from this branch; F13's `FETCH_HEAD` rewrite and the 4-failure cascade reproduced outside the repo and in an untracked probe file, deleted afterwards; 9 mutants on the full suite, restored by copy, `git status --short` clean.
- **Coordinator, re-run** `npm run verify`: exit 0, 160 files, 2423 passed, 2 skipped (2425); lint 17 warnings. Matches.
- **Coordinator, re-run** `npm run check:intent`: FAIL only on the owed live check, 59 files, 2640 lines. Matches.
- **Coordinator, re-run** six mutants on the full suite, restored by copy, `git status --short` clean: M21 and M29 survive (2423 passed); M12 and M13 killed by the same two `stops-lib.test.mjs` tests; M14 by the deliver LEFT test; M16 by the hold diverged test. Matches the reviewer and the implementer.
- **Coordinator** the second reading (a fresh reviewer given the hunks above, the spec and the plan, reading `git show f4563de:`): agrees on hunks 1, 3, 4; objections on hunk 2 (F20) and hunk 5 (F13, independently); nits F18, F21 and `CLAUDE.md:30`.
- **Taken on trust:** that the implementer's one red run was this cascade (it matches: 4 tests, the last at `:87`); round 1's reading of unchanged code; no e2e needed (no e2e path changed).

---

# Round 1 (history) — Intent branches are pushed while in progress, and queue, sessions and the orchestrator show the other computer's work

- verdict: rework
- tier: reviewed
- reviewed-commit: 1eae846
- round: 1
- sampled: no
- run: auto
- live-check: owed
- diff-read: not-needed

## The change
- `scripts/push-branch.mjs`, `push-branch-lib.mjs` — `npm run push-branch -- <id>`: pushes exactly `refs/heads/<b>:refs/heads/<b>` (plus `--set-upstream`), refuses `main`/`stable`, another branch, a holder elsewhere, no origin or a failing whoami; `pushed`/`up to date` (0), `rejected` (1, with the look commands), `origin not reached` (3); prompt-free, 60 s cap, never fetches (B1, B2).
- `scripts/branch-copy-lib.mjs`, `branch-copy-io.mjs` — which copy of a branch speaks (`pickCopy`), the holder as seen here (B9: the speaking copy, else `main`, else `origin/main`), the fetch, `describeBranch`, `bringToOrigin`, `elsewhereRows`, `verdictFor` (B7-B9, B11, B13-B15).
- `scripts/queue*.mjs`, `sessions.mjs`, `session-lib.mjs` — the queue fetches first and lists origin-only intents with holder, where and remote state; sessions gains `pushed` and `holder` columns and `elsewhere` rows (B7, B8, B12, B13).
- `scripts/spawn-intent.mjs`, `hold.mjs`, `branch-commit-io.mjs`, `holder-lib.mjs` — spawn refuses a branch held elsewhere or diverged, adopts or fast-forwards origin's copy, and pushes; `hold` brings the branch to origin, commits the holder on `main` and the branch, and pushes (B9-B11, B14, B15).
- `scripts/deliver-cleanup.mjs` (moved out of `deliver.mjs`, 468 → 406 lines), `deliver-lib.mjs` — deliver stops at the start when origin's copy is ahead, and after `branch -d` deletes `origin/<b>` only when its tip is in `main` (B17).
- `scripts/stops-lib.mjs` — `branch push rejected`, `branch push refused` (B4). `tools/orchestrator/*` — `--no-fetch` polls plus a 60 s fetch timer, `elsewhere` rows, 409 on every acting route for an intent held elsewhere (B7, B16).
- Docs and rules: `CLAUDE.md`, `REVIEW-POLICY.md` (G1 a), `intents/README.md`, `README.md`, seven skills and the implementer/reviewer agent files (B3-B5).

## Read before approving
- `.claude/agents/heraklios-implementer.md:31` — push only the intent's own branch through `npm run push-branch -- <id>`, never forced, never `main`, never another branch, never a raw `git push`; after each Progress commit and `in-review`; stop on `rejected`/`refused`. Second reading: agrees.
- `.codex/agents/heraklios-implementer.toml:15` — the same rule. Second reading: agrees, but it leaves out "`origin not reached` is a warning" (F11).
- `.claude/agents/heraklios-reviewer.md:111` — "nothing was pushed except the intent's branch by `push-branch` (never by you)". Second reading: agrees.
- `.claude/skills/auto/SKILL.md:30`, `:44-45`, `:76-77`, `:120`, `:199`, `:215`, `:262-263`, `:321-324`, `:341-347`, `:375-378` — the push exception with its three limits, and the pushes at run start, round start, `review.md`, KonMari, the ship stop, and the resume row for the new stops. Second reading: agrees (`:44-45`'s "through the branch on origin" is loose, F11).
- `.claude/skills/auto/SKILL.md:356-357` — step 9 pushes after every stop commit. Second reading: objection — it contradicts `:321-323` ("written in a local commit that is not pushed") for `branch push rejected`/`refused` (F9).
- `.claude/skills/drain/SKILL.md:34` — "push (except the intent's own branch through `npm run push-branch -- <id>`, never forced)". Second reading: objection — two of the three limits are missing (F10).
- `.claude/skills/{deliver,konmari,live-check,review,spawn}/SKILL.md` — the coordinator pushes after each commit it makes; the agents never push. Second reading: agrees (KonMari's Safety wording reads as an exception for KonMari, F11).
- `REVIEW-POLICY.md:214-218` — G1 (a): "pushes" does not cover `npm run push-branch -- <id>`; the live checker still never pushes. Second reading: agrees.
- `scripts/deliver-cleanup.mjs:70-80` — the only `--delete`: after a fetch, only when `origin/<b>` exists and `merge-base --is-ancestor origin/<b> main`; plain `git push origin --delete <b>`; `<b>` always from `branchFor`. Second reading: agrees; a push landing between the fetch and the delete would be deleted unchecked (F12).

## Passes
| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent, spec and plan match | findings (F4, F9, F10) |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | not applicable (kit tooling) |
| 4 | Tests prove the rule | findings (F1, F2, F3, F5) |
| 5 | Boundary and conventions | pass (no `src/` change) |
| 6 | Numbers in prose | pass |
| 7 | Documentation | findings (F6, F11) |
| 8 | Guardrails | pass (lint 17 of 17; no new dependency) |
| 9 | Safety: no force, no push from tests | pass (F8 is hardening) |
| 10 | Architecture | finding (F7) |

## Type check
```
type-check: PASS (intent 112, feature)
  note:  58 file(s), 2551 line(s) changed outside intents/.
```

## Findings
- **HIGH F1** `scripts/deliver-cleanup.mjs:77` — the one guard on the only `--delete`, "only if origin's tip is in `main`" (B17), is unproven: M14 (`remoteInMain = remoteExists`) survives the full suite. The only LEFT test (`deliver.test.mjs:836`) uses `receive.denyDeletes`, which exercises the push, not the guard. Needs rework: the AC8 case in `deliver.test.mjs` — deliver once with `receive.denyDeletes` (LEFT), unset it, push one new commit to `origin/<b>` from another clone, run `--cleanup`, assert `LEFT origin/<b> (its tip is not in main)` with `git push origin --delete <b>` in the text and origin's tip unchanged.
- **MEDIUM F2** `scripts/spawn-intent.mjs:118-120` — spawn's diverged refusal (AC5) is unproven: M16 survives; the only diverged spawn is refused earlier by the holder check. Needs rework: a two-clone case where the intent is mine or free and local and origin have diverged; exit 1, `have diverged`, no worktree, both tips unchanged.
- **MEDIUM F3** two-clone test setup hooks (`sessions.test.mjs:8`, `queue-two-clones.test.mjs:9`, `branch-copy-io.test.mjs:13`, `push-branch.test.mjs:7`, `hold.test.mjs:30`) run under vitest's default 10 s hook timeout; under full-suite load they time out (the reviewer saw it in 3 of 20 runs, the coordinator in 1 of 5). A red `verify` from it would stop `/auto` as an untraceable red. Needs rework: an explicit hook timeout (e.g. `beforeAll(fn, 60_000)`) or `hookTimeout` for these files.
- **MEDIUM F4** B11's confirming "yes" is written nowhere: for a branch held elsewhere and not stale, an agent asks for it before `hold` (plan subtask 5 puts it in the skill text). Needs rework: the sentence in `intents/README.md` → "The holder" and at `CLAUDE.md`'s `hold` mention — the agent first runs `npm run hold -- <id> --check`, says the holder and last-push age, and asks for a confirming "yes".
- **LOW F5** `scripts/stops-lib.mjs:42-43` — the two new RED entries are untested (M12, M13 survive). Needs rework: `isKnownStop('branch push rejected')` and `'branch push refused'` are true in `stops-lib.test.mjs`; optionally write the skill text as `auto_stopped: branch push rejected` so the scan sees it.
- **LOW F6** `CLAUDE.md:30` (`hold` "sets its holder on main") and `intents/README.md:138` (the branch's `holder:` "written by `hold` only") are stale. Needs rework: reword both (hold also writes and pushes the branch; spawn's branch inherits main's holder).
- **LOW F7** `scripts/push-branch.mjs:14-20` re-declares `branch-copy-io.mjs`'s `tryGit`; two different `worktreeOf` (`branch-copy-io.mjs:155` a path, `deliver-cleanup.mjs:35` a row); `tools/orchestrator/fetch-timer.mjs` copies `PROMPT_FREE_ENV` and `stamp` (principle 6). Needs rework: import them; rename one `worktreeOf`.
- **LOW F8** `deliver.test.mjs:31,33-34`, `hold.test.mjs:157-159` and `branch-copy-io.test.mjs`'s in-process calls run git without the temp-dir guard (each gets a temp path today; the incident class is closed only for `two-clones.mjs`). Needs rework: route them through the guarded helpers.
- **LOW F9** `.claude/skills/auto/SKILL.md:356-357` — step 9 pushes after every stop, against step 7 (`:321-323`) and the plan ("written in a local commit and not pushed") for `branch push rejected`/`refused`; a coordinator following step 9 would push again and stop again. Found by the second reading. Needs rework: "…then `npm run push-branch -- <id>` (on a branch, and not for `branch push rejected`/`branch push refused`; a stop before the branch exists is not pushed)".
- **LOW F10** `.claude/skills/drain/SKILL.md:34` — the exception names only "never forced"; B5 and the plan (the allowed sentence verbatim wherever a caller may push) want all three limits. Found by the second reading. Needs rework: add ", never `main`, never another branch, never a raw `git push`".
- **LOW F11** wording, from the second reading: `.codex/agents/heraklios-implementer.toml:15` leaves out "`origin not reached` is a warning" (B4; the plan words the two files alike); `.claude/skills/konmari/SKILL.md:112-113` reads as an exception for KonMari (say "never push (the coordinator alone runs `npm run push-branch -- <id>` at the end: never forced, never `main`, never another branch)"); `.claude/skills/auto/SKILL.md:44-45` "through the branch on origin" → "through the intent's branch (local or origin, §112 B9)". Needs rework: those three edits.
- **LOW F12** `scripts/deliver-cleanup.mjs:75-78` — a push landing between the fetch and the delete would be deleted unchecked; closing it needs a leased delete, which "never forced" does not allow. Worth a look (record it; no change).
- **LOW** `scripts/branch-copy-io.mjs:121,217` with `push-branch.mjs:39-40` — on a local/origin branch-name conflict `verdictFor` reads the holder as free, so `push-branch` pushes without a holder check; B1 is silent on it. Worth a look.
- **LOW** `scripts/spawn-intent.mjs:110-128` — spawn adopting a free origin branch commits the holder on `main` only; the other computer sees it free until `main` travels (outside B9's assumption). Worth a look.

Not a finding: the §110 test changes (`queue.test.mjs:163`, `holder.test.mjs:120`) follow from B9 and B10 (the speaking copy's holder wins; `hold` now pushes); M4 is killed by the changed case, so they carry weight.

## Not checked
- AC10: whether auto mode approves `npm run push-branch -- <id>` without a denial (needs an interactive auto-mode session).
- AC11 live: two real clones, the orchestrator page, the handover.
- The orchestrator page's look (`app.js` has no tests).
- Real GitHub credential failures under `GIT_TERMINAL_PROMPT=0`/`GCM_INTERACTIVE=never` (only an unreachable local path was tested).
- Concurrency: two computers pushing at once; `hold`'s `commitWithoutWorktree` race.

## Live check
- owed: rule 3 — AC10 and AC11 are runtime behaviour only a live run shows. Everything happens in a temp folder with a local bare origin, never GitHub.
- steps:
  1. [owner only — pushes, and acts on your own repo copies] In `%TEMP%\h112-live`: `git clone --bare C:/Users/eric/src/heraklios-wt/112-pushed-intent-branches origin.git`, `git -C origin.git update-ref refs/heads/main refs/heads/feat/112-pushed-intent-branches`, `git clone origin.git a`, `git clone origin.git b`; `git config heraklios.computer old-lenovo` in `a`, `new-lenovo` in `b`, your own `user.email` in both; `npm ci` in each. In `a`, commit a probe intent `intents/990-live-probe/` (`id: 990`, `type: fix`, `status: accepted`, `intent_accepted` set, `holder:` empty) on `main`, then `npm run spawn -- 990 --no-install` — you should see `§990 is now held by eric@old-lenovo` and `push-branch: pushed (new) …`.
  2. [agent] In `b`, `git remote set-url --push origin DISABLED`, then `npm run queue` — a `§990` line with `held eric@old-lenovo  elsewhere`, source `origin`; `npm run sessions` — one row `§990 … elsewhere (eric@old-lenovo)` with empty port, dirty and session, and a `pushed` column.
  3. [agent, owner judges] In `b`, `npm run orchestrator -- --port 5312`, open `http://127.0.0.1:5312`, click nothing — the §990 row says `elsewhere (held by eric@old-lenovo)`, Spawn, Auto, Implementer, Review and the gate buttons are disabled with that reason as tooltip, and the status line ends `remote as fetched <time>` within a minute. Stop the server.
  4. [owner only — pushes] In `b`, restore the push URL, `npm run hold -- 990` — `last pushed <age> ago from eric@old-lenovo; work there may be unpushed`, the holder committed on `main` and the branch, `push-branch: pushed …`. In `a`, an empty commit in its worktree, then `npm run push-branch -- 990` — exit 1, `rejected: …`, the look commands, "never forces". In `a`, `npm run hold -- 990 --check` — exit 1, `§990 is held by eric@new-lenovo (origin/fix/990-live-probe pushed <age> ago) …`.
  5. [owner only — needs an interactive auto-mode Claude Code session, AC10] In `a`'s worktree, ask an auto-mode session to run `npm run push-branch -- 990`; record whether it runs without a denial.
  Afterwards delete `%TEMP%\h112-live` by hand.

## Verified myself vs. taken on trust
- **Reviewer:** HEAD 1eae846; `npm run verify` exit 0 — 160 files, 2420 passed, 2 skipped, lint 17 (cap 17); `npm run check:intent` PASS; `git merge-tree --write-tree main HEAD` clean at 0bf8b0d and cd686da; 20 full-suite mutants (M1-M11, M15, M17-M20 killed; M12, M13, M14, M16 survive), restored by copy, `git status --short` clean; `git ls-remote origin` lists only `HEAD`, `main`, `stable` and `refs/pull/*` — nothing from this branch reached GitHub; greps for force/lease/`+`/`--mirror` (only `git worktree remove --force` in test cleanup).
- **Coordinator, re-run** `npm run verify`: exit 0, 160 files, 2420 passed, 2 skipped (2422); lint 17 warnings. Matches.
- **Coordinator, re-run** `npm run check:intent`: `type-check: PASS (intent 112, feature)`, 58 files, 2551 lines. Matches.
- **Coordinator, re-run** the four survivors on the full suite, restored by copy, `git status --short` clean: M12 survives (2420 passed); M14 survives (2420 passed); M16 survives (2420 passed); M13 survives — no test caught it, but `queue-two-clones.test.mjs` and `sessions.test.mjs` failed as whole files with their tests skipped (2411 passed, 11 skipped): the hook timeout of F3, not a kill. Matches, and reproduces F3.
- **Coordinator** the second reading (a fresh reviewer given the hunks above, the spec and the plan, reading `git show 1eae846:`): agrees on all but `/auto` step 9 (F9) and `/drain:34` (F10), with three wording notes (F11) and the delete race (F12).
- **Taken on trust:** the incident's origin (the "work" commit came from the undefined-cwd helper bug; the reflog and test identity are consistent with it); no e2e (no e2e path changed).
