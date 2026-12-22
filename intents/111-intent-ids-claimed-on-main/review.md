<!-- generated-by: heraklios/review@0.4.0 -->
# §111 review, round 3 — Drafting an intent claims its id on main, so two computers never draft the same id

**What changed.** Round 2's eight findings are fixed (F19 as decided a: only the draft's own `origin/` branch counts as past claiming), each with a test that kills its mutant.

**Verdict.** escalate — no finding needs rework (F25 fixed by hand after round 3, see below); Reviewed tier: read `## Read before approving`, then approve.

**You.** After KonMari, do the live check's two owner-only steps, then `live check approved, /deliver 111`.

verdict: escalate
tier: reviewed
reviewed-commit: b5cc3fa6
round: 3
sampled: no
run: auto
live-check: owed
diff-read: not-needed

## Findings

**F25 · MEDIUM** `.claude/skills/intent/SKILL.md:99` — the rewrite for F20 dropped the "denied" case: "If claim refuses or fails, report its own output, then the unclaimed sentence". A denied claim call prints nothing, so "report its own output" does not fit it, and it is the case where "look for no other route" matters most. Plan subtask 5 ("if the call is denied, fails or is offline, report B12's sentence and stop there, with no other route") and its Risks ("handles a denied or failed claim call like B10/B12") require it. Found by the second reading.
Needs rework: "If the claim call is denied, report the unclaimed sentence; if claim refuses or fails, report its own output, then the unclaimed sentence: …" (the plan's subtask 5 decides the wording).

**F26 · LOW** the same line — after a failed fetch claim already prints the unclaimed sentence itself, so "its own output, then the unclaimed sentence" shows it twice. Found by the second reading.
Worth a look.

**F22 · LOW** (the reviewer's) — the same "denied"/"offline" omission, judged covered by "fails". Superseded by F25.

**F23 · LOW** `plan.md:597` — the round-1 Progress "Divergences" bullet still says `pastClaiming` "does not count remote branches"; the round-3 entry says what changed.
Worth a look: a "(superseded by F19 a, round 3)" note.

## The change

- `scripts/claim.mjs:109-113` `pastClaimingFor` — also counts `origin/` intent branches whose id is the draft's current id and whose slug is the draft's slug (B9 as amended, F19 a).
- `scripts/claim-lib.mjs:95` `rejectedText` — "This rejection renumbered or rewrote nothing." (B10, F21).
- `scripts/claim.test.mjs` — the draft's own `origin/` branch refused; the near miss (`feat/7-other`, `feat/3-b`) still renumbered; the F8 test declines `refs/heads/main` once with a `reference-transaction` hook, so the rebase really stops and the abort is seen (F14, F18); the 3-tries test asserts `no tries left` (F17); the non-race text (F21). `claim-lib.test.mjs` — the `rejectedText` wording.
- `.claude/skills/intent/SKILL.md` §4 — `whoami` first, before anything is written (F13, B5); `holder:` from it; claim's refusals reported as claim printed them (F20, B6, B8, B12).
- `plan.md` — `## Amendments` (F19 a, the owner's commit 4ea4f31); the round-2 Mutants bullet corrected (F16); a Progress entry. `metadata.yml` — `auto_round: 3`.

## Read before approving

1. `scripts/claim.mjs:109-113`, F19 (a):
   ```js
     const slug = dir.slice(dir.indexOf('-') + 1);
     const remotes = remoteIntentBranches(root).filter((b) => parseBranch(b)?.id === cid && parseBranch(b)?.slug === slug).map((b) => `origin/${b}`);
     return pastClaiming({ files, branches: [...branches, ...remotes], worktrees, laterCommitsTouching: later.map((c) => c.hash.slice(0, 7)) });
   ```
   The amendment word for word: an `origin/` branch counts only with the draft's id and slug, so the other computer's `origin/feat/<id>-<their slug>` still leads to a renumber. `cid` and `parseBranch`'s `id` are both strings. F19a, F19b, F19c, O1, O2 killed. Second reading: agrees.
2. `scripts/claim-lib.mjs:94-95`, F21 — true even when an earlier try of the same run renumbered; the retry command names `currentId`. Second reading: agrees.
3. `.claude/skills/intent/SKILL.md` §4, the opening and steps 3-4 (F13, F20) — `whoami` before step 1, as B5 requires. Second reading: agrees on the opening; objection on step 4: F25.
4. `scripts/claim.test.mjs:419-441`, F14 and F18 — the hook declines only in the `prepared` state, only for `refs/heads/main`, only once (the marker), so the decline lands on the renumber's rebase and the abort's own update goes through. Removing the abort fails either way (`rebase-merge` left, or a detached HEAD the second claim refuses). Second reading: agrees.

## Live check

- owed: rule 3 — a real push to GitHub `main` (Not checked). Steps unchanged from round 2.
- steps:
  1. [owner only — pushes to the public repo's `main` with your credentials; a claimed folder stays on `main` for good (B14)] In `C:/Users/eric/src/heraklios` on `main`, check `git diff --name-only origin/main main` lists only `intents/` paths. Run `node C:/Users/eric/src/heraklios-wt/111-intent-ids-claimed-on-main/scripts/queue.mjs --next-id` — one number `n`, stderr empty online. Write a real draft `intents/<n>-<slug>/` (status `draft`, gates empty, `holder: eric@new-lenovo`). Run `node …/scripts/claim.mjs <n>` — you should see `committed intents/<n>-…`, `§<n> claimed on origin/main.` and a `pushed:` list, no credential prompt hanging; `git log -1 --format=%s origin/main` prints `§<n>: intent drafted (by /intent; claimed by eric@new-lenovo <stamp>)`; `node …/scripts/claim.mjs <n> --status` prints `claimed (on origin/main as last fetched)`.
  2. [owner only — needs the second computer] AC7: on old-lenovo, `npm run queue -- --next-id` prints `n+1`.
- result: pass pending owner — both steps are owner only (a real push to GitHub `main`, and the second computer), so no live-checker agent ran and there is no evidence page; the steps above are the whole check.

## Not checked

- The real `github.com` fetch and push: GitHub's rejection text, credentials with `GIT_TERMINAL_PROMPT=0`, the auto-mode check on an agent's push.
- `--next-id` against the real `origin`.
- Remote-tracking refs are never pruned: a deleted `origin/feat/<id>-<slug>` left in this clone still blocks a renumber (errs toward refusing; untested).
- F14 on other git versions (the hook semantics were seen on git 2.47.0.windows.1 only).
- No e2e: no `src/scenes`, `src/ui`, `src/main.ts` or `e2e` path changed.

## Decisions applied after round 3 (5408e68, cfe2d75)

- The owner: "111 apply the denied-case fix by hand". F25 fixed in `.claude/skills/intent/SKILL.md` §4 step 4: "If the claim call itself is denied (it never ran), report the unclaimed sentence; if claim refuses or fails, report its own output, then the unclaimed sentence: …", rewrapped. Round 3's verdict was `rework` on F25 alone; with it fixed, nothing needs rework, so the verdict is `escalate` and `reviewed-commit` moves to cfe2d75.
- A fresh reviewer read 5408e68 against plan subtask 5, its Risks and spec B10/B12: agrees (the denied case is covered, "look for no other route" applies to both clauses, the non-race rejection case and the B12 sentence are unchanged). Its two LOW nits, "denied" confusable with the "(a hook, a permission)" rejection and the 122-character line, are applied in cfe2d75. Its note: plan Risks:91 says a denied call leaves the folder "committed locally", which it does not (claim never ran); the skill text promises nothing of the kind.
- **Coordinator, re-run** after 5408e68: `npm run verify` exit 0, 154 files, 2390 passed, 2 skipped, 17 warnings; `check:intent` FAIL only on the live check, 25 files, 1460 lines. After cfe2d75: the same counts; 25 files, 1462 lines.
- F26 (the sentence shown twice after a failed fetch) and F23 stay "Worth a look".

## Review of the merge of main (cafe1b4)

- The owner: "111 fetch a, merge main into 111 and 113". `main` (§112, §124) was merged into the branch, conflicts resolved to §112's homes: one fetch, `branch-copy-io.mjs`'s `fetchOrigin` (with `--prune`), used by the listing, `--next-id` and the claim; `hold.mjs` taken from `main`. B4's no-origin line was dropped by the first resolution and restored on request.
- **Coordinator, re-run** after cafe1b4: `npm run verify` exit 0, 167 files, 2524 passed, 2 skipped, 17 warnings; `check:intent` FAIL only on the live check, 81 files, 4864 lines; no conflict markers from the merge.
- A fresh reviewer read the merge: rework. Mutants M1, M2a, M2b, M4, M5 and M6 killed; M3 survived.
  - **F1 · MEDIUM** `scripts/hold.mjs:84` — B13's pointer line (`on main, not pushed: npm run claim -- <id> pushes it (on your request)`) was lost with `hold.mjs` taken from `main`, and its assertion with it. Needs rework: restore both.
  - **F2 · MEDIUM** `scripts/claim.mjs:173` — M3 (a failed fetch ignored) survives: no test runs the claim against an unreachable origin. Needs rework: add that test.
  - **F3 · LOW** `CLAUDE.md:110,120,33`, `REVIEW-POLICY.md:214,223`, `README.md:1161` — "One exception" and "the one push an agent may make" now sit beside §111's claim, a second exception. Decided a.
  - **F4 · LOW** `spec.md:49` — B4 still said the listing modes "never fetch". Decided a.
  - **F5 · LOW** — the merge commit does not record the tests it changed (pruning 91 → 81, the listing fetch, "is unclaimed until", the holder test). Needs rework: a Progress line.
- The owner: "111 F1 F2 F5, F3 a F4 a" (answered "yes"). F4 a is recorded in the spec's B4 and both Amendments sections; F3 a reads "A second exception (§111):" and "the one push an agent may make, besides `/intent`'s claim (§111)". F1, F2, F3 and F5 are fixed by hand (out of rounds).

- Fixed by hand in 7935995 and 11a8a55: F1 (`hold.mjs:85` prints the pointer line again; `holder.test.mjs` asserts `npm run claim -- 60`), F2 (`claim.test.mjs`, "an origin that cannot be fetched stops the claim: exit 1, says the id is unclaimed, pushes nothing (B4, B12)"), F3 a (`CLAUDE.md:33,120`, `REVIEW-POLICY.md:223`, `README.md:1161`; "One exception (§112)" kept where it names §112 alone), F5 (a Progress line). With them fixed nothing needs rework; the verdict stays escalate and `reviewed-commit` moves to 11a8a55.
- **Coordinator, re-run** at 11a8a55: M3 (`if (!fetched.ok) fail(` → `if (false) fail(`, `claim.mjs:173`) killed by the new F2 test alone (1 failed, 2524 passed); deleting F1's pointer line fails the hold test (1 failed, 10 passed); both restored by copy, status clean. `npm run verify` exit 0, 167 files, 2525 passed, 2 skipped, 17 warnings; `check:intent` FAIL only on the live check, 25 files, 1465 lines.

## Review of the merge of main (6f59274)

- The owner: "merge main into 111". `main` (§113 delivery with a moving main, §125 DORA metrics) was merged into the branch: `.claude/skills/intent/SKILL.md` kept both sides (§125's `found:` sentence, §111's claim steps), version 0.1.8; `scripts/main-sync-lib.mjs`, its test and `scripts/main-sync.mjs` (add/add) taken from `main`, with §111's `hasOrigin` put back.
- A fresh reviewer read the merge: rework. §111's code path is intact; `rebaseOntoOrigin` now passes `--no-autostash --no-update-refs` (neutral to safer for the claim, which refuses tracked changes). §113's delivery and §111's claim interact safely: neither rebases a pushed claim commit; a `main` left with an unpushed `Merge §N` or code commits is refused by the claim with `npm run deliver` named. Mutants M3, F1, N1, N2, N5, N7 killed; N3, N4, N6 survived.
  - **F27 · MEDIUM** `scripts/main-sync-lib.test.mjs` — taking `main`'s test file dropped §111's cases the plan asks for (`plan.md:477`, `:479`): `syncPlan('behind')` → `none`, every refused commit listed, five `assertSafePush` refusals, seven `pushRejection` samples. Needs rework: restore them.
  - **F28 · LOW** the merge's Progress entry said no test changed and that `main`'s file held §111's part. Needs rework: a correcting entry.
  - **F29 · LOW** `CLAUDE.md:123-124` — "Until §113, a `deliver` that stops on … needs `git merge --ff-only origin/main` first" is stale now that §113 fast-forwards. Needs decision.
  - **F30 · LOW** `README.md:1121-1127` — a duplicate of the §52 orchestrator paragraph, left by rework round 1 (196803a). Needs rework.
  - **F31 · LOW** an unclaimed draft (committed with `--commit-only`, offline) reaches `origin/main` through a delivery without the claim's check. Both specs allow it. Worth a look.
- The owner, after F27 and F28 were fixed as part of the merge: "111 F29 a, F30 by hand". F29 a is recorded in the plan's Amendments.
- Fixed in 373320d4 (F27: the cases restored inside §113's `describe` blocks, no names duplicated), d7621fda (F28) and b5cc3fa6 (F29 a: the two lines deleted; F30: the duplicate paragraph deleted). With them nothing needs rework; the verdict stays escalate and `reviewed-commit` moves to b5cc3fa6.
- **Coordinator, re-run** at b5cc3fa6: N3 (`kind === 'same' || kind === 'behind'` → `kind === 'same'`) killed by "a behind main has nothing local to send (§111)"; N4 (`break` after the first refusal) killed by "lists every refused commit, not only the first (§111)"; N6 (the exact-`PUSH_ARGS` check → `if (false)`) killed by "refuses every force, delete or other ref (§111)"; each 1 failed, 2641 passed, full suite, restored by copy, status clean. `npm run verify` exit 0, 170 files, 2642 passed, 2 skipped, 17 warnings; `check:intent` FAIL only on the live check, 24 files, 1324 lines.
- Live check: the steps above stand. For step 1, local `main` holds unpushed record commits under `intents/116-*` and `intents/126-*`; `git diff --name-only origin/main main` still lists only `intents/`, and the claim pushes them with the draft: expect them in its `pushed:` list.

## Earlier rounds

- r2: rework — F14, F17, F18, F13, F20, F21, F16 fixed, F19 decided a (eric@new-lenovo), F15 no action
- r1: rework — F10 (HIGH) and F1-F12 fixed in round 2

---
Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent, spec, plan and amendment match | findings (1): F23 |
| 2 | Tests prove the rule (mutants) | pass: 19 of 19 killed |
| 3 | No git outside a sandbox in tests | pass |
| 4 | No force, lease, `+` refspec or other ref | pass: push code unchanged |
| 5 | Docs and skills | findings (2): F25 (second reading), F26 |
| 6 | Lint cap, sizes | pass: 17 warnings, cap 17 |
| 7 | Merges cleanly with main | pass: `git merge-tree --write-tree main HEAD` clean (`fe91ec5`); against §113, add/add conflicts in `scripts/main-sync-lib.mjs`, `main-sync-lib.test.mjs`, `main-sync.mjs` |

## Type check

```
type-check: FAIL (intent 111, feature)
  error: A live check is owed and not recorded. Do the steps in intents/111-intent-ids-claimed-on-main/review.md → ## Live check, then set live_checked: <stamp> in intents/111-intent-ids-claimed-on-main/metadata.yml.
  note:  25 file(s), 1460 line(s) changed outside intents/.
```

## Mutants

| Mutant | Result |
| --- | --- |
| N2 `claim.mjs:152` abort removed | killed by "a renumber whose replay fails leaves main where it was… (F8)" |
| N4 `claim.mjs:219` `n < TRIES ?` → `true ?` | killed by "stops after 3 rejected tries with the draft committed locally" |
| N5 `claim.mjs:196` `fail(…)` → `throw e` | killed by the F8 test |
| F19a slug filter dropped | killed by "another slug on origin with the id, or this slug with another id… (F19)" |
| F19b `[...branches, ...remotes]` → `branches` | killed by "…: this draft's own branch on origin (F19)" |
| F19c id filter dropped | killed by "another slug on origin with the id… (F19)" |
| F21 old "Nothing was renumbered or rewritten." | killed by `claim-lib` "a non-race rejection says it renumbered or rewrote nothing…" and `claim` "a rejection that is not a race stops" |
| F10b, M26, M7, M8, M10, M11 (6), M18, M29, M33, N1 | killed (the reviewer; the same tests as round 2) |
| O1 slug keeps its `-`; O2 `slug === slug` → `!==` | killed by the F19 tests (the reviewer) |
| carried over: F10a (near-equivalent, F15), N6, N7 (equivalent) | not re-run |

## Verified myself vs. taken on trust

- **Reviewer:** HEAD af651bb; read `git diff d7b7daf..HEAD`, the full `claim.mjs` and its helpers; `npm run verify` exit 0, 154 files, 2390 passed, 2 skipped, lint 17; `check:intent` fails only on the owed live check (25 files, 1460 lines); 19 mutants on the full suite, restored by copy, `git status --short` clean; `sdlc:scan --sample-due auto --exclude 111` nth = 52, sampled: no. The scratchpad `mut/` folder was shared with the §112 reviewer; each result was checked for its paths and time.
- **Coordinator, re-run:** `npm run verify` exit 0, 154 files, 2390 passed, 2 skipped, 17 warnings; `npm run check:intent` FAIL only on the live check, 25 files, 1460 lines; N2, N4, N5, F19a, F19b, F19c killed by one test each and F21 by two, the same tests as the reviewer's; `git status --short` clean. Matches the reviewer and the implementer's Progress entry.
- **Coordinator:** the second reading (a fresh reviewer given the four hunks, the spec and the plan, reading `git show af651bb:`): agrees on hunks 1, 2 and 4; objection on hunk 3 (F25, F26).
- **Taken on trust:** rounds 1 and 2's verification of the code this rework did not touch (push guard, `main-sync`, the sandbox guard); the behaviour against the real remote.

## KonMari check

- Record: `konmari.md` (5987cb9), `outcome: kept`, base ded007a, three tidy-ups: 70b37c4 (`ownDir` reuses `trackedDir`, moved above it; its comment corrected), 80d4b8f (`queue-io.mjs`'s `node:` imports back at the top, as on `main`), 7b96d90 (`refusalText` uses the file's `S`). Proposed refactor: one home for `S` and the "on main, not pushed" hint, after §113.
- **Coordinator, re-run** `npm run verify`: 154 files, 2390 passed, 2 skipped, 17 warnings — the review's counts.
- **Coordinator, re-run** `npm run check:intent`: FAIL only on the owed live check, 25 files, 1460 lines.
- **Coordinator, re-run** the killed mutants on the lines the tidy-up touched, on the full suite, restored by copy, `git status --short` clean: M26 (`--status` by id prefix) killed by "--status says unclaimed when the other computer took the id under another slug (B12)"; `trackedDir` returning null killed by 11 tests; F21 by its two tests; M18 (`originTexts: []`, `queue-io.mjs`) by "counts origin's plan-history.md, which only origin has (B1)"; N2 by the F8 test.
- `scripts/size-baseline.json` unchanged (no budgeted file touched).
- **Reviewer's read** of `git diff ded007a..HEAD` only: within reach (the `queue-io.mjs` reorder reverses a line §111 itself moved), no behaviour change (`trackedDir` defined before every use, `--status` included; `ownDir` gives the same result; `${S}113` is the same text), no test, dependency or `eslint-disable` changed, principles 5-12 respected (6 improved), `konmari.md` accurate.
