<!-- generated-by: heraklios/review@0.4.0 -->
# Round 2 (history) — The behind and conflict advice agrees everywhere, and never asks for a rebase a push cannot follow

**What changed.** One small module decides what to do with a branch that is behind `main`. The sessions view, the inbox, the delivery stop, the spawned brief and the skills use its words. Since round 1 it also has a "by hand" answer, and the skills say who does a requested merge.

**Verdict.** rework — 4 findings need rework, 3 of them your decision.

**You.** Nothing open: F9, F10 and F14 are answered below. The next round is the third and last of this run.

- verdict: rework
- tier: reviewed
- reviewed-commit: 2fab2c46
- round: 2
- sampled: no
- run: auto
- live-check: owed
- diff-read: not-needed

## Findings

**F9 · MEDIUM** `.claude/agents/heraklios-implementer.md:31,35`, `.codex/agents/heraklios-implementer.toml:15-17`, `.claude/skills/spawn/SKILL.md:54` — the agent that F4 sends to merge is told by its own definition never to merge.
- The definition says "Do NOT merge" and "an implementer never merges". `/spawn` step 5's brief says "the coordinator may merge `main` into the branch … you never do".
- Only `/auto` step 10 has the exception. An implementer launched outside `/auto`, from `/sessions` or `/spawn`, gets no exception at all.
- The likely harm is an agent that stops and reports. No text lets an agent merge without your words.
- F4 names only the three skills, so changing the definitions widens the plan (second reading).

Needs decision:
a) add to rule 6 of both definitions, and to `/spawn`'s brief, the exception `/auto` step 10 already has: only when launched for the owner's `merge main into <id>`, quoted in the brief, it merges `main` into the intent's own branch, in its worktree, and nothing else. Pin all three in `scripts/behind-advice-docs.test.mjs`, and keep "Do NOT merge" (`scripts/update-rules-docs.test.mjs:49` pins it) · b) leave the definitions, and only have the skills say that the brief quotes the owner's words
Recommend a: an agent that reads "never merges" in its own definition may refuse whatever the brief says. → taken: a

**F10 · MEDIUM** `CLAUDE.md:210`, `.claude/skills/sessions/SKILL.md:49-60,80-81`, `.claude/skills/auto/SKILL.md:122,209`, `.claude/skills/drain/SKILL.md:119` — `merge main into <id>` has two meanings, because F3's sentence and F4's rule disagree.
- `CLAUDE.md` says those words send a merge notice for a conflict. The skills say they launch an implementer.
- `/sessions` tells the coordinator to draft a notice for every `merge main into <id>` row. It then says no session holds such a row and an implementer does the merge, so that draft has no reader.
- For a worktree a session holds, `/sessions` says the words send the notice. `/auto` and `/drain` say "launches an implementer in the worktree", with no exception for a held one. `/auto`'s "worktree held" stop limits the harm.
- From the second reading: a session can take the worktree after the conflict stop, while the inbox still says `merge main into <id>`. `/auto` and `/drain` then launch an implementer beside that session.

Needs decision:
a) one meaning per phrase, in all four places. `merge main into <id>` launches the implementer. `send §<id> the merge notice` sends the notice. If a session holds the worktree when `merge main into <id>` arrives, the coordinator launches nothing and answers with the other phrase. `/sessions` drafts a notice only for held rows · b) if a session holds the worktree, either phrase sends the notice, written in all four places · c) keep the draft on conflict rows as text you can paste, and only add the launch to `CLAUDE.md`
Recommend a: the printed lines already give each case its own phrase, so nothing has to be guessed. The first reviewer recommended b, which has the same effect for a held worktree without the extra step. Both a and b replace the sentence of the plan's F3 amendment. → taken: a

**F11 · LOW** `scripts/session-lib.mjs:374,376`, `.claude/skills/sessions/SKILL.md:57,81`, `REVIEW-POLICY.md:288`, `README.md:1221,1248` — seven changed sentences can be turned round with the whole suite green (S8, S9, D8, D10, D13, D15, D16 under `## Mutants`). The two that matter most are the "only on the owner's word" limits in the spawned brief (S9) and in `/sessions` "After a merge" (D10). D15 and D16 put rebase advice back in the README, which the plan's mutation check says must fail a test.
Needs rework: pin those sentences in `scripts/behind-advice-docs.test.mjs` (the brief through `sessionBrief`). If F10 changes one of them, pin the new text. Must kill S8, S9, D8, D10, D13, D15 and D16.

**F12 · LOW** `scripts/behind-advice-lib.mjs:6` — three small limits of the printed route.
- With a fast-forward, or when `main` is already contained, `git commit` exits 1 with "nothing to commit". Nothing is lost, and neither case can be a conflict.
- Where `GIT_EDITOR` is not set, plain `git commit` opens an editor and waits. `git commit --no-edit` does not. Here the agent shell sets `GIT_EDITOR=true`.
- The route does not say `npm ci` when `package-lock.json` changed. `update-branch` runs it.

Worth a look.

**F13 · LOW** `scripts/inbox-lib.mjs` (`inboxItems`, the `update from main` test) — after an `update from main conflict` stop, the inbox keeps saying "merge main into 1, then `/drain`" even when the state has moved on. `npm run sessions` then says `send §<id> the merge notice` (held) or `by hand … in progress: merge`. This is §123's "one item, not two" rule. In the held case F10 a makes the coordinator answer with the other phrase.
Worth a look.

**F14 · LOW** `scripts/behind-advice-lib.mjs:6`, `.claude/skills/auto/SKILL.md:122,209-212`, `.claude/skills/drain/SKILL.md:119-122`, `.claude/skills/sessions/SKILL.md:49-60` — the merge route leaves three things open (second reading).
- Only the delivery stop says to `git add` the resolved files. Without it `git commit` fails.
- Nothing says what the implementer does when `verify` is red after resolving.
- Nothing says whether `merge main into <id>` also resumes the stopped run.

Needs decision:
a) every place says "resolve and `git add`"; on a red `verify` the implementer commits and pushes nothing, leaves the merge in place and reports; the phrase only starts the merge, and the run goes on with `/auto <id>` or `/drain` · b) leave the texts as they are
Recommend a: each is the careful reading of what is already there, and an agent should not have to guess. → taken: a

## The change

- `scripts/behind-advice-lib.mjs` (new) — a first-match table from `update-branch --check`'s answer to one action: update, merge `main`, send the notice, by hand (new this round), or nothing (G1, F1).
- `scripts/session-lib.mjs`, `scripts/sessions.mjs` — one behind line per action and review state; a by-hand intent shows its reason. The brief says merge, never rebase.
- `scripts/inbox-lib.mjs`, `scripts/inbox-io.mjs` — inbox words from the same table; the second list of by-hand skips is gone (F1).
- `scripts/main-sync-lib.mjs` — the delivery stop prints the route, verify before commit (G4, F5).
- `scripts/stops-lib.mjs` — comment only.
- `.claude/skills/{auto,drain,sessions}/SKILL.md`, `CLAUDE.md`, `REVIEW-POLICY.md`, `README.md` — the same words, who merges (F4), and the held case (F3).
- Tests: `behind-advice*`, `behind-route`, two new clean hand-merge cases in `update-branch.test.mjs` (F8), updated pins elsewhere.

## Read before approving

1. `.claude/skills/auto/SKILL.md:122` — the resume row names who merges. The new-round rule is right: B14 rejects a resolved conflict (seen in the rehearsal's step 4). It lacks the held-worktree case (F10).
```diff
@@ -122 +122 @@
-| update from main conflict | the maintainer rebases (their own request), then follows `REVIEW-POLICY.md` → "Merging" rule 1: a rebase past a review is a new round; a conflict on a branch with no review yet goes on at step 5 item 1a |
+| update from main conflict | On the owner's `merge main into <id>`, the coordinator launches an implementer in the worktree to merge `main`, resolve, verify, commit and push the branch; past a review this is a new round (`REVIEW-POLICY.md` → "Merging" rule 1 accepts only a clean merge, §123 B14); a conflict on a branch with no review yet goes on at step 5 item 1a |
```
Second reading: objection, it launches without checking for a session (F10), and the agent's own definition forbids the merge (F9).

2. `.claude/skills/auto/SKILL.md:208-212` — step 5 item 1a, the same rule with the commands. M9 is now killed here.
```diff
@@ -208,2 +208,5 @@
-     and report the paths and the `main` commits the script lists. You never resolve it;
-     the maintainer rebases;
+     and report the paths and the `main` commits the script lists. You never resolve it.
+     On the owner's `merge main into <id>`, the coordinator launches an implementer in the
+     worktree to merge `main`, resolve, verify, commit and push the branch; past a review
+     this is a new round (B14 accepts only a clean merge). The commands it runs are
+     (`git merge --no-commit main`, resolve, `npm run verify`, `git commit`, `npm run push-branch -- <id>`);
```
Second reading: objection, as for 1 (F9, F10); the order of the commands is right.

3. `.claude/skills/auto/SKILL.md:408-410` — the one exception to "never merge". It is narrow: that request, that branch, that worktree. The agent's own definition still forbids it (F9).
```diff
@@ -405 +408,3 @@
-  8), never merge, rebase or delete a branch or worktree (the coordinator may merge `main` into the branch between steps, never while you work; you never do); never push, except
+  8), never merge, rebase or delete a branch or worktree (the coordinator may merge `main` into the branch between steps, never while you work; you never do, except an implementer launched for the
+  owner's `merge main into <id>`: it merges `main` into the intent's own branch, in
+  its worktree, and nothing else); never push, except
```
Second reading: objection, the exception is right and narrow, but the definition contradicts it (F9).

4. `.claude/skills/drain/SKILL.md:117-122` — matches the inbox's words. The drain itself still never rebases or resolves. The held case is missing (F10).
```diff
@@ -117,2 +117,6 @@
-  the inbox as `rebase <id>`, for a maintainer to ask for: the drain never rebases and never
-  resolves a conflict. A branch
+  the inbox as `merge main into <id>`, for a maintainer to ask for: the drain never rebases and never
+  resolves a conflict.
+  On the owner's `merge main into <id>`, the coordinator launches an implementer in the
+  worktree to merge `main`, resolve, verify, commit and push the branch; past a review
+  this is a new round. The commands it runs are
+  (`git merge --no-commit main`, resolve, `npm run verify`, `git commit`, `npm run push-branch -- <id>`). A branch
```
Second reading: objection, as for 1 (F9, F10); the order is right.

5. `.claude/skills/sessions/SKILL.md:33-70`, step 3 — the eight heads equal `LINE_HEADS`, and the notice equals `NOTICE` (T4). The by-hand and dirty sentences match the real output. The draft for a `merge main into <id>` row has no reader (F10).
```diff
@@ -33,12 +33,38 @@
-   others rebase, so the cheap ones go first.
-3. **Behind main.** Two lines (§113): `Behind main (rebase before review)` is
-   for rows with no committed attest or escalate review (a rework verdict or no review). Write the rebase notice only for those:
-   *"main moved (§<merged id> delivered by <who>). Rebase `<branch>` on main
-   and re-run `npm run verify`."* (`<who>` is in the `origin/main moved:` line
-   above the table when the other computer delivered; leave it out when
-   unknown.) `Behind main, reviewed (deliver merges it as is; do not rebase)`
-   is for rows with a committed attest or escalate review: send nothing,
-   because a rebase would void the review. If your harness can message other
-   local sessions (ListAgents / SendMessage), send it to that session.
-   Otherwise give the owner the text to paste. `npm run sessions` fetches
-   `origin` first (§112; `--no-fetch` skips it).
+   others need an update, so the cheap ones go first.
+3. **Behind main.** One line per action and review state (§126; reviewed means
+   a committed attest or escalate review), printed as `npm run sessions` has them:
+   - `Behind main (update <id>)`
+   - `Behind main, reviewed (update <id>: keeps the review; deliver also merges it as is)`
+   - `Behind main, conflicts (merge main into <id>)`
+   - `Behind main, reviewed, conflicts (merge main into <id>, then /review: a new round)`
+   - `Behind main, held by a session (send §<id> the merge notice)`
+   - `Behind main, reviewed, held by a session (send §<id> the merge notice)`
+   - `Behind main, by hand (update §<id> by hand: <reason>)`
+   - `Behind main, reviewed, by hand (update §<id> by hand: <reason>)`
+
+   Send nothing for an `update <id>` row: `npm run update-branch -- <id>`
+   merges it, or names why it cannot, at a run's next update point or on the
+   owner's "update <id>". A worktree with uncommitted changes is skipped until
+   it is clean, even when a session holds it. For a `by hand` row send nothing:
+   report the reason it names, which the owner clears. For a `merge main into <id>` or a
+   `send §<id> the merge notice` row only, draft the merge notice:
+
+   > main moved (§<merged id> delivered by <who>). Merge `main` into `<branch>`
+   > (`git merge --no-commit main`, never a rebase), resolve any conflict,
+   > `npm run verify`, `git commit`, then `npm run push-branch -- <id>`.
+
+   Send it only on the owner's word (`send §<id> the merge notice`, or
+   `merge main into <id>` where a session holds the worktree), never by
+   yourself. No session holds the worktree of a `merge main into <id>` row.
+   On the owner's `merge main into <id>`, the coordinator launches an
+   implementer in the worktree to merge `main`, resolve, verify, commit and push
+   the branch; past a review this is a new round (that launch is the
+   coordinator's act on the request; this skill only reads). The commands it
+   runs are
+   (`git merge --no-commit main`, resolve, `npm run verify`, `git commit`, `npm run push-branch -- <id>`).
+   (`<who>` is in the
+   `origin/main moved:` line above the table when the other computer delivered;
+   leave it out when unknown.) If your harness can message other local sessions
+   (ListAgents / SendMessage), send it to that session then. Otherwise give the
+   owner the text to paste. `npm run sessions` fetches `origin` first (§112;
+   `--no-fetch` skips it).
```
Second reading: objection, the draft for a `merge main into <id>` row can never be sent (F10); the eight heads and the notice match the scripts.

6. `.claude/skills/sessions/SKILL.md:79-81`, "After a merge" — nothing is sent without your word (G7). No test holds that sentence (F11, D10), and it drafts for conflict rows too (F10).
```diff
@@ -53,2 +79,3 @@
-When the owner says they merged §N: run step 1, send or draft the rebase
-notice for every open session now behind `main`, and suggest
+When the owner says they merged §N: run step 1, report the behind lines,
+draft the merge notice for each `merge main into <id>` or
+`send §<id> the merge notice` row (sent only on the owner's word), and suggest
```
Second reading: objection, the same unusable draft (F10).

7. `CLAUDE.md:210` — the sentence F3 a decided, word for word. It conflicts with F4 (F10).
```diff
@@ -210 +210 @@
-  `/auto`, brings clean branches up to date (`npm run update-branch`) and sends a rebase notice only for a conflict. A maintainer merges (or
+  `/auto`, brings clean branches up to date (`npm run update-branch`) and sends a merge notice only for a conflict or a branch a session holds, on the owner's word (`merge main into <id>` or `send §<id> the merge notice`). A maintainer merges (or
```
Second reading: objection, the words in brackets are not in F3 and contradict F4 (F10).

8. `REVIEW-POLICY.md:286-288`, "Merging" — the same commands and order as the real stop prints. `push-branch` does reject a rebased branch (T5's control).
```diff
@@ -286,3 +286,3 @@
-  commands to run in the worktree (`git fetch origin && git rebase
-  origin/main`, resolve, `npm run verify`, then `/review <branch>`: a new
-  round). The one conflict deliver settles itself is the shared counts:
+  commands to run in the worktree (`git merge --no-commit main`, resolve,
+  `npm run verify`, `git commit`, `npm run push-branch -- <id>`, then `/review <branch>`: a new
+  round; never a rebase, which `push-branch` cannot follow). The one conflict deliver settles itself is the shared counts:
```
Second reading: agrees.

The second reading was done by a fresh reviewer who had not seen this report. It also found the order of the route the same in every place.

## Live check

- owed: rule 3 (what the real commands print, and whether the route ends in an accepted push). All six steps are still owed, after an approving round. I rehearsed steps 1 to 5; see "Verified myself".
- setup, in a new folder `T` inside the evidence folder (`../heraklios-wt/live-checks/126-r<round>/`). **Not in the OS temp folder: two guard tests fail there and step 3's verify goes red.** `W` is the worktree, `H` the commit to check. The only `origin` is a bare repository inside `T`. The `deliver` and `push-branch` runs below act on that sandbox only; the checker's "never deliver, never push" rule is about the real repository, and the brief must say so.
  - `git clone --bare --single-branch -b fix/126-behind-and-conflict-advice-agree "$W" "$T/origin.git"`, then in it `git remote remove origin` and `git branch -m main`; check that `git rev-parse main` is `H`.
  - `git clone "$T/origin.git" "$T/repo"`; in it, copy `user.name`, `user.email` and `heraklios.computer` from `git -C "$W" config <key>` (do not write the values in the evidence); `npm ci`. Every command below runs in `$T/repo` unless it says otherwise.
  - On `main`, add `intents/901-probe/`, `902-probe/` and `903-probe/`, each with a one-line `intent.md` and a `metadata.yml` of: `id: <n>`, `slug: probe`, `type: adjustment`, `status: accepted`, `title: Probe <n>`, `intent_accepted: 2026-10-01`, `live_checked:`, `merged:`. Commit, `git push origin main`.
  - `npm run spawn -- 901 --no-install` and the same for 902. The worktrees are `$T/heraklios-wt/901-probe` and `902-probe`.
  - In 901's worktree, commit a new `docs/probe-901.md`. In 902's, commit a new `docs/probe-902.md` and `status: in-review`; then, in a second commit, `intents/902-probe/review.md` with the lines `verdict: attest`, `tier: automated`, `reviewed-commit: <902's first commit>`, `round: 1`, `sampled: no`, `run: manual`, `live-check: not-needed`, and the sections `## Findings` (None) and `## Type check` (PASS).
  - `npm run push-branch -- 901` and `-- 902`. Then on `main` commit a different `docs/probe-902.md` with subject `§900: main work`, and `git push origin main`.
- steps:
  1. [agent] `npm run sessions -- --no-fetch`, then `npm run inbox -- --no-fetch` — you should see: `Behind main (update <id>): §901 (-2)` and `Behind main, reviewed, conflicts (merge main into <id>, then /review: a new round): §902 (-1)`; the inbox says `update 901` and `merge main into 902` with `conflict in docs/probe-902.md`; the word `rebase` in neither output.
  2. [agent] `npm run deliver -- 902` — you should see: exit 1, `STOPPED merge`, `docs/probe-902.md`, `§900`, and in this order `git merge --no-commit main`, `(resolve …, then git add the resolved files)`, `npm run verify`, `git commit`, `npm run push-branch -- 902`, then `/review adjust/902-probe`; `git rev-parse main origin/main` the same before and after.
  3. [agent] In 902's worktree: `npm ci`, then the printed commands in that order. Resolve by writing one line into `docs/probe-902.md` and `git add` it; run the commit as `GIT_EDITOR=true git commit` — you should see: the merge stops on the conflict, verify exits 0 before anything is committed, the new commit has two parents, and `push-branch` prints `pushed` and exits 0.
  4. [agent] In `$T/repo`: `npm run deliver -- 902 --dry-run` — you should see: `WOULD STOP preconditions unreviewed-changes`, naming the merge as `not a clean merge of main: its parents conflict`.
  5. [agent] `npm run spawn -- 903 --no-install`, then read `$T/heraklios-wt/903-probe/CLAUDE.local.md` — you should see: "On the owner's merge notice", `git merge --no-commit main`, "never a rebase", then verify, `git commit`, `push-branch` in that order; no `git rebase`.
  6. [agent, owner judges] Put `.claude/skills/sessions/SKILL.md` step 3 and "After a merge" beside step 1's output — you should see: each printed line is in the skill, and the skill says what to do for it: nothing for `update`, the F10 rule for the conflict, and nothing sent before your word.
- afterwards: check that no `node_modules` in `T` is a link, then remove `T`.

## Not checked

- Whether an implementer launched on `merge main into <id>` really merges, and whether a live coordinator holds the notice until your word. Both need a real Claude session. The first real request will show the first one; you can ask for it as an owner-only step.
- Step 3's verify in a clone outside the temp folder (my rehearsal was inside it).
- Codex's handling of plain `git commit` (F12).
- The orchestrator page's inbox panel with the new kinds: not opened.
- The implementer's failing-first counts ("12 failed before the code"): not reproduced.
- `npm run e2e`: not called for (no `src/` or `e2e/` path).

## Earlier rounds

- r1: rework — F1 decided a, resolved; F2 fixed, M9 is killed; F3 decided a, done as decided but it now clashes with F4 (F10); F4 decided a, done in the three skills but not in the agent definitions or `/spawn` (F9); F5 decided a, resolved in every text; F6 and F7 left as they were (Worth a look); F8 resolved by two tests in `update-branch.test.mjs`

---
Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | findings (F9, F10) |
| 2 | Type check | pass: FAIL only on the owed live check |
| 3 | Rulebook fidelity | not run: no rule touched |
| 4 | Tests prove the rule | findings (F11). The code tests prove the behaviour: every code mutant that changes output is killed, except two sentences of the brief. |
| 5 | Boundary and conventions | pass |
| 6 | Numbers in prose | pass: the plan's 490 tests reproduced, lint 17 |
| 7 | Documentation | findings (F10) |
| 8 | Guardrails and hygiene | pass: cap not raised, no dependency |
| 9 | Footguns | pass |
| 10 | Architecture | pass: one home for the advice, a leaf module |

## Type check

```
type-check: FAIL (intent 126, fix)
  error: A live check is owed and not recorded. Do the steps in intents/126-behind-and-conflict-advice-agree/review.md → ## Live check, then set live_checked: <stamp> in intents/126-behind-and-conflict-advice-agree/metadata.yml.
  note:  24 file(s), 704 line(s) changed outside intents/.
  note:  updates from main: 2
```

Exit 1. The only error is the owed live check.

## Mutants

58 mutants, each run first against its related test files. The 12 survivors then went together through one full suite: 180 files, 2842 passed, 2 skipped, so all 12 survive.

| Mutant | Result |
| --- | --- |
| S8 `scripts/session-lib.mjs:376`: "A clean merge keeps a committed review" → "voids" | survived (F11) |
| S9 `scripts/session-lib.mjs:374`: "On the owner's merge notice (" → "Whenever (" | survived (F11) |
| D8 `.claude/skills/sessions/SKILL.md:57`: "`merge main into <id>` where a session holds the worktree" → "nothing else" | survived (F11) |
| D10 `.claude/skills/sessions/SKILL.md:81`: "(sent only on the owner's word), and suggest" → ", send it, and suggest" | survived (F11) |
| D13 `REVIEW-POLICY.md:288`: "; never a rebase, which `push-branch` cannot follow" removed | survived (F11) |
| D15 `README.md:1221`: "the inbox says `merge main into <id>, then /drain`" → "`rebase the branch, then /drain`" | survived (F11) |
| D16 `README.md:1248`: "as a conflict (`merge main into <id>`)" → "(`rebase the branch`)" | survived (F11) |
| D9 `.claude/skills/sessions/SKILL.md:58`: "No session holds the worktree of a … row." removed | survived; depends on F10 |
| D14 `README.md:1143`: "; no line advises a rebase" removed | survived; descriptive, no action |
| IO2 `scripts/inbox-io.mjs:91`: `behind ?? checkRows` → `checkRows` | survived; same output, the check only runs twice |
| SE2 `scripts/sessions.mjs:108`: `{ behind: checks }` not passed | survived; same reason |
| SE3 `scripts/sessions.mjs:103`: the `kind === 'worktree'` test off | survived; I found no reachable state where the output differs |
| **M9** `.claude/skills/auto/SKILL.md:209`: "the maintainer rebases" put back (round 1's only survivor) | killed by `behind-advice-docs` (2 failed) |
| D1 `auto/SKILL.md:122` same in the resume row; D2 `:408` exception widened to any agent; D3 `:212` commit before verify | killed by `behind-advice-docs` |
| D4 `drain/SKILL.md:117` `rebase <id>`; D5 `:119` no implementer; D6 `sessions/SKILL.md:56` "Send it at once"; D7 `:42` by-hand head | killed by `behind-advice-docs` |
| D11 `CLAUDE.md:210` held case dropped; D12 `REVIEW-POLICY.md:286` `--no-commit` dropped | killed by `behind-advice-docs` |
| `behind-advice-lib.mjs`: L1 `:19` conflict → update; L2 `:20` session → update; L3, L4, L5 `:12` holder, no-own-commits, up to date not null; L6, L7 `:15` prior-merge, in-progress dropped; L8 `:23` fallback → merge-main; L12 `:39` reason not passed | killed by `behind-advice-lib` |
| `behind-advice-lib.mjs`: L9 `:28`, L10 `:29` review clauses dropped; L11 `:31` label; L13, L14, L15 `:6` no `--no-commit`, commit before verify, no push; L16 `:10` notice | killed by `behind-advice-docs` |
| `session-lib.mjs`: S1, S2, S5 `:324` no check, closed, not behind kept | killed by `session-lib` |
| `session-lib.mjs`: S3 `:328` reason dropped; S4 `:327` review ignored; S6 `:374` brief says rebase | killed by `behind-advice` |
| `session-lib.mjs:375` S7 brief commits before verify | killed by `main-sync-lib` |
| `inbox-lib.mjs`: I1 `:144`, I3 `:147`, I4 `:146` merge-main, by-hand, covered lines off | killed by `behind-advice` |
| `inbox-lib.mjs`: I2 `:145` notice line off; I5 `:52` stop words; I6 `:48` behind words; I7 `:23`, I8 `:24` ranks; I9 `:144` paths dropped | killed by `inbox-lib` |
| `inbox-io.mjs`: IO1 `:68`, IO3 `:91` `noMergeCheck` lost | killed by `inbox-update` |
| SE1 `sessions.mjs:103` check not joined; MS2 `main-sync-lib.mjs:218` resolve line dropped | killed by `behind-route` |
| MS1 `main-sync-lib.mjs:217` id not filled | killed by `behind-advice` |

## Verified myself vs. taken on trust

Verified myself, at 2fab2c46:

- `npm run verify`: exit 0, 180 files, 2842 passed, 2 skipped, lint 17 warnings (0 errors). Round 1 had 2824 passed.
- The tier: `.claude/skills/**` and `REVIEW-POLICY.md` are Reviewed paths.
- 02674b07 is a clean merge: its tree equals `git merge-tree` of its parents. It brought only `intents/**` and `docs/sdlc-grid.md`. None of that, and nothing else in the repository, gives the old advice again; F6's "rebase it first" for branches cut before §110 is the only leftover.
- The states, from the real `sessions`, `inbox` and `update-branch --check` in a throwaway repository:

| State | `npm run sessions` | `npm run inbox` | Agree |
| --- | --- | --- | --- |
| clean, no review | `update <id>` | `update 1` | yes |
| clean, reviewed | `update <id>: keeps the review; …` | `update 2` | yes |
| conflict, no review | `merge main into <id>` | `merge main into 3` | yes |
| conflict, reviewed | `merge main into <id>, then /review: a new round` | `merge main into 4` | yes |
| origin ahead (also when reviewed and conflicting) | by hand, `origin ahead (behind origin 1)` | `update §5 by hand: origin ahead …` | yes |
| diverged | by hand, `diverged from origin` | the same reason | yes |
| merge in progress | by hand, `in progress: merge` | the same reason | yes |
| prior merge | by hand, `main carries a Merge §8: commit` | the same reason | yes |
| dirty; dirty and held | `update <id>` | `update 9`, "uncommitted change in the worktree" | yes; `/sessions` explains the skip |
| held, clean or conflicting | `send §<id> the merge notice` | `send §10 the merge notice` | yes |
| held, or a merge in progress, after a conflict stop | the notice, or by hand | `merge main into 1, then /drain` | no (F13) |

- The skill texts agree with that table, apart from F9 and F10. `sdlc.md` and `intents/README.md` hold only the shared "stay a maintainer's" sentence, which fits.
- The printed route, in a throwaway repository. Conflict: works, two parents. Clean: `git commit` makes the merge. Fast-forward and already contained: `git commit` exits 1, "nothing to commit", tree clean (F12).
- Live-check steps 1 to 5 rehearsed in a sandbox. Steps 1, 2, 4 and 5 gave the expected output. In step 3 the push was accepted, but verify had 2 failures (`two-clones-guard`, `sandbox-git`). Both tests check that a folder outside the OS temp folder is refused, and my clone was inside it, so the setup now forbids that place. I committed past that red verify only to test the push.
- The plan's 23-file count: 490 passed.
- Mutants restored by copy. `git status --short` is empty and HEAD is still 2fab2c46. No commit, no push to the real remote, no gate; `../116-autonomy-levels` untouched. Vitest was never stopped for memory.

- **Coordinator, re-run:** `npm run verify`: exit 0, test files 180 passed (180), tests 2842 passed | 2 skipped (2844), lint 17 warnings. The same as the reviewer's.
- **Coordinator, re-run:** `npm run check:intent`: the same text as above, with the owed live check as its only error.
- **Coordinator, re-run:** M9, round 1's survivor, is killed by `behind-advice-docs.test.mjs` (2 failed | 11 passed (13)).
- **Coordinator, re-run:** the 12 survivors together in one full suite: 2842 passed | 2 skipped (2844), so all 12 still survive. Files restored from copies; the worktree is clean.
- **Coordinator:** read F9's lines in both agent definitions and `/spawn`. Not repeated: the 46 killed mutants other than M9, and the sandbox rehearsal of the live check.

On trust: the implementer's failing-first counts, and the previous reviewer's reason for F7.

# Round 1 (history) — The behind and conflict advice agrees everywhere, and never asks for a rebase a push cannot follow

**What changed.** One small module now decides what to do with a branch that is behind `main`; the sessions view, the inbox, the delivery stop, the spawned brief and the skills all use its words, and none of them asks for a rebase any more.

**Verdict.** rework — 5 findings need rework, 4 of them your decision.

**You.** Answer F1, F3, F4 and F5 below, then `/auto 126` (for example "126 all recommended /auto 126").

- verdict: rework
- tier: reviewed
- reviewed-commit: 390b105e
- round: 1
- sampled: no
- run: auto
- live-check: owed
- diff-read: not-needed

## Findings

**F1 · MEDIUM** `scripts/behind-advice-lib.mjs:15-20`, `scripts/inbox-lib.mjs:132,151`, `.claude/skills/sessions/SKILL.md` step 3 — the branches `update-branch` skips still get two different answers. For origin ahead, diverged, a merge in progress or a prior merge, `npm run sessions` prints `Behind main (update <id>)` while the inbox, in the same output, says `update §<id> by hand: <reason>`. The skill then says an `update <id>` row "is brought up to date by a merge", which is false for these and for a dirty worktree. A session-held worktree with uncommitted edits also lands on `update <id>`, because `dirty` is tested before `session` (`scripts/update-branch-lib.mjs:44-46`). Found by the reviewer (as a note) and by the second reading (as an objection to hunk 4).
Needs decision:
a) give `behindAdvice` a by-hand row, with its own line head and the inbox's words, so both surfaces read it from one place; the skill describes that row and says a dirty worktree is skipped until it is clean · b) keep the code, and correct only the skill's sentence (update-branch merges it, or names why it cannot)
Recommend a: the intent's Outcome is that every surface names the same next action, and G1 chose one home for the words; b documents the disagreement instead of removing it. It adds a row to the plan's table, so it is yours to say. → taken: a

**F2 · MEDIUM** `scripts/behind-advice-docs.test.mjs:23-28` — `/auto` step 5 item 1a is not pinned. Putting "the maintainer rebases" back at `.claude/skills/auto/SKILL.md:209` (M9) leaves the whole suite green, because the resume-table row alone satisfies the test. The plan's mutation check says that putting `rebase` back in any text fails a test.
Needs rework: in T4, assert the step 5 item 1a sentence itself as well as the resume row, and forbid the un-backticked rebase wording (`maintainer rebases`, `rebase notice`, `rebase <id>`) in every file of that loop. Must kill M9.

**F3 · LOW** `CLAUDE.md:210` — it says a merge notice is sent "only for a conflict". The approved G6 and the `/sessions` skill also send one for a branch a session holds. The plan's subtask 3 dictated the sentence, so the plan contradicts itself. Second reading's objection to hunk 6.
Needs decision:
a) "sends a merge notice only for a conflict or a branch a session holds, on the owner's word" · b) keep it
Recommend a: it is what G6 decided and what the skill does. → taken: a

**F4 · LOW** `.claude/skills/auto/SKILL.md:122,209` — after an `update from main conflict` stop nobody is named to do the merge. The usual case has no session in the worktree, an implementer launched by `/auto` is told never to merge, and the coordinator "never resolves it". So `merge main into <id>` typed to the coordinator has no defined effect. Second reading, extra objection A.
Needs decision:
a) on the owner's `merge main into <id>`, the coordinator launches an implementer in the worktree to merge `main`, resolve, verify and push the branch, and the result is reviewed (a new round past a review) · b) the owner, or a session they open in the worktree on the merge notice, does it; the skill says so
Recommend a: it is what has been done on that request so far (§111, §113, §116, §123), and the request already is the owner's word. → taken: a

**F5 · LOW** `scripts/behind-advice-lib.mjs:6,10`, `REVIEW-POLICY.md` → "Merging" — the delivery stop and the policy say commit, then verify; the merge notice and the spawned brief say verify, then commit. Both end in the same pushed merge. Second reading.
Needs decision:
a) verify, then commit, everywhere, as `update-branch` does · b) commit, then verify, everywhere · c) leave both
Recommend a: a red verify is then found before the merge is committed. A clean `git merge main` commits by itself, so the texts should say `git merge --no-commit main`, or that the commit step applies to a conflict only. → taken: a

**F6 · LOW** `.claude/skills/auto/SKILL.md:84-85`, `.claude/skills/live-check/SKILL.md:34-35`, `intents/README.md:209` — "rebase it first" survives for a branch cut before §110. No open branch on `origin` is that old, so it is dead in practice.
Worth a look.

**F7 · LOW** `scripts/session-lib.mjs:323` — a worktree whose intent is on neither `main` nor `origin` now gets no behind line. The inbox is silent for it too, so the surfaces agree. It needs a spawn whose push did not reach `origin`.
Worth a look.

**F8 · LOW** `scripts/session-lib.mjs:372` — the brief says a clean hand merge keeps a committed review. True (the reviewer tried it in a throwaway repo, and `cleanUpdateMerge` reads no commit message), but no test covers a hand merge.
Worth a look.

## The change

- `scripts/behind-advice-lib.mjs` (new) — a first-match table from `update-branch --check`'s answer to one next action (update, merge `main`, send the merge notice, or nothing), with the words, line heads, conflict commands and notice (plan G1, subtask 1).
- `scripts/session-lib.mjs`, `scripts/sessions.mjs` — the behind lines are grouped by that action; the spawned brief says `git merge main`, never a rebase (subtasks 1, 2).
- `scripts/inbox-lib.mjs`, `scripts/inbox-io.mjs` — inbox words come from the same table; kinds `merge-main` and `merge-notice` replace `rebase` (G3, G6).
- `scripts/main-sync-lib.mjs` — the delivery stop on a conflict lists the merge commands (G4).
- `scripts/stops-lib.mjs` — comment only.
- `.claude/skills/{auto,drain,sessions}/SKILL.md`, `CLAUDE.md`, `REVIEW-POLICY.md`, `README.md` — the same words (subtask 3).
- Tests: `behind-advice`, `behind-advice-lib`, `behind-advice-docs`, `behind-route` (a real-git route with a rebase control that is rejected); pins updated in the existing suites (T1-T5).

## Read before approving

1. `.claude/skills/auto/SKILL.md`, the resume row. A resolved conflict fails §123 B14 (`cleanUpdateMerge` needs a clean merge-tree), so "a new round" is right. Second reading: agrees.
```diff
@@ -122 +122 @@
-| update from main conflict | the maintainer rebases (their own request), then follows `REVIEW-POLICY.md` → "Merging" rule 1: a rebase past a review is a new round; a conflict on a branch with no review yet goes on at step 5 item 1a |
+| update from main conflict | the maintainer asks for `merge main into <id>` (their own request); past a review, the resolved merge is a new round (`REVIEW-POLICY.md` → "Merging" rule 1 accepts only a clean merge, §123 B14); a conflict on a branch with no review yet goes on at step 5 item 1a |
```

2. `.claude/skills/auto/SKILL.md`, step 5 item 1a. The same rule; unpinned (F2). Second reading: agrees; names no one to do the merge (F4).
```diff
@@ -209 +209,2 @@
-     the maintainer rebases;
+     the maintainer asks for `merge main into <id>`; past a review, the resolved merge is a
+     new round (B14 accepts only a clean merge);
```

3. `.claude/skills/drain/SKILL.md`. Matches the inbox's words; the drain still never rebases. Second reading: agrees.
```diff
@@ -117 +117 @@
-  the inbox as `rebase <id>`, for a maintainer to ask for: the drain never rebases and never
+  the inbox as `merge main into <id>`, for a maintainer to ask for: the drain never rebases and never
```

4. `.claude/skills/sessions/SKILL.md`, step 3. The six heads equal `LINE_HEADS` and the notice equals `NOTICE` (T4). Second reading: objects to "Send nothing for an `update <id>` row: it is brought up to date by a merge", false for skipped branches (F1).
```diff
@@ -33,12 +33,26 @@
-   others rebase, so the cheap ones go first.
-3. **Behind main.** Two lines (§113): `Behind main (rebase before review)` is
-   for rows with no committed attest or escalate review (a rework verdict or no review). Write the rebase notice only for those:
-   *"main moved (§<merged id> delivered by <who>). Rebase `<branch>` on main
-   and re-run `npm run verify`."* (`<who>` is in the `origin/main moved:` line
-   above the table when the other computer delivered; leave it out when
-   unknown.) `Behind main, reviewed (deliver merges it as is; do not rebase)`
-   is for rows with a committed attest or escalate review: send nothing,
-   because a rebase would void the review. If your harness can message other
-   local sessions (ListAgents / SendMessage), send it to that session.
-   Otherwise give the owner the text to paste. `npm run sessions` fetches
-   `origin` first (§112; `--no-fetch` skips it).
+   others need an update, so the cheap ones go first.
+3. **Behind main.** One line per action and review state (§126; reviewed means
+   a committed attest or escalate review), printed as `npm run sessions` has them:
+   - `Behind main (update <id>)`
+   - `Behind main, reviewed (update <id>: keeps the review; deliver also merges it as is)`
+   - `Behind main, conflicts (merge main into <id>)`
+   - `Behind main, reviewed, conflicts (merge main into <id>, then /review: a new round)`
+   - `Behind main, held by a session (send §<id> the merge notice)`
+   - `Behind main, reviewed, held by a session (send §<id> the merge notice)`
+
+   Send nothing for an `update <id>` row: it is brought up to date by a merge
+   (`npm run update-branch -- <id>`), at a run's next update point or on the
+   owner's "update <id>". For a `merge main into <id>` or a
+   `send §<id> the merge notice` row only, draft the merge notice:
+
+   > main moved (§<merged id> delivered by <who>). Merge `main` into `<branch>`
+   > (`git merge main`, never a rebase), resolve any conflict, `npm run verify`,
+   > commit, then `npm run push-branch -- <id>`.
+
+   Send it only on the owner's word (`send §<id> the merge notice`, or
+   `merge main into <id>`), never by yourself. (`<who>` is in the
+   `origin/main moved:` line above the table when the other computer delivered;
+   leave it out when unknown.) If your harness can message other local sessions
+   (ListAgents / SendMessage), send it to that session then. Otherwise give the
+   owner the text to paste. `npm run sessions` fetches `origin` first (§112;
+   `--no-fetch` skips it).
```

5. `.claude/skills/sessions/SKILL.md`, "After a merge". Drafts only for the merge rows, sent on the owner's word (G7). Second reading: agrees.
```diff
@@ -53,2 +67,3 @@
-When the owner says they merged §N: run step 1, send or draft the rebase
-notice for every open session now behind `main`, and suggest
+When the owner says they merged §N: run step 1, report the behind lines,
+draft the merge notice for each `merge main into <id>` or
+`send §<id> the merge notice` row (sent only on the owner's word), and suggest
```

6. `CLAUDE.md`. The plan's own sentence. Second reading: objects, it leaves out the session-held case (F3).
```diff
@@ -210 +210 @@
-  `/auto`, brings clean branches up to date (`npm run update-branch`) and sends a rebase notice only for a conflict. A maintainer merges (or
+  `/auto`, brings clean branches up to date (`npm run update-branch`) and sends a merge notice (`merge main into <id>`) only for a conflict, on the owner's word. A maintainer merges (or
```

7. `REVIEW-POLICY.md` → "Merging". The commands are the ones the stop prints; a rebased branch is indeed rejected by `push-branch` (T5's control). Second reading: agrees; the order differs from the notice (F5).
```diff
@@ -286,3 +286,3 @@
-  commands to run in the worktree (`git fetch origin && git rebase
-  origin/main`, resolve, `npm run verify`, then `/review <branch>`: a new
-  round). The one conflict deliver settles itself is the shared counts:
+  commands to run in the worktree (`git merge main`, resolve, `git commit`,
+  `npm run verify`, `npm run push-branch -- <id>`, then `/review <branch>`: a new
+  round; never a rebase, which `push-branch` cannot follow). The one conflict deliver settles itself is the shared counts:
```

## Live check

- owed: rule 3 (what the real commands print and whether the route pushes). Not run yet: it follows an approving round.
- steps, in a disposable clone of the branch with a bare origin beside it and the real push URL disabled; every intent pushed with `npm run push-branch`; intent B has a committed attest review:
  1. [agent] `npm run sessions -- --no-fetch` and `npm run inbox` — you should see: `update A` and `merge main into B` in both, the reviewed-conflict line for B, and no `rebase` advice.
  2. [agent] `npm run deliver -- B` — you should see: a stop at `merge` listing the merge commands; `main` and `origin` unchanged.
  3. [agent] follow those commands in B's worktree — you should see: `push-branch` prints `pushed`, exit 0.
  4. [agent] `npm run deliver -- B --dry-run` — you should see: a stop naming a merge that is not a clean merge of `main`.
  5. [agent] `npm run spawn -- C` — you should see: C's `CLAUDE.local.md` says `git merge main`, never a rebase.
  6. [agent, owner judges] read the `/sessions` skill against step 1's output — you should see: a notice is drafted, and held until your word.

## Not checked

- Whether a live coordinator session really holds the merge notice until the owner's word (skill text, pinned only by a doc test).
- The orchestrator page's inbox panel with the kinds `merge-main` and `merge-notice`: no code there matches the old `rebase` kind, but the page was not opened.
- The implementer's failing-first count ("10 failed, 4 passed"): not reproduced.
- `npm run e2e`: not called for (no `src/scenes`, `src/ui`, `src/main.ts` or `e2e` path).

---
Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | findings (F1, F3, F4) |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | not run: no rule touched |
| 4 | Tests prove the rule | findings (F2; F8 a note) |
| 5 | Boundary and conventions | pass |
| 6 | Numbers in prose | pass |
| 7 | Documentation | findings (F3, F5; F6 a note) |
| 8 | Guardrails and hygiene | pass |
| 9 | Footguns | pass |
| 10 | Architecture | pass (the by-hand words' second home is F1) |

## Type check

```
type-check: PASS (intent 126, fix)
  note:  23 file(s), 573 line(s) changed outside intents/.
  note:  updates from main: 1
```

## Mutants

| Mutant | Result |
| --- | --- |
| M9 `.claude/skills/auto/SKILL.md:209`: "the maintainer rebases" put back | survived (F2) |
| M1 swap the conflict and catch-all rows of the table | killed (13 tests) |
| M2 `git merge main` → `git rebase main` in the conflict commands | killed (6) |
| M3 the brief says rebase | killed (3) |
| M4 drop the "new round" clause for a reviewed conflict | killed (5) |
| M5 `behindLines` keeps rows with no check | killed (2) |
| M6 `sessions.mjs` passes no check | killed (2) |
| M7 the inbox's notice branch disabled | killed (1) |
| M8 no id filled in the stop's commands | killed (5) |

## Verified myself vs. taken on trust

- **Coordinator, re-run** — `npm run verify` at 390b105e: exit 0, 180 files, 2824 passed, 2 skipped, lint 17 warnings (the cap). Same numbers as the reviewer.
- **Coordinator, re-run** — `npm run check:intent`: PASS (above).
- **Coordinator, re-run** — M9: survived, 180 files, 2824 passed. Same result as the reviewer; restored by copy, worktree clean.
- **Coordinator** — the code behind F1, F3 and F4 read again: the skip order in `UPDATE_REASONS`, `behindAdvice`'s table, the inbox's `BY_HAND_SKIPS`, `/auto` step 10.
- Reviewer: the whole diff against the plan; mutants M1-M8; a hand merge in a throwaway repo; no open branch on `origin` older than §110.
- On trust: M1-M8's results (the reviewer's runs), the implementer's per-file test counts.
