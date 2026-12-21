<!-- generated-by: heraklios/review@0.3.0 -->
# §112 review — Intent branches are pushed while in progress, and queue, sessions and the orchestrator show the other computer's work

verdict: rework
tier: reviewed
reviewed-commit: 1eae846
round: 1
sampled: no
run: auto
live-check: owed
diff-read: not-needed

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
