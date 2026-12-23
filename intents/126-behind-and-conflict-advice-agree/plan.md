<!-- generated-by: heraklios/build-plan@0.3.0 -->
# §126 plan — The behind and conflict advice agrees everywhere, and never asks for a rebase a push cannot follow

Intent: [intent.md](intent.md)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

## Decisions

What you decide: Answer G1-G7 (or say all recommended), then `plan_approved`.

### Gaps

**G1. Where the advice comes from** (subtasks 1-2; Outcome "names the same next action")
a) one pure function, `behindAdvice({ id, reviewed, check })`, in a new `scripts/behind-advice-lib.mjs`, which `session-lib`, `inbox-lib`, `stops-lib` and `main-sync-lib` all call · b) the same function inside `session-lib.mjs` (`inbox-lib` already imports it for `branchFor`) · c) each lib keeps its own text, and only the table test keeps them in step
Recommend a: a rule has one home (architecture principle 6). A leaf module means `main-sync-lib` does not have to import the sessions view, and each module keeps one job (principle 12). → taken: a

**G2. A conflict on a branch that is not pushed and has no review** (the `behindAdvice` cases; the table test's rows)
a) the same route as every conflict: merge `main` in the worktree · b) a rebase is still allowed when `pushed` is `none` and no review is committed
Recommend a: with one route there is no `pushed` input and the table stays at the intent's four rows. A merge still pushes if the branch reaches `origin` later. A rebase stays something the owner can ask for, but no tool names it. → taken: a

**G3. What the conflict words are, and where they change** (subtasks 1 and 3)
a) the inbox item is `merge main into <id>` (kind `merge-main`); the `update from main conflict` stop says `merge main into <id>, then /drain`; the drain, auto and sessions skills, `CLAUDE.md` and `README.md` use the same phrase · b) the by-hand form, `merge main into §<id> by hand: conflict in <paths>`
Recommend a: it is the owner's request phrase, the same kind as `rebase <id>` before it. The shared sentence "a rebase, a conflict resolution and any other merge stay a maintainer's" already covers it, unchanged. → taken: a

**G4. The command in the delivery stop** (`conflictStop`, `REVIEW-POLICY.md` → "Merging"; subtasks 1, 3)
a) `git merge main` in the worktree · b) `git fetch origin && git merge origin/main`
Recommend a: `update-branch` merges the same side (§123 B2: "always the local `main`"). `deliver` has already synced `main` with `origin/main` before its merge (`syncMain`, deliver.mjs:88), and B14's ancestor check reads `main`. → taken: a

**G5. A branch that is behind, clean and reviewed** (the `behindAdvice` cases; subtask 1)
a) `update <id>` everywhere. §123 B19 is unchanged, and the sessions line adds that the update keeps the review and that `deliver` also merges the branch as it is · b) no inbox item; every place says "`deliver` merges it as is"
Recommend a: the smallest change. It keeps §123's accepted B19, and a clean update keeps the review (B14, B16). → taken: a

**G6. A behind branch whose check stopped before the conflict test** (`session holds it`, B2.3; `--no-merge-check`) (subtask 1)
a) a branch held by a session gets the merge-notice route, with inbox words `send §<id> the merge notice`; an unchecked one stays `update <id>` (the update reports any conflict itself) · b) a separate read-only `git merge-tree` per behind row, so the conflict is always known
Recommend a: no new git call, and the notice is the only route into an interactive session (update-branch skips it). → taken: a

**G7. Who sends the `/sessions` merge notice** (subtask 3)
a) the coordinator drafts it and sends it only on the owner's word (`send §<id> the merge notice`) · b) it sends the notice by itself, as step 3 does today, with the merge text in place of the rebase text
Recommend a: the intent's constraint says merges of intent branches "stay the owner's request". Today a notice the coordinator sends on its own starts a rebase that no owner asked for. → taken: a

### Weak points

- `npm run sessions` counts "behind" against `behindBase` (origin/main when it contains main), while the inbox and `update-branch` use the local `main`. A row that is behind `origin/main` only gets the check result `up to date`, so it is left out of the behind lines (the `origin/main moved` line covers it). This plan adds no test for that mismatch; it predates this intent (§113).
- The inbox does not read whether a branch is reviewed. Both conflict cases have the same inbox words (`merge main into <id>`). The "then `/review`: a new round" part appears only in the sessions line, the notice, the brief and the delivery stop *(G3)*. The table test pins the shared phrase, not identical full text.
- The `/sessions` skill's behaviour in a live coordinator session (whether it waits for the owner's word, G7) is prose. A doc test pins it; no run proves it.
- Every `[§123]` entry below was read on an unmerged branch, and its lines can move when §123 merges (subtask 0).

### Answers and amendments

- 2026-12-22T12:10Z eric@new-lenovo: "126 all recommended" — G1 a, G2 a, G3 a, G4 a, G5 a, G6 a, G7 a
- 2026-12-22T14:34Z eric@new-lenovo: "126 all recommended /auto 126" (review round 1, F1 a, F3 a, F4 a, F5 a):
  - F1: `behindAdvice` gains a by-hand action for `origin-ahead`, `diverged`, `in-progress` and `prior-merge` (words `update §<id> by hand: <reason>`, its own line head), read by the sessions lines and the inbox alike; the `/sessions` skill describes it, and says a dirty worktree is skipped until it is clean.
  - F3: `CLAUDE.md` says a merge notice is sent only for a conflict or a branch a session holds, on the owner's word (replaces the sentence in subtask 3).
  - F4: on the owner's `merge main into <id>`, the coordinator launches an implementer in the worktree to merge `main`, resolve, verify, commit and push the branch; past a review the result is a new round. The `/auto`, `/drain` and `/sessions` skills say so.
  - F5: every text of the conflict route verifies before it commits, as `update-branch` does (`git merge --no-commit main`, resolve, `npm run verify`, `git commit`, `npm run push-branch -- <id>`).
- 2026-12-22T17:43Z eric@new-lenovo: "/auto 126 F9 a, F10 a, F14 a" (review round 2, F9 a, F10 a, F14 a):
  - F9: rule 6 of `heraklios-implementer` in `.claude/agents/` and `.codex/agents/`, and the brief in `/spawn` step 5, carry the exception `/auto` step 10 has: only when launched for the owner's `merge main into <id>`, quoted in the brief, the implementer merges `main` into the intent's own branch, in its worktree, and nothing else. "Do NOT merge" stays.
  - F10: one meaning per phrase, in `CLAUDE.md`, `/sessions`, `/auto` and `/drain`. `merge main into <id>` launches the implementer; `send §<id> the merge notice` sends the notice. If a session holds the worktree when `merge main into <id>` arrives, the coordinator launches nothing and answers with the other phrase. `/sessions` drafts a notice only for held rows. This replaces the sentence of F3 above, and the held-worktree exception of the first rework.
  - F14: every text of the route says to resolve and `git add` the resolved files; on a red `npm run verify` the implementer commits and pushes nothing, leaves the merge in place and reports; `merge main into <id>` only starts the merge, and the run goes on with `/auto <id>` or `/drain`.
- 2026-12-22T21:27Z eric@new-lenovo: "126 yes", to the question whether the implementer's push list may name the merge asked for with `merge main into <id>`:
  - The five places that list when the implementer pushes gain "and after the merge you asked for with `merge main into <id>`" (each in its own person: "a maintainer asked for" where the text speaks of the maintainer): `CLAUDE.md` ("Three callers push, nobody else"), `README.md`, `scripts/session-lib.mjs`, `tools/orchestrator/orchestrator-lib.mjs` and `.claude/skills/spawn/SKILL.md`. Rule 6 of both implementer definitions already carries the exception; its timing sentence must not contradict it. `scripts/behind-advice-docs.test.mjs` pins all of them.
- **2026-12-22, eric@new-lenovo: "126 a by hand"** (round 3, F1, F5 and F6). Done by hand after the third round, then a fresh review of this change only. In `/auto`, `/drain` and `/sessions`, and in `CLAUDE.md`'s sentence about `merge main into <id>` for the second point:
  - **F1:** while a merge is open in the intent's worktree, `/auto` and `/drain` write and commit nothing there. They stop and say so, until the merge is finished on a green `npm run verify` or aborted on the owner's word.
  - **F5:** `merge main into <id>` launches nothing while an agent the coordinator launched still works in that worktree. It waits until that agent ends.
  - **F6:** once the merge is pushed, the coordinator clears `auto_stopped`, so `/drain` goes on as well as `/auto <id>`.
  - Each sentence is pinned by a test.
- 2026-12-23T08:43Z eric@new-lenovo: "126 F7 b, draft the fix intent" (review round 4, F7 b): the branch ships as it is; §138 makes a tested command decide what a pushed merge clears, and takes F4, F5 and F8 with it.

## Goal

When `main` moves past an open intent branch, five places name one next action, from one function: `npm run sessions` (its behind lines), `npm run inbox` (also the "Waiting on you" section of `sessions`), the `/sessions` skill, §113's delivery stop (`conflictStop`) and the spawned `CLAUDE.local.md` brief. The four cases are:

- **behind and clean, no review:** `update <id>`, a merge of `main` by `update-branch`;
- **behind and clean, reviewed:** `update <id>`; the review stays valid, and `deliver` also merges the branch as it is *(G5)*;
- **behind and conflicting, no review:** `merge main into <id>`: merge in the worktree, resolve, verify, push-branch *(G2, G3)*;
- **behind and conflicting, reviewed:** the same, then `/review` for a new round.

No tool advises `git rebase` for an intent branch. The conflict route ends in a merge commit on top of the pushed tip, which `npm run push-branch` fast-forwards and does not reject. §123's `update-branch` behaviour is unchanged.

## Risks

- **Tests that pass whatever the code does.** A test that only checks each surface contains "merge" would pass on "merge … do not rebase … git rebase origin/main". The table test compares the actual output of each surface with `behindAdvice`'s `say` for the same case, and asserts `not.toMatch(/git rebase|\brebase \d/)` on every output.
- **Fall-through in the case selection.** `behindAdvice` picks its case from a table of `[test, advice]` rows, first match returns, like `UPDATE_REASONS`. An unknown `check.result` falls back to `update <id>` and never to a conflict route. A test covers each row and the fallback.
- **Stale line citations.** The `[§123]` entries come from a branch that is not merged yet. Subtask 0 re-reads them on the base after §123's merge.
- **Sentence-identity tests.** `update-rules-docs.test.mjs` pins the B21 sentence in four files and forbids "coordinator/drain/auto rebases". This plan leaves that sentence untouched. A new doc test must not catch `REVIEW-POLICY.md`'s own `git rebase origin/main` for `main`'s unpushed commits (§113 B3, `[§123] REVIEW-POLICY.md:272`), which rebases `main`, not an intent branch.
- **The lint cap.** The new module and its tests add no warnings. `verify` prints the count.
- **Tier.** The diff touches `.claude/skills/**` and `REVIEW-POLICY.md`, so the change is **Reviewed** by paths, with `## Read before approving`.

## Verified against the codebase

Re-read on `main` at `2d0f6f82` (`main` has since moved to `8af6d408`, two §116 `metadata.yml` commits; no cited file changed). Code that exists only on §123's branch was read at **§123 branch at `188ea28`** (merge base `fcd033aa`). Each entry is marked `[main]` or `[§123]`.

- `[main] scripts/session-lib.mjs:315-325` — `behindLines(rows)`: `Behind main (rebase before review): …` (322) and `Behind main, reviewed (deliver merges it as is; do not rebase): …` (323), split on `r.reviewed` (S1)
- `[main] scripts/session-lib.mjs:367-369` — brief: "If you are told `main` moved and no review is committed yet, rebase this branch on it and re-run `npm run verify`. Once a review is committed, do not rebase…" (S1)
- `[main] scripts/main-sync-lib.mjs:214-227` — `conflictStop`, branch case: "Run these in the intent's worktree:\n  git fetch origin && git rebase origin/main\n  (resolve …, git rebase --continue)" (S1)
- `[main] scripts/main-sync.mjs:181-199` — `onMergeConflict` calls `conflictStop` (198); `[main] scripts/deliver.mjs:88` runs `syncMain` before the branch merge (187) (S1, S4)
- `[main] scripts/sessions.mjs:56-65, 77, 88, 100-105` — `isReviewed` (attest/escalate on the branch's review.md), the row's `pushed` and `reviewed`, `behindLines(rows)` then `waitingSection(loadInbox(root))` (S2)
- `[§123] scripts/inbox-lib.mjs:40-44` — `ID_WORDS`: `behind`/`rebase` → `rebase ${id}`, `conflict` → `` rebase ${id}, then `/drain` ``, `update` → `update ${id}` (S1)
- `[§123] scripts/inbox-lib.mjs:134-142` — `updateItem`: `would update` → `update` (none if covered, 139); `conflict` → kind `rebase`, stop `…; conflict in <paths>` (140); `BY_HAND_SKIPS` → `update §<id> by hand` (141); other skips (e.g. `session holds it`) → `update <id>` (142) (S1)
- `[§123] scripts/inbox-lib.mjs:9-25, 158` — `RANKS` (`rebase: 8`) and the doc comment "a `rebase <id>` item" (S1)
- `[§123] scripts/stops-lib.mjs:50-53` — `CONFLICT = ['update from main conflict']`, comment "only a maintainer's rebase clears it" (S1)
- `[§123] scripts/inbox-io.mjs:49-71, 80` — `loadInbox`: rev-list per branch against `main`, `row.update = checkedUpdate(...)` per behind row (69-71), `inboxItems(…, { behind, … })` (S2)
- `[§123] scripts/update-branch-lib.mjs:48, 62-73` — the `session` skip comes before the merge-tree conflict test (69) (S1, G6)
- `[main] scripts/push-branch-lib.mjs:49-54` — `rejected`: "push-branch never forces" (S4)
- `[main] .claude/skills/sessions/SKILL.md:30-44, 51-55` — "Each merge makes the others rebase" (33); step 3's two lines and the notice "Rebase `<branch>` on main and re-run `npm run verify`" (34-38); "After a merge … send or draft the rebase notice" (53) (S3)
- `[§123] CLAUDE.md:207-208` — "brings clean branches up to date (`npm run update-branch`) and sends a rebase notice only for a conflict" (S3)
- `[§123] .claude/skills/drain/SKILL.md:113-118` — "a conflict shows in the inbox as `rebase <id>`, for a maintainer to ask for: the drain never rebases and never resolves a conflict" (S3)
- `[§123] .claude/skills/auto/SKILL.md:122, 207-209` — the resume row "the maintainer rebases (their own request)…"; step 5 1a "You never resolve it; the maintainer rebases" (S3)
- `[§123] REVIEW-POLICY.md:279-285` — "commands to run in the worktree (`git fetch origin && git rebase origin/main`, resolve, `npm run verify`, then `/review <branch>`: a new round)" (S3)
- `[§123] README.md:1207, 1209, 1233` — `rebase <id>, then /drain`, `` `rebase <id>` `` with the paths, "as a conflict (`rebase <id>`)" (S3)
- `[§123] intents/123-auto-update-branch-from-main/spec.md:200-220` — B19 (inbox items per check result) and B20 (`CONFLICT` words `rebase <id>, then /drain`, rank `unblock`) (S1)
- `[main] scripts/session-lib.test.mjs:415-424` — pins both current behind lines (S1)
- `[main] scripts/main-sync-lib.test.mjs:161-165`; `[main] scripts/deliver-sync.test.mjs:329, 704-708` — pin `git fetch origin && git rebase origin/main` and the reviewed line (S1, S2)
- `[§123] scripts/inbox-lib.test.mjs:88, 149, 206-208, 231, 237`; `[§123] scripts/inbox-update.test.mjs:37-38` — pin `rebase 1` / `rebase 5` and `` rebase 1, then `/drain` `` (S1, S2)
- `[§123] scripts/update-rules-docs.test.mjs:7-26, 108-111` — the B21 sentence in four files, no "coordinator/drain/auto rebases", "the drain never rebases and never resolves a conflict" (S3)
- `[§123] scripts/test-support/sandbox-git.mjs:16` — `sandboxGit(root)`, the sandbox helper for S4 (S4)

## Where this goes

- **Modules touched:**
  - `scripts/session-lib.mjs` (`behindLines`, `sessionBrief`), `scripts/inbox-lib.mjs` (`ID_WORDS`, `updateItem`), `scripts/stops-lib.mjs` (comment), `scripts/main-sync-lib.mjs` (`conflictStop`), `scripts/inbox-io.mjs` (exports the behind checks), `scripts/sessions.mjs` (passes each row's check);
  - their tests;
  - `.claude/skills/sessions/SKILL.md`, `.claude/skills/drain/SKILL.md`, `.claude/skills/auto/SKILL.md`, `CLAUDE.md`, `REVIEW-POLICY.md`, `README.md`.
- **New modules:**
  - `scripts/behind-advice-lib.mjs` — the next action for an intent branch behind `main`, per case, in the words every tool prints *(G1)*;
  - `scripts/behind-advice.test.mjs` — the four-case table across the surfaces;
  - `scripts/behind-route.test.mjs` — the conflict route followed in a sandbox with a bare origin.
- **Why there:** this is kit tooling in `scripts/` (principle 4). The advice gets one pure home that the libs read (principle 6), and the git work stays in the `-io`/CLI files.
- **Budget lines:** none. The largest file touched is `session-lib.mjs` at 371 lines, and no file passes 500.

## Subtasks

0. **Re-read.** On the branch's base, after §123 has merged, re-read every entry under "Verified against the codebase", the `[§123]` ones on `main` now. Note a moved line in `## Progress`; a changed meaning stops (`spec or plan amendment needed`). Also confirm that §123's merged `inbox-lib`/`stops-lib` still carry B19/B20 as cited.
1. **The advice and the pure surfaces.**
   - First write `scripts/behind-advice.test.mjs` (Tests, T1) against today's `behindLines`, `inboxItems`, `sessionBrief` and `conflictStop`. Run it, and record its failure in `## Progress` (not committed red).
   - Add `behind-advice-lib.mjs`: `behindAdvice({ id, reviewed, check })` → `{ action, say, clause }`. Its first-match table:
     - `conflict` → `merge-main`, `merge main into <id>`, plus "then `/review`: a new round" when reviewed *(G2, G3)*;
     - `skipped/session` → `notice`, `send §<id> the merge notice` *(G6)*;
     - `would update`, or anything unknown → `update`, `update <id>`, with "keeps the review; deliver also merges it as is" when reviewed *(G5)*;
     - `up to date`, `no-own-commits`, `holder` → null.
   - It also exports `NOTICE` (the merge-notice text), `CONFLICT_COMMANDS` (the worktree commands: `git merge main`, resolve, `git commit`, `npm run verify`, `npm run push-branch -- <id>`) *(G4)* and `LINE_HEADS`.
   - `behindLines(rows)` groups rows by `behindAdvice(row)` into one line per action and review state, for example `Behind main, reviewed, conflicts (merge main into <id>, then /review: a new round): §4 (-1)`.
   - The brief's last bullet says: on the owner's merge notice, `git merge main` in this worktree, never a rebase (push-branch never forces), resolve, verify, commit, push-branch. A clean merge keeps a committed review (§123 B14); a resolved conflict after a review is a new round.
   - `conflictStop`'s branch case prints `CONFLICT_COMMANDS` and keeps "then /review <branch> (a new round…)" *(G4)*.
   - In `inbox-lib`, the conflict kind becomes `merge-main` and the words come from `behindAdvice` (`RANKS['merge-main'] = 8`). `ID_WORDS.conflict` becomes `` merge main into <id>, then `/drain` ``, and `behind` (no check) becomes `update <id>`. The `stops-lib` comment changes to match *(G3)*.
   - Update the pins at `session-lib.test.mjs:415-424`, `main-sync-lib.test.mjs:161-165` and `inbox-lib.test.mjs:88, 149, 206-208, 231, 237`.
2. **The IO wiring.**
   - `inbox-io.mjs` exports `behindChecks(root, { noMergeCheck })`, the `{ id, behind, update }` rows of today's 65-71. `loadInbox` takes `{ behind }` precomputed (so the check runs once per `sessions` call).
   - `sessions.mjs` calls `behindChecks` once and puts `check` on each row by id. Rows with no check (closed, elsewhere, behind only `origin/main`) get none and stay out of the lines. It passes the same rows to `loadInbox`.
   - Update `inbox-update.test.mjs:37-38` (`merge main into 5`) and `deliver-sync.test.mjs:329` (`git merge main`) and `704-708` (the reviewed and clean line).
3. **The text in its places.**
   - `/sessions` step 3 and "After a merge" print the lines as `LINE_HEADS` has them. A merge notice is drafted only for the `merge-main` and `notice` rows and sent only on the owner's word *(G7)*. "Each merge makes the others rebase" becomes "…need an update".
   - `CLAUDE.md:208` becomes "sends a merge notice (`merge main into <id>`) only for a conflict, on the owner's word" *(G3, G7)*.
   - Drain §3 (`merge main into <id>`). The auto resume row and step 5 1a: "the maintainer asks for `merge main into <id>`; past a review, the resolved merge is a new round (B14 accepts only a clean merge)".
   - `REVIEW-POLICY.md` → "Merging", with the worktree commands from `CONFLICT_COMMANDS` *(G4)*, and `README.md` 1207, 1209, 1233.
   - The B21 sentence stays byte-identical.
   - Add the doc test (T4).
4. **The route, end to end.** `scripts/behind-route.test.mjs` (T5). Then `npm run verify`, `npm run check:intent`, and set `status: in-review`.

## Tests

- **T1 (failing first), `scripts/behind-advice.test.mjs`.** A table over the four cases `{ reviewed, check }`:
  - clean, unreviewed: `would update`;
  - clean, reviewed;
  - conflict `['a.txt']`, unreviewed;
  - conflict, reviewed.

  For each case:
  - `behindLines([row])[0]` contains `behindAdvice(case).say` with the id;
  - the `inboxItems` behind item's `answer` equals `say`, or there is no item when covered and clean;
  - for the conflict cases, `conflictStop({ branch, … })` (reviewed) and `sessionBrief` contain `git merge main` and `npm run push-branch`;
  - every output fails `/git rebase|\brebase \d|rebase <id>/`.

  It fails today: the line says `rebase before review` where the inbox says `update 1`, the reviewed conflict line says `do not rebase` where the inbox says `rebase 1`, and `conflictStop` contains `git rebase origin/main`.
- **T2, `behind-advice-lib` unit.**
  - Each table row is first-match: a `conflict` check that is also reviewed never yields `update`.
  - The unknown result `refused` yields `update`, not `merge-main`.
  - `up to date` and `no-own-commits` yield null.
  - `session` yields `notice`.
  - Mutating any row's test or text fails one assertion.
- **T3, the libs.**
  - `behindLines` gives one line per group and ids in the input's order; a closed row is left out.
  - `ID_WORDS.conflict` equals `` merge main into 1, then `/drain` ``.
  - The conflict item has kind `merge-main` and rank 8.
  - The `update from main conflict` stop is still rank `unblock` (B20 unchanged).
  - `conflictStop` with no branch is unchanged (the `origin/main` case: `npm run deliver -- 7`, no `/review`).
- **T4, `scripts/behind-advice-docs.test.mjs`.**
  - `.claude/skills/sessions/SKILL.md` contains each of `LINE_HEADS` and `NOTICE`, and not `` Rebase `<branch>` ``.
  - The drain and auto skills, `CLAUDE.md` and `README.md` contain `merge main into <id>` and not `` `rebase <id>` ``.
  - `REVIEW-POLICY.md`'s "Merging" conflict sentence contains `git merge main` and not `git rebase origin/main`. The test targets that sentence only (§113 B3's rebase of `main` stays).
  - The existing `update-rules-docs.test.mjs` stays green unchanged.
- **T5, `scripts/behind-route.test.mjs`** (`sandboxGit`, a bare origin).
  - Intent B is pushed and reviewed (attest) and conflicts with `main`. `npm run deliver -- B` stops at `merge` with `git merge main`.
  - Following those commands in B's worktree, with the conflict resolved by the test, then `npm run push-branch -- B` exits 0 (`pushed`, not `rejected`).
  - The negative control: `git rebase main` on a copy, then `push-branch` exits 1 (`rejected`), which proves the test can tell the difference.
  - `npm run inbox` for a clean unreviewed intent A says `update A`, and `npm run sessions` prints A under the clean line with the same words.
- **The mutation check** for `/review`: swapping two rows of `behindAdvice`'s table, or putting `rebase` back in any text, fails T1 or T2.

## Validation

- `npm run verify` green
- `npm run check:intent` PASS (or ROUTE with a reason recorded in review.md)
- `npm run e2e`: not called for (no `src/scenes/**`, `src/ui/**`, `src/main.ts` or `e2e/**`)
- Live check: owed (rule 3). The whole route, from the delivery stop's advice through a hand merge to `push-branch`'s acceptance and the next delivery's rule 1, is runtime behaviour across four commands in a real repo with a bare origin. Rule 1 does not apply (no `src/` UI paths) and neither does rule 2 (no `.claude/settings.json`). The draft steps run in a disposable clone of the branch, with a bare origin made beside it and the real `origin` push URL disabled:
  1. `agent`: make intent A (clean, unreviewed, pushed) and B (attest review committed, pushed, conflicting with a new `main` commit). `npm run sessions` and `npm run inbox` print the same action for each: `update <A>`; `merge main into <B>` with "then /review: a new round". Neither output contains `rebase`.
  2. `agent`: `npm run deliver -- <B>` stops at `merge` and names `git merge main`, the paths and `npm run push-branch -- <B>`. Nothing on `main` or `origin` changed.
  3. `agent`: follow those commands in B's worktree. `npm run push-branch -- <B>` prints `pushed` and exits 0.
  4. `agent`: `npm run deliver -- <B> --dry-run` now stops at `unreviewed-changes`, naming the resolved merge (`not a clean merge of main`), which is the new round the advice named.
  5. `agent`: `npm run spawn` a third intent in the clone. Its `CLAUDE.local.md` names `git merge main` and no `git rebase`.

## Assumptions I made

- The conflict route is the intent's: merge `main` in the worktree, resolve, new review round (the owner's practice since §123). The plan writes it as `git merge main` followed by `npm run push-branch` *(G4)*.
- "Already on `origin`" needs no `pushed` input once no case advises a rebase *(G2)*. `sessions.mjs`'s `pushed` column is left unused here.
- A clean hand merge by a spawned session on the owner's notice passes §123 B14 like an `update-branch` merge (two parents, P2 in `main`, the clean merge-tree's tree), so the brief can say it keeps a committed review. T5 does not cover this case. `/review` should check it against `deliver-lib.mjs`'s B14 code.
- The B21 sentence ("a rebase, a conflict resolution and any other merge stay a maintainer's") already authorises `merge main into <id>` as a maintainer's request, so `intents/README.md` → "Who edits what" and `sdlc.md` do not change.
- `README.md` is changed only where it quotes inbox words. That is documentation, not a rule; the tier comes from the skills and `REVIEW-POLICY.md`.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->

**Subtask 0 (2026-12-22, base `566b8d87`).** Every "Verified against the codebase" entry re-read on the
branch's base, the `[§123]` ones included. No meaning changed; §123's merged `inbox-lib` and `stops-lib`
carry B19 and B20 as cited. Moved lines (cited -> now):

- `main-sync.mjs` `conflictStop` call 198 -> 201 (`onMergeConflict` at 184); `deliver.mjs` `syncMain` 88 -> 90, branch merge 187 -> 188
- `sessions.mjs` the row's `pushed` 77 -> 80
- `main-sync-lib.test.mjs` 161-165 -> 184-188
- `CLAUDE.md` 207-208 -> 209-210; `REVIEW-POLICY.md` 279-285 -> 285-288; `README.md` 1207, 1209, 1233 -> 1220, 1222, 1245-1246
- the other entries are where cited (within the function or paragraph)

Seen and not in the plan's list: `.claude/skills/auto/SKILL.md:84`, `.claude/skills/live-check/SKILL.md:34`
and `intents/README.md:209` say "rebase it first" for a branch cut before §110. Left unchanged.

**Subtask 1 (2026-12-22, `7860d8e0`).** T1 was run first, against today's code, with its own
stand-in for `behindAdvice`'s words: 10 failed, 4 passed (`Behind main (rebase before review): §1 (-2)`
where `update <id>` was expected; `rebase 1` where `merge main into 1` was; `conflictStop` had no
`git merge main`; the reviewed line said `do not rebase`). Then `behind-advice-lib.mjs` and the pure
surfaces. 192 tests in 7 files. Notes: the update line reads `Behind main (update <id>)` with no "clean"
label (skips such as origin-ahead land there without a conflict check). A session-held behind branch is
inbox kind `merge-notice`, rank 8 (`RANKS`). `main-sync-lib.test.mjs` also pinned the brief's rebase
sentence (line 246), updated. The plan's table sends the by-hand skips to `update <id>`, while the inbox
keeps `update §<id> by hand: <reason>` for them: the two differ there, outside the four cases.

**Subtask 2 (2026-12-22).** `behindChecks` and `loadInbox({ behind })`; `sessions.mjs` checks once, only
for the table (not `--json`). Diverged in `deliver-sync.test.mjs` (the §511 test): its branch is behind
`origin/main` only, which by the plan prints no behind line, so the test now asserts that with the `±main`
`-1` (F11), then fast-forwards `main` and asserts the reviewed, clean line. The branch is also pushed in
the test: the check rows come from the queue, which lists an intent from `main` or `origin` only, so a
worktree whose intent is on neither gets no behind line.

**Subtask 3 (2026-12-22).** The sessions, drain and auto skills, `CLAUDE.md`, `REVIEW-POLICY.md` and
`README.md` (also: the inbox's `send §<id> the merge notice` item). The B21 sentence is unchanged.
T4 `behind-advice-docs.test.mjs`, 7 tests; `update-rules-docs.test.mjs` green unchanged.

**Subtask 4 (2026-12-22).** T5 `behind-route.test.mjs`, 3 tests: the test runs the commands parsed from
the delivery stop, then `push-branch` exits 0; the rebase control is `rejected`; inbox and sessions name
`update 7` and `merge main into 8`. The sandbox intents carry a test file, so deliver's `check:intent`
precondition passes, and intent 7 is pushed. `verify` is left to the coordinator (memory).

**Close (2026-12-22).** Run one file set at a time, not the full suite: 19 files with 349 tests, then
`deliver-sync`, `deliver-update`, `inbox-io` and `holder` with 59 tests, all passed. `npm run lint`: 0
errors, 17 warnings (the cap). `npm run verify` not run here.

**Rework after review round 1 (2026-12-22).** Commits `fd6632f4` (F1), `bf07ebed` (F2), `267950fa` (F3),
`d578e594` and `c6690e33` (F4), `bd00dd85` (F5).

- F1: `behindAdvice` has a `by-hand` action for `origin-ahead`, `diverged`, `in-progress` and `prior-merge`
  (`update §<id> by hand: <reason>`, two new line heads); each intent on the sessions line carries its
  reason. `inbox-lib` dropped `BY_HAND_SKIPS`; item text, kind and rank are unchanged. The `/sessions` skill
  and the README say so. Proven by `behind-advice.test.mjs` (the by-hand table), `behind-advice-lib.test.mjs`
  and `behind-advice-docs.test.mjs` (12 failed before the code).
- F2: T4 pins `/auto`'s resume row and step 5 item 1a, and forbids bare rebase wording. With M9 in place
  `behind-advice-docs.test.mjs` had 2 failed, 7 passed; restored by copy.
- F3: the `CLAUDE.md` sentence, pinned in `behind-advice-docs.test.mjs`.
- F4: `/auto` (resume row, step 5 item 1a, step 10's exception), `/drain` and `/sessions` carry one sentence
  on who merges, pinned in `behind-advice-docs.test.mjs`.
- F5: the route is `git merge --no-commit main`, resolve, `npm run verify`, `git commit`, push-branch.
  `behind-route.test.mjs` follows the printed commands through a conflict to `pushed`.
  `update-branch.test.mjs` (B14) has two new cases: a clean hand merge, with git's default message and with
  `--no-commit` then `git commit`, is a clean update (F8 too).
- F6, F7: left as they are.

Tests: `behind-*`, `session-lib`, `sessions`, `inbox-*`, `main-sync-lib`, `deliver-sync`, `deliver-update`,
`stops-lib`, `update-*`, `*-docs`, `spawn-intent`, `review-layout`, `architecture-rules`: 23 files, 490
passed. Lint: 17 problems (0 errors, 17 warnings), the cap. `npm run verify` not run (left to the
coordinator). `check:intent`: FAIL, one error, "A live check is owed and not recorded" (round 1's
`review.md` says `live-check: owed`; the gate is the maintainer's).

Divergences and open points: the `/sessions` skill also says that for a held worktree
`merge main into <id>` sends the notice (no implementer goes into a worktree a session holds). The
`heraklios-implementer` agent definitions (`.claude/`, `.codex/`) still say an implementer never merges;
they were not changed, so the brief of the implementer launched on `merge main into <id>` has to name that
request. Round 1's live-check step 3 now follows the new command order.

**Rework after review round 2 (2026-12-22).** Commits `347523a6` (F9), `e619453d` (F14), `2b0c8a77` (F10 and
F14, the skills and `CLAUDE.md`), `1c60092c` (F11 and the pins for F9, F10 and F14).

- F9: rule 6 of both `heraklios-implementer` definitions and the brief in `/spawn` step 5 carry one sentence:
  never merges, except when launched for the owner's `merge main into <id>`, quoted in the brief, into the
  intent's own branch, in its worktree, and nothing else. The frontmatter `description:` of the `.claude`
  agent said it never merges; it now says it merges only as rule 6 allows. The launch sentence in `/auto`,
  `/drain` and `/sessions` says the brief quotes the owner's words, which the condition needs.
- F10: `merge main into <id>` launches the implementer, or for a held worktree launches nothing and answers
  `send §<id> the merge notice`. `/sessions` drafts a notice for held rows only, in step 3 and "After a
  merge". The `CLAUDE.md` sentence replaces the F3 one. The printed words, the inbox and the spawned brief
  needed no change for this.
- F14: `CONFLICT_COMMANDS` has `git add <resolved files>`; a new `RESOLVE_ANY` is the one wording for the
  notice and the brief; `conflictStop` prints the same resolve line as before. `REVIEW-POLICY.md` and the
  three skills have the step. The skills say what a red verify does and that the phrase only starts the merge.
- F11: the loose sentences are pinned, the brief through `sessionBrief`.
- F12: the `git commit` item only: the route now says `git commit --no-edit`, since F14 edited the same
  lines and the fix is a word. The fast-forward case and `npm ci` are left. F13: left.

Tests: before the code, `behind-advice-docs` had 10 failed, 8 passed. On the final code 19 files, one vitest
process each, 397 passed (`*-docs`, `behind-*`, `session-lib`, `inbox-*`, `main-sync-lib`, `stops-lib`,
`spawn-intent`, `review-layout`, `architecture-rules`, `deliver-sync`). `eslint`: 0 errors, 17 warnings.
`check:intent`: FAIL, only the owed live check. Full suite, `verify`, build and e2e not run.

Mutants, each alone and restored by copy, 40 of 40 killed. S8 and S9 (the brief test), D10 (the held-row
test), D13 (the `REVIEW-POLICY.md` test), D15 and D16 (the README test). D8's sentence is gone: the
equivalent puts `merge main into <id>` back as a second word for sending the notice (held-row test). D9's
is now "row draft no notice", turned to drafting one (held-row test). The others: the exception widened in
each of its four texts, a held worktree launched into anyway (five places), a draft for a row that is not
held, `git add` dropped (list, notice, stop, each skill, policy), committing on a red verify (four places),
the phrase resuming the run, the brief no longer quoting the words, and `--no-edit` dropped.

Not changed: `CLAUDE.md` "A spawned session ... never merges" and the brief's "Do not merge into `main`"
speak of a session, which merges `main` into its own branch on the notice; the orchestrator's implementer
brief keeps "Never merge", since its button is not the launch for that phrase. The konmari and live-checker
"never merge" lines concern other agents.

Follow-up, same day: the F9 exception now includes the push that the F4 amendment decided ("pushes that
branch with `npm run push-branch -- <id>`, and does nothing else"), with the `/spawn` brief in the second
person and both forms pinned. Push limits are unchanged. `/auto`, `/drain` and `/sessions` did not contradict
it. Five mutants killed: the push dropped from each of the three texts, "never forced" dropped from each
definition. The general timing lists (after a Progress or `in-review` commit) are unchanged.

Follow-up, same day ("126 yes"): the five push lists (`CLAUDE.md`, `README.md`, the spawned brief, the
orchestrator brief, `/spawn` step 5) name the merge asked for with `merge main into <id>`, "a maintainer" or
"the owner" as each text speaks. Rule 6's timing sentence does not contradict its exception: unchanged.
One new pin, five mutants (the new words dropped from each place) killed. 30 test files that read a changed
file, one process each: 740 passed. Full suite and `verify` not run.

**By hand after round 3 (2026-12-22, "126 a by hand").**

- F1: one sentence in `/auto` (top of step 1, item 1a's skip bullet, step 9), `/drain` (step 1) and `/sessions`:
  nothing is written or committed while a merge is open in the intent's worktree (`MERGE_HEAD`). Checked in a
  throwaway repository with a linked worktree: the command exits 0 with a commit on a conflicted and on a
  resolved, uncommitted merge, and 1 before the merge and after `git merge --abort`.
- F5: one sentence beside the held-session rule in the three skills and in `CLAUDE.md`.
- F6: written (option a, not a new rule: decision F4 already says so). The three skills say the coordinator
  clears `auto_stopped` once the merge is pushed. `/auto`'s resume text says an `attest` or `escalate` review is
  past when `npm run deliver -- <id> --dry-run` names a later merge as `not a clean merge of main`, and the next
  round is then `auto_round` + 1. Checked in sandboxes: a clean update merge is accepted, a resolved conflict is
  named (attest and escalate), and a `rework` review stops on its verdict. With the stop set `canMove` is false
  and the inbox says `merge main into 1`; cleared, `canMove` is true and the inbox is empty.
- F1, drain: `/drain` also says such an intent has stopped for this drain and is named in its last output.
- F6 and the drain clause: two new tests and one changed pin, seen failing first; 13 more mutants killed. The
  same ten test files: 233 passed.

Tests: three new, seen failing first; 20 mutants killed (each sentence dropped or turned round, per place).
Ten test files that read a changed file, one process each: 231 passed. Full suite and `verify` not run.


After the review of the by-hand change (2026-12-22): only `update from main conflict` is cleared and any other
stop stays; the past review is the one of round `auto_round`; the three places that limit the dry run allow the
resume check. One new test and two changed pins, seen failing first; 12 mutants killed; the same ten test files,
234 passed.

Correction (2026-12-22): the stop is also cleared when the merge makes the review of round `auto_round` past, so
`live check owed`, `ready for /deliver` and `escalate` lead to the new round decision F4 asks for. The pin failed
first; the condition dropped in each of four places is killed; ten test files, 234 passed.
