<!-- generated-by: heraklios/review@0.4.1 -->
# §129 review, round 1 — The review passes find what escapes today

**What changed.** The review passes are one table that says which ones apply. `npm run review:checks` lists facts for the reviewer: leftover wording, dead citations and what a merge of `main` lost. `npm run deliver` refuses a review with a finding nobody settled.

**Verdict.** rework — 13 findings need work, 2 of them your decision; full tests green.

**You.** Answer F4 and F12, for example `129 F4 a, F12 a`. The rest goes to the implementer with your answer.

verdict: rework
tier: reviewed
reviewed-commit: 65bad59f
round: 1
run: auto
live-check: owed
diff-read: not-needed

The tier comes from input 1, the paths: `REVIEW-POLICY.md`, `.claude/**` and `.codex/**`. The passes and the stamp are those of `main`, since the branch's own are what is being reviewed.

## Findings

**F4 · MEDIUM** `scripts/open-findings-lib.mjs:26,155` — the words the tools tell you to type are refused by the tools.
They print "the leftovers of §129: F2, F3". The check accepts only "§129 F2", without the colon. In a sandbox, a follow-up intent with the printed words was refused. You would notice only after the new intent is claimed and pushed. Both readers found it.
Needs decision:
a) the check also accepts the printed form, with a test that it does · b) `/intent` is told to write `§<id> F<n>` for each finding
Recommend a: the printed words then always work, whoever drafts the intent. It widens the form B13 spells out.

**F12 · MEDIUM** `REVIEW-POLICY.md:548-549` — a finding you decide to leave as it is has no way to a deliverable review.
You answer "keep it", and the finding gets `Closed: decided b`. But the policy still says that a "Needs decision:" finding gives the verdict `rework`, and `/auto` still stops on one. If the next round leaves the finding out, the closing line is never used.
Needs decision:
a) the next round repeats the finding with its closing line, and such a finding no longer counts for the verdict or as a stop · b) no new round: the coordinator writes the closing line and changes the verdict itself
Recommend a: the verdict stays the reviewer's, and nothing becomes looser. It costs the round that a decision costs today.

**F1 · HIGH** `scripts/open-findings-io.mjs:13-32` — no test proves the part that looks up commits and follow-up intents.
With the check on `Closed: fixed <hash>` taken out, the tests still pass (P2). The same for a commit named in `konmari.md` (P1), a commit after the review (P3), §17 against §174 (P4) and a merged follow-up (P6). The code itself is right: a sandbox showed it.
Needs rework: tests in `deliver.test.mjs` for these five cases.

**F2 · MEDIUM** `scripts/review-passes-docs.test.mjs`, `EXCEPTIONS` — the branch turns red as soon as it holds today's `main`.
§126 removed the word that one exception allows, and the test refuses an exception nobody uses. git merges the two without a conflict.
Needs rework: remove the `inbox-lib.mjs` exception. That commit is red by itself; the coordinator merges `main` right after it, and the full tests run on the result.

**F3 · MEDIUM** `scripts/open-findings-lib.mjs:42,48,138` — the reader can miss a finding or a survivor without a word, though the policy says what it cannot read counts as open.
- A quoted passage that opens a code block and does not close it hides everything after it.
- "M3 survived: nothing tests it." as plain text is not seen.
- "survived; not equivalent" counts as equivalent.
- A comment with text behind it swallows the lines up to the next comment's end.
Needs rework: each of the four is unreadable or open, with one test each.

**F5 · MEDIUM** `intents/_templates/review.md`, `/review` step 4, `REVIEW-POLICY.md` — nobody is told that a loose sentence under `## Findings` blocks delivery.
Six of the nine newest reports open that section with one. There is also no instruction for a stop on a line the tool cannot read.
Needs rework: say in all three places that the section holds only findings, or `None`, and where the status of earlier findings and small remarks goes. In `/auto` step 8 and `/deliver`: an unreadable line is corrected in its form, never in what it says.

**F6 · MEDIUM** `REVIEW-POLICY.md` pass 7, `/review`, the reviewer agent, `CLAUDE.md`, `README.md` — in Git Bash, looking up a command name gives a false "nowhere".
Git Bash turns `/live-check` into a Windows path first. §128 warns about the same trap.
Needs rework: put `MSYS_NO_PATHCONV=1` in the recipes, with the reason, held by a test.

**F7 · MEDIUM** `scripts/review-checks-io.mjs`, `review-checks-lib.mjs`, `open-findings-lib.mjs` — 21 behaviours of the spec can be removed without a test noticing.
They are the rows marked F7 under "Mutants".
Needs rework: one assertion each.

**F8 · LOW** `scripts/review-passes-docs.test.mjs` — seven rule sentences that a test name promises, or that carry a limit, are not held.
They are the rows marked F8 under "Mutants".
Needs rework: hold these seven.

**F9 · LOW** four places outside the changed text still say the old thing.
- `sdlc.md:112-114` puts all scripts on the Attested tier.
- `scripts/deliver-lib.mjs:141` says "preconditions 1 to 3".
- The policy explains where passes 2 and 5 went, not that pass 9 used to be the game's footguns, which are now in pass 3.
- `src/engine/sessionPause.test.ts:25` cites pass 9 in that old sense.
Needs rework: correct the four.

**F10 · LOW** `.claude/skills/review/SKILL.md:18` — a `/review` by hand from the main checkout stamps its own version, not the one the branch holds.
The policy (A3) asks for the branch's. Only `/auto` step 5 says so.
Needs rework: one clause at the stamp line.

**F13 · LOW** `REVIEW-POLICY.md:415,422-423`, `README.md` — the leftover list is described as complete, and it is not.
A phrase that stands in more than eight places is dropped in silence, so the most widespread leftover reads as "none". The same passage does not say which files "the kit's text" is, nor that a bare file name matching nothing is skipped.
Needs rework: say the three things in the policy, and let the command print how many phrases it left out.

**F14 · LOW** `.claude/skills/auto/SKILL.md:141` — the new resume row says "no new round" for every blocked dry run.
When the cause is an unreviewed commit or a merge that was not clean, only a new review clears it. §126, now on `main`, says so in the same skill. The spec (B15) grants "no new round" for leftovers only.
Needs rework: limit the row to causes that leave the reviewed code as it was; the others go to a new round.

**F11 · LOW** Worth a look (no change needed): `review:checks` only counts hashes that name no commit here. A hash from before a rebase on the other computer shows up in that count alone.

## The change

- `scripts/open-findings-lib.mjs`, `open-findings-io.mjs` (new) — decide which findings and survivors are open, and for which reports.
- `scripts/deliver-lib.mjs`, `deliver.mjs` — the `open-findings` stop, in the dry run and the real run.
- `scripts/review-checks*.mjs` (new), `package.json` — `npm run review:checks`.
- `scripts/main-sync.mjs`, `update-branch-io.mjs` — one function exported in each.
- `REVIEW-POLICY.md` — the passes, 16 scripts on the Reviewed tier, the fourth merge condition, closing and numbering.
- `/review` 0.5.0, `/auto` 0.4.1, `/deliver` 0.1.3, both reviewer agents, the template — the same rules where they are used.
- `CLAUDE.md`, `README.md`, `sdlc.md`, `intents/README.md` — the command and the closing rule.
- Tests: three new files, three extended.

No file is without a spec item.

## Read before approving

All 23 changed places on Reviewed paths. Nothing to approve yet: this round is rework.

### `REVIEW-POLICY.md`

```diff
@@ -37,2 +37,2 @@
-| **Attested** | `/review` runs every pass and writes `review.md` | read the report, not the diff; if you agree with its scope, merge | `src/ui/**`, `src/scenes/**`, `src/map-editor/**`, `src/engine/**` not listed below, tests-only changes, `scripts/**`, build config |
-| **Reviewed** | same report, plus `## Read before approving`: every risky hunk quoted, each with a second reading by a fresh reviewer | read the report, including `## Read before approving`, then merge; no diff read unless the header says `diff-read: needed` | save format (`src/engine/saveGame.ts`, `src/ui/saveStorage.ts`); undo (`src/engine/history.ts`); rule tables (`src/data/combatTable.ts`, `navalRamming.ts`, `navalBoarding.ts`, `units.ts`, `terrain.ts`); `src/data/map.ts`; `docs/research/**`; this file; lint guardrails — an `eslint.config.js` change that loosens a rule, a `package.json` `lint` script change that raises or removes `--max-warnings`, a new `eslint-disable` comment in `src/`; `.claude/agents/**`, `.codex/agents/**`, `.claude/skills/**`; `.claude/settings.json` (its hooks run on every session) |
+| **Attested** | `/review` runs every pass and writes `review.md` | read the report, not the diff; if you agree with its scope, merge | `src/ui/**`, `src/scenes/**`, `src/map-editor/**`, `src/engine/**` not listed below, tests-only changes, `scripts/**` not listed below, build config |
+| **Reviewed** | same report, plus `## Read before approving`: every risky hunk quoted, each with a second reading by a fresh reviewer | read the report, including `## Read before approving`, then merge; no diff read unless the header says `diff-read: needed` | save format (`src/engine/saveGame.ts`, `src/ui/saveStorage.ts`); undo (`src/engine/history.ts`); rule tables (`src/data/combatTable.ts`, `navalRamming.ts`, `navalBoarding.ts`, `units.ts`, `terrain.ts`); `src/data/map.ts`; `docs/research/**`; this file; lint guardrails — an `eslint.config.js` change that loosens a rule, a `package.json` `lint` script change that raises or removes `--max-warnings`, a new `eslint-disable` comment in `src/`; `.claude/agents/**`, `.codex/agents/**`, `.claude/skills/**`; `.claude/settings.json` (its hooks run on every session); the scripts that push, delete, merge or rebase (§129; their tests stay Attested): `scripts/deliver.mjs`, `scripts/deliver-lib.mjs`, `scripts/deliver-cleanup.mjs`, `scripts/deliver-evidence.mjs`, `scripts/main-sync.mjs`, `scripts/main-sync-lib.mjs`, `scripts/push-branch.mjs`, `scripts/push-branch-lib.mjs`, `scripts/update-branch.mjs`, `scripts/update-branch-io.mjs`, `scripts/update-branch-lib.mjs`, `scripts/claim.mjs`, `scripts/claim-lib.mjs`, `scripts/branch-copy-io.mjs`, `scripts/branch-commit-io.mjs`, `scripts/spawn-intent.mjs` |
```
Sixteen scripts that push, delete, merge or rebase join the Reviewed tier; the other scripts stay Attested. Second reading: agrees; `sdlc.md` still says otherwise (F9).

```diff
@@ -258 +258,3 @@
-   covers this).
+   covers this);
+4. no finding or surviving mutant of the current round is open
+   (`open-findings`; "The report" → "Closing a finding", §129).
```
A fourth condition before a merge: no open finding or survivor. Second reading: agrees; no test holds the sentence (F8).

```diff
@@ -319,71 +321,149 @@
-Each pass reports `pass`, `findings`, or `not run` (with why).
-
-1. **Intent and plan match.** The diff does what `intent.md`'s outcome and
-   `plan.md`'s subtasks say, nothing more. Unplanned scope is a finding.
-   Refactoring mixed into a feature is a finding (guidelines §1.5), except the
-   commits listed in the intent's `konmari.md` (pass 10).
-2. **Type check.** `npm run check:intent` — paste its output. `ROUTE` needs a
-   stated reason or a re-declared type.
-3. **Rulebook fidelity.** Every rule behaviour checked against
-   `docs/research/`, quoting the passage. Re-read the source yourself; don't
-   trust a citation. Compare the French original where the transcription may
-   be OCR-damaged. A quote silently tidied while cited is a finding. A rule
-   fitted to the one worked example rather than the general sentence is the
-   failure §18 made twice — look for it.
-4. **Tests prove the rule, not only pass.** Enumerate mutations from the
-   diff, one per changed behavioural line; run each with `MSYS_NO_PATHCONV=1
-   npm run mutant -- --file <path> --find <text> --replace <text>` (§128: it
-   runs the full suite, guards the harness by checking that the file changed,
-   and restores by copy; never `git checkout --`), confirm something fails, and
-   end with `git status --short` clean. Report killed/survived per line. Fixes
-   must carry a test that failed before the fix.
-   In Git Bash keep `MSYS_NO_PATHCONV=1` in front: without it a `--find` or
-   `--replace` that starts with `/` can be changed on the way in. In
-   PowerShell leave it out. `no result` (exit 1) means a red run that named no
-   failing test, for example a crashed worker: run it again once; a second `no
-   result` goes under Not checked. For every result, compare the `applied`
-   line with the mutant you meant: a shell can change the text, so quote
-   `--find` and `--replace` with single quotes. A mutant that does not parse
-   proves nothing: fix the text and run it again. On a branch cut before §128
-   there is no `mutant` script: run `MSYS_NO_PATHCONV=1 node <main
-   checkout>/scripts/mutant.mjs` with the same options from the worktree, the
-   main checkout written as `C:/…`.
-   A mutant that only an e2e scenario can catch stays by hand: copy the file
-   to your scratch folder first, apply the change, run the scenario, copy it
-   back, and check that `git status --short` is clean.
-5. **Engine/presentation boundary and conventions** (`CLAUDE.md`): rule logic
-   in `src/engine`/`src/data` with tests; `GameState` mutations push history
-   first; die rolls and phase changes stay undo boundaries; `GameState` shape
-   changes update `saveGame.ts` + `saveStorage.ts` + `SAVE_VERSION`; every
-   ambiguous-rule interpretation has a code comment. The layer and import
-   boundaries beyond these conventions are pass 10's.
-6. **Numbers in prose.** Every measurement in the intent's `plan.md`, `plan-history.md`,
-   `README.md`, intent artefacts and test comments is reproducible.
-7. **Documentation.** `README.md` documents new behaviour in its existing
-   style; an implemented "Known simplification" has moved out of that list;
-   `CLAUDE.md` still describes the architecture accurately.
-8. **Guardrails and hygiene.** `npm run lint` passes and the warning cap did
-   not rise; no new dependency without a line in the intent's `plan.md` saying why; no
-   save-file or user-supplied text reaches `innerHTML` or `eval`.
-9. **Repository-specific footguns.** Drift state machine: every frame
-   transition *returns* rather than falling through (§21's recurring bug).
-   AI tiers: headless and AI-vs-AI play stay byte-identical where the change
-   is meant to be presentation-only. Map editor: generated `map.ts` was
-   regenerated, not hand-edited.
-10. **Architecture** (`docs/architecture.md`). Judge the principles marked
-    *Judged* there (5 to 12 and 15 to 17, and the judged half of 1: no
-    browser APIs in `src/engine` or `src/data`) against the plan's "Where this
-    goes" section and the diff. Don't restate the principles; cite them by
-    number. Principle 14 (dependencies) stays in pass 8, and the *Enforced*
-    ones (1 to 4, 13) are failures of `npm run lint` and `check:intent`, not
-    of this pass. A plan without "Where this goes" (written before §61) is
-    judged on the diff alone. Finding kinds: a wrong layer, a misplaced
-    module, or duplication of existing code is **"Needs rework:"**; a real
-    trade-off, a new exception or a new layer is **"Needs decision:"**, and
-    belongs in `docs/architecture.md` (principle 17). When the intent has a
-    `konmari.md`, check it too: its commits stay within the KonMari reach
-    (the diff's lines and what they duplicate, and lowering the ceiling of a
-    budgeted file it shrank), change no test assertion and
-    add no dependency; its `outcome:` matches the commits; what it left is
-    recorded. Report the pass as `not run` if `docs/architecture.md` is
-    missing.
+A pass that does not apply has no row. The report names it on one line above
+the table, for example `Do not apply: 3 (no game path), 11 (no merge of
+main).` (the first line `npm run review:checks -- <branch>` prints). Each row
+says `pass`, `findings`, or `not run` (with why); `not run` is for a pass that
+applies and was not run.
+
+| # | Pass | Runs |
+| --- | --- | --- |
+| 1 | Intent and plan match; also gives the reason for a ROUTE | always |
+| 3 | Game: rulebook fidelity, engine/presentation boundary, game footguns | a game path changed |
+| 4 | Tests prove the rule, and their setup is real | always |
+| 6 | Numbers and citations | always |
+| 7 | Documentation, and the same rule in several files | always |
+| 8 | Guardrails and hygiene | always |
+| 9 | Kit footguns | `scripts/`, `tools/orchestrator/`, `.claude/` or `.codex/` changed |
+| 10 | Architecture | always |
+| 11 | Merges from `main` | the branch holds a merge of `main` |
+
+**2 and 5 are retired** (§129), and their numbers are never used again, so old
+reports and citations keep their meaning. The `check:intent` output stays
+pasted under `## Type check` and the reason for a ROUTE goes in the row of pass
+1; the boundary and conventions check is part of pass 3.
+
+**A game path** is any changed path that is not on the kit list: `intents/`,
+`scripts/` except `scripts/unity-*`, `tools/orchestrator/`, `.claude/`,
+`.codex/`, `docs/` except `docs/research/`, Markdown files at the root,
+`maintainers.yml`, and the package, lint and test configuration
+(`package.json`, `package-lock.json`, `eslint.config.js`, `vitest.config.ts`,
+`playwright.config.ts`). A path nobody listed therefore runs pass 3.
+
+- **1. Intent and plan match; also gives the reason for a ROUTE.** The diff
+  does what `intent.md`'s outcome and `plan.md`'s subtasks say, nothing more.
+  Unplanned scope is a finding. Refactoring mixed into a feature is a finding
+  (guidelines §1.5), except the commits listed in the intent's `konmari.md`
+  (pass 10). When `npm run check:intent` reports `ROUTE`, its row says
+  "ROUTE, reason: …" (`npm run deliver` reads it there), or the type is
+  re-declared.
+- **3. Game: rulebook fidelity, engine/presentation boundary, game footguns.**
+  *Rulebook:* Every rule behaviour checked against
+  `docs/research/`, quoting the passage. Re-read the source yourself; don't
+  trust a citation. Compare the French original where the transcription may
+  be OCR-damaged. A quote silently tidied while cited is a finding. A rule
+  fitted to the one worked example rather than the general sentence is the
+  failure §18 made twice — look for it.
+  *Boundary and conventions* (`CLAUDE.md`): rule logic
+  in `src/engine`/`src/data` with tests; `GameState` mutations push history
+  first; die rolls and phase changes stay undo boundaries; `GameState` shape
+  changes update `saveGame.ts` + `saveStorage.ts` + `SAVE_VERSION`; every
+  ambiguous-rule interpretation has a code comment. The layer and import
+  boundaries beyond these conventions are pass 10's.
+  *Footguns:* Drift state machine: every frame
+  transition *returns* rather than falling through (§21's recurring bug).
+  AI tiers: headless and AI-vs-AI play stay byte-identical where the change
+  is meant to be presentation-only. Map editor: generated `map.ts` was
+  regenerated, not hand-edited.
+- **4. Tests prove the rule, and their setup is real.** Enumerate mutations from the
+  diff, one per changed behavioural line; run each with `MSYS_NO_PATHCONV=1
+  npm run mutant -- --file <path> --find <text> --replace <text>` (§128: it
+  runs the full suite, guards the harness by checking that the file changed,
+  and restores by copy; never `git checkout --`), confirm something fails, and
+  end with `git status --short` clean. Report killed/survived per line. Fixes
+  must carry a test that failed before the fix.
+  In Git Bash keep `MSYS_NO_PATHCONV=1` in front: without it a `--find` or
+  `--replace` that starts with `/` can be changed on the way in. In
+  PowerShell leave it out. `no result` (exit 1) means a red run that named no
+  failing test, for example a crashed worker: run it again once; a second `no
+  result` goes under Not checked. For every result, compare the `applied`
+  line with the mutant you meant: a shell can change the text, so quote
+  `--find` and `--replace` with single quotes. A mutant that does not parse
+  proves nothing: fix the text and run it again. On a branch cut before §128
+  there is no `mutant` script: run `MSYS_NO_PATHCONV=1 node <main
+  checkout>/scripts/mutant.mjs` with the same options from the worktree, the
+  main checkout written as `C:/…`.
+  A mutant that only an e2e scenario can catch stays by hand: copy the file
+  to your scratch folder first, apply the change, run the scenario, copy it
+  back, and check that `git status --short` is clean.
+
+  *Setup.* For each test that is the only proof of a changed behaviour, ask
+  whether its setup reaches the code as real use does:
+  - a game phase or state is reached through the engine's own step
+    (`advancePhase`), not built by hand;
+  - a branch has the upstream, worktree and origin that the real command
+    gives it;
+  - a refusal comes from the guard under test, not from something after it (a
+    server hook, a later check);
+  - the test does not itself do a step the code should do (a fetch, a save);
+  - fixtures use different values where the code could mix them up.
+
+  A gap is a finding of this pass, not a new kind. It is HIGH when that test is
+  the only proof of a behaviour in the spec, or of a guard on a push or delete.
+- **6. Numbers and citations.** Every measurement in the intent's `plan.md`, `plan-history.md`,
+  `README.md`, intent artefacts and test comments is reproducible.
+  `npm run review:checks` lists three kinds of citation: a commit hash in the
+  intent's files that is on neither the branch nor `main`; a `path:line` in
+  them whose file is missing or shorter; and, there and in the kit's text, an
+  "until §N" or "once §N" whose §N is merged. Check each one; a wrong one is a
+  finding. It cannot tell whether a line that still exists still says what was
+  cited.
+- **7. Documentation, and the same rule in several files.** `README.md` documents new behaviour in its existing
+  style; an implemented "Known simplification" has moved out of that list;
+  `CLAUDE.md` still describes the architecture accurately.
+  *The same rule:* `npm run review:checks` lists the leftovers, two-word
+  phrases the branch removed from the kit's text that still stand elsewhere.
+  For each rule the branch changes, look up at least its command, heading,
+  stop reason or field name with `--phrase "<text>"`. The report names the
+  phrases used and says `agrees` or `differs` for each listed place outside the
+  diff (identical answers may be grouped); a difference is a finding.
+  *By reading:* for each name, path or text form that one side writes and
+  another reads (a folder name, a commit subject, a header field), do both
+  sides state the same form? The command does not check this.
+- **8. Guardrails and hygiene.** `npm run lint` passes and the warning cap did
+  not rise; no new dependency without a line in the intent's `plan.md` saying why; no
+  save-file or user-supplied text reaches `innerHTML` or `eval`.
+- **9. Kit footguns.** Look for each of these, with the case it comes from:
+  - a push that is forced, or to another ref; unreviewed content reaching
+    `main` (§123 F1);
+  - git run outside a sandbox in a test, or with an undefined `cwd` (§111 F3);
+  - a run stopped halfway and started again (§113 F1, §111 F10);
+  - a failed command read as an empty answer (§123 F3);
+  - a branch with no upstream, or whose upstream is behind (§127);
+  - something changing between a fetch and the push or delete (§112 F12);
+  - the user's own git settings (§113 F2, F8);
+  - Windows: CRLF, encoding, locked files, signals, `shell` spawning;
+  - a hook's time limit under load (§112 F3).
+- **10. Architecture.** (`docs/architecture.md`). Judge the principles marked
+  *Judged* there (5 to 12 and 15 to 17, and the judged half of 1: no
+  browser APIs in `src/engine` or `src/data`) against the plan's "Where this
+  goes" section and the diff. Don't restate the principles; cite them by
+  number. Principle 14 (dependencies) stays in pass 8, and the *Enforced*
+  ones (1 to 4, 13) are failures of `npm run lint` and `check:intent`, not
+  of this pass. A plan without "Where this goes" (written before §61) is
+  judged on the diff alone. Finding kinds: a wrong layer, a misplaced
+  module, or duplication of existing code is **"Needs rework:"**; a real
+  trade-off, a new exception or a new layer is **"Needs decision:"**, and
+  belongs in `docs/architecture.md` (principle 17). When the intent has a
+  `konmari.md`, check it too: its commits stay within the KonMari reach
+  (the diff's lines and what they duplicate, and lowering the ceiling of a
+  budgeted file it shrank), change no test assertion and
+  add no dependency; its `outcome:` matches the commits; what it left is
+  recorded. Report the pass as `not run` if `docs/architecture.md` is
+  missing.
+- **11. Merges from `main`.** For each merge of `main` on the branch's own
+  line, `npm run review:checks` says `clean`, or lists the files settled by
+  hand and, per file, the test names present on either side and missing from
+  the result, and the lines either side added that are missing. Read `git show
+  --remerge-diff <merge>` for each file settled by hand and explain each
+  missing test or line; one nobody can explain is a finding, HIGH when it was
+  the only proof of a behaviour. A merge of another branch is not one of
+  `main`. The command names a file, not a wrong order inside it: read the hunk.
```
The passes. Numbers 2 and 5 are retired, the game passes become pass 3, the kit footguns pass 9, merges of `main` pass 11. The old texts are kept. Second reading: objections, now F9 (old pass 9) and F13 (the leftover list); the rest agrees.

```diff
@@ -453 +533,31 @@
-number in the round it was written in; a new round numbers its findings from F1.
+number in the round it was written in.
+
+**Finding numbers** (§129). Numbers run on through the rounds of an intent: a
+new finding takes the next number never used, and a finding still open from an
+earlier round is repeated in the current `## Findings` with its number.
+
+**Closing a finding** (§129). A known finding does not ship open, whatever its
+severity, a "Worth a look" included. When a finding of the current round is
+settled, one of these is the last line of its block:
+
+- `Closed: fixed <hash>`: a commit in the reviewed code, or one `konmari.md`
+  lists;
+- `Closed: follow-up §<id>`: an intent on `main` that is not this one, not
+  delivered and not abandoned, and whose `intent.md` names `§<this id> F<n>`.
+  One follow-up intent may collect the leftovers of several reviews;
+- `Closed: decided <letter> (<who>)`: only on a "Needs decision:" finding
+  whose `Recommend` line ends in `→ taken: <the same letter>`.
+
+In `## Mutants`, a survivor's row names its finding (`F<n>`) or says
+`equivalent — <why>`. When a round needs rework anyway, every LOW finding with
+a known fix is marked "Needs rework:" too, so it costs no extra round.
+
+`npm run deliver`, and its dry run, stop at `preconditions` with
+`open-findings` on a finding or survivor not settled so, and what they cannot
+read counts as open. This applies to reports stamped `/review` 0.5.0 or later:
+older ones deliver as before, and one with no readable stamp delivers with the
+note "open findings not checked". A round is stamped with the `/review`
+version its branch holds when its passes start. When only leftovers remain,
+ask `/intent --fix the leftovers of §<id>: F2, F3`; once that intent is on
+`main`, the coordinator writes the `Closed:` lines in `review.md` in one
+commit, `§<id>: findings closed`, with no new round.
```
Numbers run on through the rounds, and the three ways to close a finding. Second reading: objections, now F4 and F12; the rest agrees.

### `.claude/agents/heraklios-reviewer.md`

```diff
@@ -10 +10 @@
-**`REVIEW-POLICY.md` is the policy you apply** — its tiers, its ten passes,
+**`REVIEW-POLICY.md` is the policy you apply** — its tiers, its passes,
```
No fixed count of passes. Second reading: agrees.

```diff
@@ -97,0 +98,7 @@
+Start with `npm run review:checks -- <branch>` (from the main checkout when the
+branch does not have it): it names the passes that do not apply and lists
+citations, leftovers and merge losses. It runs no test and writes nothing.
+
+**Always:** items 2, 3, 5 and 6. **When pass 3 applies** (a game path changed):
+items 1 and 4 too.
+
```
Run the command first; the game checks only when pass 3 applies. Second reading: agrees.

### `.claude/skills/auto/SKILL.md`

```diff
@@ -6 +6 @@
-  version: 0.4.0
+  version: 0.4.1
```
Version. Second reading: agrees.

```diff
@@ -140,0 +141 @@
+| ship dry-run blocked | once the cause is gone (for leftovers, the follow-up intent is on `main`: write the `Closed:` lines in `review.md` in one commit, `§<id>: findings closed`, and push the branch), step 8 again; **no new round** |
```
A resume row for a blocked dry run: no new round. Second reading: objection, now F14.

```diff
@@ -243 +244,4 @@
-   decision:" (`REVIEW-POLICY.md` → "The report").
+   decision:" (`REVIEW-POLICY.md` → "The report"). When the round's passes start,
+   read `.claude/skills/review/SKILL.md` and `intents/_templates/review.md` **in
+   the worktree** (§129): a report is never held to a rule its reviewer had not
+   read. Name the version that worktree copy states in the reviewer's brief.
```
The reviewer and the coordinator read the skill in the worktree. Second reading: agrees.

```diff
@@ -247 +251 @@
-   heraklios/review@<the version that skill states> -->`, copied from the
+   heraklios/review@<the version that worktree copy states> -->`, copied from the
```
The stamp is the version of that copy. Second reading: agrees.

```diff
@@ -423 +427,3 @@
-blocked` and relay it. Set `auto_stopped: ready for /deliver` and commit it, so
+blocked` and relay it. For an `open-findings` stop, list the findings left and
+give the words to say, `/intent --fix the leftovers of §<id>: F2, F3`: you never
+claim an id or draft that intent yourself. Set `auto_stopped: ready for /deliver` and commit it, so
```
Names the leftovers and the words to say. Second reading: objection, now F4.

### `.claude/skills/deliver/SKILL.md`

```diff
@@ -6 +6 @@
-  version: 0.1.2
+  version: 0.1.3
```
Version. Second reading: agrees.

```diff
@@ -86,0 +87,7 @@
+- **Stopped at `open-findings`:** list each finding or survivor the script
+  names. A finding that needs no rework is closed by a follow-up intent; give
+  the words to say, `/intent --fix the leftovers of §<id>: F2, F3`. Once that intent
+  is on `main`, write the `Closed:` lines in `review.md` on the intent's
+  branch in one commit, `§<id>: findings closed`, run `npm run push-branch --
+  <id>`, and run `/deliver` again only on the maintainer's request. Never
+  claim an id or write a `Closed:` line for a follow-up that is not there.
```
What to do at an `open-findings` stop. Second reading: objections, now F4 and F5.

### `.claude/skills/review/SKILL.md`

```diff
@@ -6 +6 @@
-  version: 0.4.1
+  version: 0.5.0
```
Version. Second reading: agrees.

```diff
@@ -18 +18 @@
-Stamp: `<!-- generated-by: heraklios/review@0.4.1 -->` as the first line of
+Stamp: `<!-- generated-by: heraklios/review@0.5.0 -->` as the first line of
```
The stamp line. Second reading: objection, now F10.

```diff
@@ -50,0 +51 @@
+npm run review:checks -- <branch>   # facts for passes 3, 6, 7, 9 and 11; runs no test
```
The command in the list. Second reading: agrees; the Git Bash trap is F6.

```diff
@@ -54,0 +56,4 @@
+`review:checks` reads the committed tip of the branch. When the branch does not
+have the script, run it from the main checkout with the branch as argument. Its
+first line is the report's `Do not apply:` line.
+
```
Run it from the main checkout for an older branch. Second reading: agrees.

```diff
@@ -71,2 +76,7 @@
-Run all ten from `REVIEW-POLICY.md`, in order. For each, record
-`pass`, `findings (n)`, or `not run — <why>`. Pass 4 (mutations) is the
+Run every pass of `REVIEW-POLICY.md` → "Passes" that applies, in order. For
+each, record `pass`, `findings (n)`, or `not run — <why>`; one that does not
+apply has no row. The setup check of pass 4 and the lists of the other passes
+stand in the policy only: read them there. For the same rule in several files
+(pass 7), look up each changed rule with `npm run review:checks -- <branch>
+--phrase "<text>"`, name the phrases used and say `agrees` or `differs` for each
+place listed outside the diff. Pass 4 (mutations) is the
```
Run the passes that apply, and look up each changed phrase. Second reading: agrees; the Git Bash trap is F6.

```diff
@@ -115,0 +126,8 @@
+- **Closing and numbers** (the policy's "Closing a finding", §129). A finding
+  that is settled ends with `Closed: fixed <hash>`, `Closed: follow-up §<id>`
+  or, on a "Needs decision:" finding only, `Closed: decided <letter> (<who>)`
+  when its `Recommend` line ends in `→ taken: <that letter>`. A surviving
+  mutant's row names its finding or says `equivalent — <why>`. Numbers run on
+  through the rounds: repeat a finding still open with its number, and give a
+  new one the next number never used. In a round that needs rework anyway, mark
+  every LOW finding with a known fix "Needs rework:".
```
Closing lines and numbers. Second reading: agrees; F12 is settled in the policy.

```diff
@@ -193 +211,4 @@
-result, record `live_checked:`, then merge". If they ask you to merge, apply
+result, record `live_checked:`, then merge". When the only findings or
+survivors left open are leftovers that need no rework, list them and give the
+words to say: `/intent --fix the leftovers of §<id>: F2, F3`. Once that intent
+is on `main`, write the `Closed:` lines; `npm run deliver` refuses until then. If they ask you to merge, apply
```
The words for leftovers. Second reading: objection, now F4.

### `.codex/agents/heraklios-reviewer.toml`

```diff
@@ -10 +10 @@
-ten passes, and the report format to use.
+passes, and the report format to use.
```
No fixed count of passes. Second reading: agrees.

```diff
@@ -14,0 +15,5 @@
+Run npm run review:checks -- <branch> first: it names the passes that do not
+apply and lists citations, leftovers and merge losses. It writes nothing.
+
+When pass 3 applies (a game path changed):
+
```
The game checks move under "When pass 3 applies". Second reading: agrees.

```diff
@@ -27 +32 @@
-Re-run or request verification with npm run verify and npm run check:intent.
+Always: re-run or request verification with npm run verify and npm run check:intent.
```
The other checks always run. Second reading: agrees.

The second reading was done by a fresh reviewer who had not seen this report. It also read the hunks in `CLAUDE.md`, `README.md`, `sdlc.md` and `package.json`: agrees, except the README's leftover sentence (F13).

## Live check

- owed: rule 3, the first item under "Not checked". It runs after the rework.
- steps:
  1. [agent] In the worktree, save `git status --short` and `git for-each-ref`, then `npm run review:checks -- feat/129-review-passes-fit-kit-work --phrase "not run"` — you should see: the `Do not apply:` line, without 11 (and without 3, once F9 touches `src/`); each update from `main` as `clean`; places under the phrase. Status and refs are unchanged.
  2. [agent] `npm run review:checks -- 6f592749 --base '6f592749^2'` — you should see: under `cafe1b46`, `scripts/hold.mjs` with its lost `npm run claim` line; under `6f592749`, five lost tests of `scripts/main-sync-lib.test.mjs`.
  3. [agent] In a disposable clone with its push URL set to `DISABLED`, and `user.email` and `heraklios.computer` copied from the real clone: merge this branch into the clone's `main`, make a probe intent with one changed file under `docs/` and a `review.md` stamped 0.5.0, verdict attest, with one "Worth a look" finding; then `npm run deliver -- <id> --dry-run` — you should see: `WOULD STOP preconditions open-findings`, F1 and the words for the follow-up. With the stamp at 0.4.1, no `open-findings`.
  4. [agent] In that clone, stamp 0.5.0 again, commit a follow-up intent on `main` that holds the printed words, and close F1 with it — you should see: no `open-findings`.

## Not checked

- `review:checks` and a `deliver` dry run on the final code, on this repository's history: the reason the live check is owed.
- The survivors over the full suite: they ran against the nearest test files only.
- A real `deliver` past the preconditions with a `Closed:` line; dry runs only.
- This branch merged together with §116, §130 and §131.
- Whether a reviewer really answers `agrees` or `differs`; no test can show it.
- Two tests with the same name, one of them lost in a merge: the command would not list it.

## Earlier rounds

- None; this is round 1.

---

Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent match | pass; subtasks 0 to 8 done, nothing unplanned |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | not run; no rule code |
| 4 | Tests prove the rule | findings (F1, F7, F8) |
| 5 | Boundary and conventions | not run; no change in `src/` |
| 6 | Numbers in prose | pass |
| 7 | Documentation | findings (F4, F5, F6, F9, F10, F12, F13, F14) |
| 8 | Guardrails | pass; 17 warnings, cap 17, no new dependency |
| 9 | Footguns | findings (F2, F3, F6) |
| 10 | Architecture | pass; decisions pure, git in the `-io` files |

The branch's own checks, tried on this branch as evidence: `Do not apply: 3 (no game path).`; the merge 53a6baca is `clean`; 29 citation lines, 23 of them from output quoted in the plan's Progress; the phrase `scripts, tests` found the stale line in `sdlc.md` (F9). On §93, §116, §126 and §131 no committed review is suddenly refused.

## Type check

```
type-check: PASS (intent 129, feature)
  note:  25 file(s), 2188 line(s) changed outside intents/.
  note:  updates from main: 1
```

## Mutants

Run in throwaway copies against the nearest test files, not with `npm run mutant`: 51 killed, 67 survived. The ones the rework must kill:

| Mutant | Result |
| --- | --- |
| P1 no `konmari.md` match; P2 any hash accepted; P3 `HEAD` for the reviewed commit; P4 folder prefix without `-`; P6 `merged:` ignored | survived; F1 |
| O7, O32 MEDIUM and other severities not read; O14 a bullet's second line; O22 no Recommend line; O24 text after the taken letter; O26 `Fnull` in the words | survived; F7 |
| C4, C5 `tools/orchestrator/` or `.codex/` no kit path; C21 "one side removed it" shown wrongly; C22 lines the base already had | survived; F7 |
| I2 a rebased `main` commit; I4 other lines of history; I6 other intents' files; I7, I8 `merged:` or `done` alone; I9 a hash only on `main`; I10 no intent folder; I12 "until §N" in the kit's text; I13, I21 `konmari.md`, `intent.md` and `spec.md`; I17 the merge base | survived; F7 |
| W1 the fourth condition; W7 the Runs column; W8 the kit's paths; W9 the stamp rule; W14, W15 "never claim an id"; W16 the reviewer's "Always" list | survived; F8 |
| 27 smaller ones (for example O5, O12, O13, C7, I3, I15, W2 to W6, W11 to W13, W17 to W19) | survived, accepted; worth an assertion where cheap |
| C14, C18, I11, I20, O27, O31, P5 | survived, equivalent or nearly |

## Verified myself vs. taken on trust

- Reviewer, ran: `check:intent`, `tsc`, `eslint`, seven single test files in a scratch clone (226 tests), the same files on the branch merged with `main` (one failure, F2), 118 mutants, `review:checks` on four branches and one old merge, and `deliver --dry-run` in a sandbox with its own origin.
- **Coordinator, re-run** — `npm run verify` at 65bad59f: exit 0, 186 files, 3052 tests passed, 2 skipped, 17 warnings.
- **Coordinator, re-run** — `npm run check:intent`: PASS, the text above.
- **Coordinator, re-run** — the 33 survivors of F1, F7 and F8 with another runner, in another copy, against the same test files: 33 survived again. Not run over the full suite, since the rework must kill them.
- On trust: the implementer's failing-first quotes, and the spec's survey counts.
