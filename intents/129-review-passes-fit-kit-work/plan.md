<!-- generated-by: heraklios/build-plan@0.3.0 -->
# §129 plan — The review passes find what escapes today: rules worded differently in several files, tests that pass whatever the code does, kit footguns and merges of main

Intent: [intent.md](intent.md) · Spec: [spec.md](spec.md)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

## Decisions

What you decide: Nothing open: G1-G4 are answered below.

### Gaps

**G1. Finding numbers across rounds** (B13, S6)
B13 repeats an open finding "with its number" and has the follow-up name `§<id> F<n>`. The policy says "a new round numbers its findings from F1" (`REVIEW-POLICY.md:437`), so one report could hold two F2, and `§129 F2` could mean either.
a) numbers run on through the rounds of an intent: a new finding takes the next number never used · b) rounds restart at F1, and a repeated finding is written `F2 (r1)`, also in the follow-up
Recommend a: §111 already did it (F13 to F30), and `§<id> F<n>` then means one thing. → taken: a

**G2. A finding you decided to leave as it is** (B13, S1, S6)
A "Needs decision:" finding often offers "keep it" (§123 F4 b, §126 F3 b). B13 has only two ways to close, a fix or a follow-up, so choosing "keep it" would still need an intent.
a) a third form, `Closed: decided <letter> (<who>)`, accepted only on a "Needs decision:" finding whose `Recommend` line ends in `→ taken: <the same letter>` · b) no third form: such a finding also needs a fix or a follow-up
Recommend a: you ruled that nothing is wrong, so there is nothing to follow up. It is not Q3 b: a "Worth a look" finding still cannot be accepted by words alone. It amends B13 and AC8. → taken: a

**G3. Which `/review` version a round is stamped with** (B14, S2, S6)
`/auto` says the stamp is "copied from the skill", not from which copy. After this merges, `main` has the new skill while an open branch may still have the old policy, which is what its reviewer reads.
a) the version in the branch under review when the round's passes start; its step 4 and template are used too · b) the version on `main` when the report is written
Recommend a: a report is then never held to a rule its reviewer had not read. `/auto` updates the branch from `main` at each round start, so the new version arrives by itself. → taken: a

**G4. A report whose first line is not a readable `/review` stamp** (B14, S1)
B14 speaks of stamped reports only. Every committed report has a stamp; the sandbox reviews in the `deliver*` tests of `main`, §116 and §127 have none.
a) deliver as today, with a note line "open findings not checked: review.md has no /review stamp" · b) stop until the stamp is there
Recommend a: b would break those fixtures on three open branches, to guard against a case that has not occurred. → taken: a

### Weak points

- **The findings reader is strict, and past reports would fail it.** Of the 19 current reports from §105 to §125, only 4 (§111, §113, §123, §125) write every finding as `**F<n> · <SEVERITY>**`. The template asks for it since `/review` 0.4.0. A reviewer who drifts from it will meet `open-findings`, with the line quoted.
- **It lowers §116's autonomy.** A run at `autonomy: deliver` with one open LOW stops at `ship dry-run blocked`, and §116 lowers the level at that stop. The spec implies it; nothing here softens it.
- The leftover list is short (3 to 9 phrases on five branches), so it is cheap to read, but it misses most cases, as the spec says.
- The search for push and delete calls reads quoted git words. A call built from variables escapes it.
- The docs test pins words. That a reviewer really answers "agrees" or "differs" rests on the skill.

### Answers and amendments

- 2026-12-22T14:57Z eric@new-lenovo: "129 all recommended, /auto 129" — G1 a, G2 a, G3 a, G4 a (spec A1-A4).

## Goal

Every kind of defect that escaped review has a named pass that looks for it, a kit-only review no longer lists passes that cannot apply, and one read-only command gives the reviewer the facts a search can find. `deliver` refuses a report that still has an open finding or an unexplained surviving mutant, for reports written under the new `/review` only.

## Risks

- **Blocking a run that is open now.** See "Which reports the rule applies to" under S1. T4 delivers stamps 0.3.0, 0.4.0 and 0.4.1 with an open LOW.
- **Versions compared as text.** `0.10.0` is later than `0.5.0`; T3 has that case.
- **A reader that fails open.** Text in `## Findings` that belongs to no recognised finding counts as open. A git error while checking a `Closed:` line refuses.
- **An empty list that looks like a clean one.** Every section of `review:checks` that could not be computed says so (B7, §123 F3's lesson).
- **Tests that prove nothing.** Sandbox merges are made with real `git merge` and a real conflict, not by writing a merge commit's tree directly. Each refusal is tested with everything else valid.
- **Losing a check while rewording the passes.** T14 holds the old sentences of passes 3, 5 and 9 and looks for them word for word.
- **Markdown renumbers lists.** An ordered list 1, 3, 4 is shown as 1, 2, 3. The passes become `- **3. Game.** …` bullets under a table.
- **Text conflicts**, with six intents on the same files: see "Open branches".
- **CRLF:** the checkout is CRLF, git blobs may be either. Every reader normalises first.
- **The lint cap** (17) does not move; functions stay under 80 lines and complexity 20.
- **Drift-machine fall-through** does not apply: no game code changes.

## Verified against the codebase

Re-read on `main` at `0bc60049`; nothing outside `intents/` changed since the spec's `98c35912`.

- `scripts/deliver-lib.mjs:90-99` — `konmariCommits`; `:149-178` — `checkPreconditions`, ordered verdict, reviewed-commit, unreviewed-changes, check-intent (S1, S2)
- `scripts/deliver-lib.mjs:66-78` — `routeReasonStated` skips only `## Type check` and `## Earlier rounds`; `:54-65` — its comment cites the pass 2 row (S5)
- `scripts/deliver-lib.test.mjs:29-38` — the `good` fixture; `:41` — the `checkPreconditions` tests; `:187-200` — the ROUTE row forms (S1, S5)
- `scripts/deliver.mjs:149-155` — `preconditionInputs` already holds `reviewText` and `konmariText`; `:164-169` — `evaluatePreconditions`; `:262-266` — the dry run; `:284-292` — the real run, whose first check comes before any write (S2)
- `scripts/deliver.test.mjs:77-102` — `makeIntent`: a review without a stamp, findings `- none`, `body` after it (S2)
- `scripts/intent-check-lib.mjs:365-373` — `parseReviewHeader` stops at the first `## ` (S6)
- `scripts/session-io.mjs:13`, `:57-63` — `git`, `intentDirsAt(root, ref)` (S2, S4)
- `scripts/update-branch-io.mjs:24`, `:54-57`, `:186-192` — `run` (never throws), `mergeTreeOf` (not exported), `p2BringsNothing` (S4)
- `scripts/update-branch-lib.mjs:123-132` — `parseMergeTree`: tree, conflict, paths (S4)
- `scripts/main-sync.mjs:94-97` — the batch reader of many paths on a ref, not exported; `scripts/size-budget-lib.mjs:153` — `parseCatFileBatch` (S4)
- `scripts/test-support/sandbox-git.mjs:16` — `sandboxGit(root)`, refuses a cwd outside its temp folder (S4)
- `REVIEW-POLICY.md:317-373` — "Passes", an ordered list; `:375-378` — "Finding vs nit" (S5)
- `REVIEW-POLICY.md:37-38` — the Attested and Reviewed rows (S7)
- `REVIEW-POLICY.md:236-258` — the three merge preconditions; `:416-421` — the two kinds of rework; `:428-437` — "Earlier rounds" (S6)
- Pass citations outside the policy: `.claude/agents/heraklios-reviewer.md:10` ("its ten passes"), `:14`; `.codex/agents/heraklios-reviewer.toml:10` ("ten passes"); `.claude/skills/review/SKILL.md:68-69`, `:103`; `.claude/skills/build-plan/SKILL.md:67`; `.claude/skills/konmari/SKILL.md:80`; `docs/architecture.md:3`, `:12`, `:76` (S5)
- `.claude/agents/heraklios-reviewer.md:79-118` — "What to check", six items; `.codex/agents/heraklios-reviewer.toml:15-25` — the same for Codex (S5)
- `.claude/skills/review/SKILL.md:18` — the stamp; `:66-72` — §3; `:76-94` — the layout and the finding form; `:166-174` — §5 (S5, S6)
- `intents/_templates/review.md:31-40`, `:77-82`, `:88-94` — the findings comment, `## Passes`, `## Mutants` (S6)
- `.claude/skills/auto/SKILL.md:107-123` — the resume table, with no row for `ship dry-run blocked`; `:216-227` — launching the reviewer and stamping; `:361-365` — the blocked dry run (S6)
- `scripts/stops-lib.mjs:41` — `ship dry-run blocked` is a known stop (S6)
- `.claude/skills/deliver/SKILL.md:52-58`, `:87-91` — the dry run, "Stopped" (S6)
- `sdlc.md:126-130`; `intents/README.md:245` — the checks before a merge; who writes `review.md` (S6)
- `scripts/templates-docs.test.mjs:134`, `:145-150`, `:215` — the review headings, `/review`'s step 4 names them, the pinned versions (S6)
- `scripts/review-layout.test.mjs:82-101` — every committed report still parses (S6)
- `CLAUDE.md:26` — the `check:intent` line of the command list; `package.json:17` (S4)

Open branches, read with `git show`:

- §116 `47b757cb`: `scripts/autonomy-lib.mjs:148-165` — `REVIEWED.paths`, matched exactly or by `/**`; `scripts/autonomy-lib.test.mjs` "covers every backticked token" expects each token of the policy's Reviewed row there (S7)
- §116: `runCheckIntent` moved to `scripts/deliver-auto.mjs`; `--auto` goes through `beforeMerge`, so through `evaluatePreconditions`; `scripts/deliver-push.mjs:111` pushes (S2, S7)
- §126 `73e5efb0`, §127 `7dc0caad`, §128 `6072b1f7`: the passages named under "Open branches" (S2, S5, S6)

## Where this goes

- **New modules:**
  - `scripts/open-findings-lib.mjs`: decides which findings and survivors of a report are not settled, and whether the rule applies. Pure.
  - `scripts/open-findings-io.mjs`: reads the git facts a `Closed:` line needs.
  - `scripts/review-checks-lib.mjs`: works out the passes that apply, leftovers, phrase places, merge losses and bad citations from texts. Pure.
  - `scripts/review-checks-io.mjs`: reads the branch, its merges and the kit's text from git.
  - `scripts/review-checks.mjs`: the command line.
- **Modules touched:** `deliver-lib.mjs`, `deliver.mjs`, `main-sync.mjs` and `update-branch-io.mjs` (one export each), `package.json`, and the documents of S5 to S7.
- **Why there** (`docs/architecture.md`): kit tooling in `scripts/` (4); decisions pure and tested without git (15); one job per file and none near 500 lines (12, 13); one reader for "clean merge" and one for batches of files (6); no new dependency (14).
- **Budget lines:** none.

## Subtasks

**Open branches.** `main` may hold some of them when this starts. For each subtask, "if merged" says what to do. If one is not merged, change nothing for it: whichever merges second adapts.

| Subtask | Same passage changed by | If it has merged |
| --- | --- | --- |
| S2 | §116, §127 and §128 in `deliver.mjs` | the edit is in `preconditionInputs` and beside the two `acceptedUpdateLines` loops; put it there wherever they moved |
| S1 | §116, §127 add to `deliver-lib.test.mjs` | the new tests follow the `checkPreconditions` block, not the end of the file |
| S4 | §116, §128, §130 add `package.json` scripts and `CLAUDE.md` command lines | add ours beside `check:intent`; keep theirs |
| S5 | §128: pass 4 in the policy, `/review` §3, reviewer agent; pinned by `mutant-rules-docs.test.mjs` | keep its `npm run mutant` wording as it stands inside the new pass 4 bullet and §3; run that test |
| S5 | §131: reviewer agent lines 24-26, 68-69, 81, 89-100 | keep its text; only the introduction and the grouping of "What to check" are ours |
| S6 | §128: `/review` 0.4.1, `/auto` 0.4.0, the version pin | take the next free versions (below) |
| S6 | §116: `/auto` steps 8 and 9, `/deliver`, `sdlc.md`; §126: `/auto` lines 119, 205; §130: the sampling bullets | different sentences; keep both |
| S7 | §116: `REVIEWED.paths` | add S7's names there in the same commit, and `scripts/deliver-push.mjs` to the row and the list |
| S7 | §130: `sample-io.mjs` deletes folders | the search will name it: add it to the row, with `REVIEWED.paths` |

**Versions.** On the branch's base, `/review` takes the next free minor version, 0.5.0 unless `main` already has it. `/auto` and `/deliver` take the next free patch version. Below, 0.5.0 stands for the version taken. If `main` brings in a higher one before this merges, the version, `CLOSINGS_SINCE` and the pin in `templates-docs.test.mjs` move together. After the merge `CLOSINGS_SINCE` never changes.

0. **Re-read.** On the branch's base, re-read every entry under "Verified against
   the codebase". Note a moved line in `## Progress`; a changed meaning stops
   (`spec or plan amendment needed`). Note there which of the open branches have merged.
1. **`open-findings-lib.mjs`** (B13, B14), with `checkPreconditions` taking an optional `open` list and failing with `open-findings` after unreviewed-changes and before check-intent.
   - **Which reports the rule applies to.** Take the first line of `review.md`, without a byte-order mark or a trailing CR. It must match, whole, `<!-- generated-by: heraklios/review@X.Y.Z -->`. Compare X, then Y, then Z as numbers with `CLOSINGS_SINCE = [0, 5, 0]`. Equal or later: the rule applies. Earlier: deliver as today. No match: *(G4)* deliver as today, with the note. No other line and no date is looked at.
   - Only writing a round writes the stamp. `/konmari`, `/live-check`, the `Closed:` commit and delivery leave line 1 alone.
   - So for the runs open now: §93's report (0.3.0) and §126's (0.4.0) deliver as today. So does any round of §116, §127 or §128 written before this merges (0.4.0 or 0.4.1). A round that starts on a branch already updated with this change is written under the new `/review`, and the rule applies. This intent's own report is judged by the `deliver` then on `main`, which does not have the rule.
   - `readFindings(text)`: the current round only (up to `# Round <n> (history)`). The section is a line starting `None` or `- none` and nothing else, or blocks that each start `**F<n> · <SEVERITY>**`. Any other text before the first block, a bold severity line in another form inside a block, and a repeated number are `unreadable`, quoted at 80 characters.
   - `readSurvivors(text)`: table rows and bullets under `## Mutants` whose Result cell (the whole row when there is no such column), without its code spans, says survived. Each needs an `F<n>` that is in `## Findings`, or `equivalent — <why>`.
   - `openFindings({ text, id, facts })` returns the list. The last non-empty line of a block must be `Closed: fixed <hash>`, `Closed: follow-up §<n>` or *(G2)* `Closed: decided <letter> (<who>)`.
   - A follow-up names the finding when its `intent.md`, whitespace collapsed, has `§<id> F2` or a list such as `§<id> F2, F3 and F5`; `F2` never matches `F21`.
   - `leftoverWords(id, numbers)` gives `/intent --fix the leftovers of §<id>: F2, F3`, the one place a script builds it.
2. **`deliver` applies it** (B14). `open-findings-io.mjs` answers: is the hash an ancestor of `reviewed-commit` or listed in `konmari.md`; does the follow-up exist on `main`, with its status, `merged:` and `intent.md`. `preconditionInputs` passes the list on. The refusal names each finding and ends with `leftoverWords`. The G4 note is printed in the dry run and the real run.
3. **`review-checks-lib.mjs`** (B3, B4, B7, B8, B10, B11, B12).
   - `passesThatApply(paths, mergesOfMain)` and `doNotApplyLine`. The kit list is B3's; "package, lint and test configuration" is `package.json`, `package-lock.json`, `eslint.config.js`, `vitest.config.ts` and `playwright.config.ts`.
   - `leftovers`: word pairs on removed lines and on no added line, both words over two letters and not on a short stop list. In scripts only quoted text with a space in it counts as removed. Places are lines outside the diff, a pair may span a line break, more than 8 places drops it.
   - `phrasePlaces(corpus, phrase)`: case, Markdown marks and line breaks ignored; places inside the diff are marked as such.
   - `testNames(text)`, `lostNames` (each marked when one side had removed it on purpose), `lostLines` (added by a side since the merge base and absent, whitespace trimmed, lines under 4 characters skipped).
   - `citations`: hashes, `path:line`, "until §N" and "once §N". A bare file name counts when exactly one file has it.
   - The formatter, with `could not check: <why>` for a section that failed.
4. **The command** (B7, B8, B10-B12): `review-checks-io.mjs`, `review-checks.mjs`, the `review:checks` script, a `CLAUDE.md` line, `review-checks.test.mjs`.
   - It reads the committed tip of the branch (default: the current one), so it also runs from the main checkout for a branch that predates it. `--base <ref>` replaces `main`, for the trial on old merges.
   - A merge is one of `main` when its second parent is in the base, or `p2BringsNothing`. Files settled by hand are those that differ between `git merge-tree`'s tree and the merge. Another merge gets one line, `not a merge of main: <hash>`.
   - Hashes and `path:line` are read in `intent.md`, `spec.md`, `plan.md` and `konmari.md`. A hex word that names no commit here is counted, not listed.
5. **The passes** (B1-B6, B8, B9, B17, AC1).
   - Policy: B1's table, then one bullet per live pass, then "2 and 5 are retired" with where their work went. Pass 3 holds the old texts of 3, 5 and the game half of 9 unchanged. Pass 4 gains B5, pass 6 citations, pass 7 B8 and B9 (saying that the command does not check B9), pass 9 is B6, pass 11 is B10. The text above the list becomes: a pass that does not apply has no row; `not run` is for one that applies.
   - Pass 1 takes the ROUTE reason. The comment in `deliver-lib.mjs` names both rows, because old reports keep theirs.
   - `/review` §1 runs `npm run review:checks -- <branch>`, from the main checkout when the branch does not have it. §3 points to the policy, names no count, and asks for the phrases used with `agrees` or `differs`.
   - Both reviewer agents: no "ten"; the game items under "When pass 3 applies"; the command. The lists of B5 and B6 are not copied.
   - `review-passes-docs.test.mjs`.
6. **The report and its closing** (B2, B4, B13-B15, G1-G3).
   - Template: the closing forms in the findings comment, `Do not apply:` above the passes table, the survivor rule in `## Mutants`.
   - `/review` §4 and policy "The report": the closing line, the LOW rule for a round that reworks anyway, repeated findings, numbering *(G1)*, a kept decision *(G2)*. §5: the words for leftovers. The version and the stamp line.
   - Policy "Merging": a fourth precondition. `sdlc.md` 126-130 names it. `intents/README.md:245` adds that the coordinator writes `Closed:` lines.
   - `/auto` step 5: *(G3)* items 3 and 4 read the skill, its stamp and the template in the worktree when the round's passes start, and the brief names that version. Step 8: for `open-findings`, stop as today and report the leftovers with the words. Resume table: a new row for `ship dry-run blocked`: when the cause is gone (for leftovers, the follow-up is on `main`: write the `Closed:` lines in one commit, `§<id>: findings closed`, and push the branch), step 8 again, no new round.
   - `/deliver`: an `open-findings` stop, the same words, the same commit.
   - `templates-docs.test.mjs`: the version pin and the new lines.
7. **The safety scripts** (B16). The 16 names, each with its `scripts/` path in backticks, join the Reviewed row; the Attested row says `scripts/**` not listed below. The search in `review-passes-docs.test.mjs` reads every non-test `scripts/*.mjs` without its comment lines, for the quoted words `push`, `merge`, `rebase`, `update-ref`, `branch` with `-d` or `-D`, `worktree` with `remove`, and `rmSync` with `recursive`. Exceptions are per file and word: `dora-lib.mjs` merge (a value), `inbox-lib.mjs` rebase and push (item kinds), `session-io.mjs` rmSync (its own temp folder).
8. **Trial and close** (AC13). Run the command on this branch, and `-- 6f592749 --base 6f592749^2`, whose first-parent line also holds `cafe1b46`. Put both outputs in `## Progress`; the reviewer repeats them for `review.md`. Then `status: in-review`.

## Tests

| # | Behaviour | Test | Mutation it catches |
| --- | --- | --- | --- |
| T1 | B13 forms (AC8) | `deliver-lib.test.mjs`: each closing form passes; a `Closed:` line that is not the last line of its block, or in another block, does not | search the whole section instead of the block |
| T2 | B13 refusals (AC8) | the same, one case each: no line; hash not in the reviewed code; follow-up missing, done, merged, abandoned, the intent itself, silent, or naming only F21; *(G2)* `decided` on a "Worth a look", or with another letter | drop any one condition |
| T3 | B14 stamp | the same: 0.4.9 no; 0.5.0, 0.5.1, 0.10.0 and 1.0.0 yes; CRLF and a byte-order mark; a stamp on line 2 does not count *(G4)* | `>` for `>=`; compare as text; search the file |
| T4 | B14 open runs | the same: 0.3.0, 0.4.0 and 0.4.1 with an open LOW pass | lower `CLOSINGS_SINCE` |
| T5 | B14 unreadable | the same: `- **LOW F2** …`, loose text before the first finding, two F2, "None" followed by a bullet | skip what does not parse |
| T6 | B13 survivors | the same: a survivor with F<n>, with a reason, with neither, with an F<n> that does not exist; the word only in a code span or in the Mutant column | read the whole row; accept any F<n> |
| T7 | B13, B14 current round | the same: an open finding under `# Round 1 (history)` is ignored | drop the cut |
| T8 | B14 in `deliver` (AC9) | `deliver.test.mjs`, `makeIntent` with a `stamp`: the dry run prints `WOULD STOP preconditions open-findings`, F2 and the words; refs, status and origin are unchanged | leave `open` out of `preconditionInputs` |
| T9 | B14 order | the same: a real run with `--live-checked` stops and writes no `live_checked:` | check only in the second evaluation |
| T10 | B13 follow-up (AC9) | the same: with the intent on `main` naming F2 and the `Closed:` line committed, the dry run says `hold`; G4's note shows for a review with no stamp | read the follow-up from the branch |
| T11 | B3, B4, B12 (AC2) | `review-checks-lib.test.mjs`: the path table, `scripts/unity-x.mjs`, `docs/research/x`, an unknown root file, 11 with and without a merge | default to "kit" for an unknown path |
| T12 | B7, B8, B10, B11 (AC3-AC6) | the same, short texts from the cases: §110 "owner approves" and §126 "main moved" found; a phrase changed everywhere, and one with 9 places, not listed; §109, §112 F10, §123 F2, §124 F1 phrases; wrapped, bold and backticked; `it.each` names, a name `main` removed; citations each way | drop the join over line breaks; `<= 8` to `<= 9`; ignore scripts; drop the merged check |
| T13 | B7, B10, B11 in git (AC5-AC7) | `review-checks.test.mjs`, sandbox: a clean merge; a real conflict settled by dropping one test and one assertion; a merge of another branch; a hash orphaned by a rebase; the first output line; refs, index, status and origin equal before and after; a missing object gives `could not check`; an unknown branch exits 1 | compare with a parent instead of the merge tree; catch an error as an empty list |
| T14 | B1, B3, B5, B6, B9, B17 (AC1) | `review-passes-docs.test.mjs`: the table and bullets agree on numbers and names; every "pass N" in the kit's text is live and beside a word of its subject; no "ten passes"; the old game texts are there word for word; each B5 and B6 item is in the policy and nowhere else; pass 7 names what the command does not check | planted copies: a retired number, a renamed pass, a second list, one game sentence removed |
| T15 | B2 (AC9) | `deliver-lib.test.mjs`: "ROUTE, reason: …" in pass 1's row counts, "ROUTE, reason: none" does not | skip `## Passes` |
| T16 | B15 (AC10) | `review-passes-docs.test.mjs`: `/auto`, `/review` and `/deliver` hold exactly the words `leftoverWords` builds; the new resume row says "no new round"; `/auto` nowhere runs `npm run claim` or `/intent` itself | change the words in one place |
| T17 | G3, versions | the same: `/auto` step 5 reads the skill in the worktree; the version of `/review` is not lower than `CLOSINGS_SINCE` | read `main`'s copy; bump one of the two |
| T18 | B16 (AC11) | the same: the search on the real files; planted scripts with a push, a `branch -d` and a recursive delete; the 16 names in the row | drop a word from the search |
| T19 | B4, B13 (AC12) | `templates-docs.test.mjs`: the two new template lines, the version; `review-layout.test.mjs` unedited | remove a line |

T14 to T19 read the real files with whitespace collapsed. Each is seen to fail on the old text first; quote that in `## Progress`.

## Validation

- `npm run verify` green, lint warnings at or under the cap (AC14)
- `npm run check:intent` without FAIL (AC14)
- `npm run e2e`: not called for, no path under `src/scenes/`, `src/ui/`, `src/main.ts` or `e2e/`
- Live check: owed (rule 3: a real run on this repo's history, and a real `deliver` dry run). Commands only:
  1. `agent` — in the worktree, note `git status --short` and `git for-each-ref`; run `npm run review:checks -- <this branch> --phrase "not run"`. The first line is `Do not apply: 3 (no game path)`, with 11 added if the branch holds no merge of `main`; the phrase section lists places. Status and refs are the same after.
  2. `agent` — `npm run review:checks -- 6f592749 --base 6f592749^2`. It names `scripts/hold.mjs` with its lost `npm run claim` line, and the lost cases of `scripts/main-sync-lib.test.mjs`.
  3. `agent` — in a disposable clone whose push URL is `DISABLED`, with this branch merged into its `main`: make an intent branch whose `review.md` is stamped with the new version and has one LOW "Worth a look". `npm run deliver -- <id> --dry-run` prints `WOULD STOP preconditions open-findings` with F1 and the words. Change the stamp to 0.4.1: `open-findings` is gone.

## Assumptions I made

- **B13's "in the reviewed code" is read as "an ancestor of `reviewed-commit`"**, so a fix that came in with `main` counts.
- **Delivered** means `merged:` is set or `status: done`. A deferred follow-up still counts as open.
- **AC8's cases stay in `deliver-lib.test.mjs`**, as the spec names it, rather than in a test file of the new module.
- **The command always prints every section**; `--phrase` adds one. A run takes a few seconds.
- **`--base` is an addition** to B7's command, needed for AC13: on `main` today those merges are already merged, so the range would be empty.
- **Files the spec lists that need no edit:** `/build-plan`, `/konmari`, both KonMari agents and `docs/architecture.md` cite passes 1, 8 and 10, which keep their numbers. T14 checks them.
- **Quoted history in a document can be listed** by the citation check, as this intent's spec is ("Until §113"). The reviewer answers it in a word.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->

### 2026-12-23: subtasks 0 to 8 (implementer)

**Commits.** `07a6353b` S1, `aed86150` and `0e165961` S2, `8cac5aa3` S3, `8072efa4` S4,
`73edac47` S5 and S7, `a90fd3ca` S6.

**S0.** On the base `dbfd8908`, §127 and §128 are merged; §116, §126, §130 and
§131 are not, and nothing was changed for them. Lines moved, meaning unchanged:
`deliver.mjs` `preconditionInputs` 157 and the dry run 258; `CLAUDE.md` command
line 28; `/auto` resume table 141, step 5 210, step 8 406; `/review` was 0.4.1
and `/auto` 0.4.0 (§128), so `/review` is 0.5.0, `/auto` 0.4.1, `/deliver` 0.1.3.

**What shipped.** S1 `scripts/open-findings-lib.mjs` and the `open` list of
`checkPreconditions`. S2 `scripts/open-findings-io.mjs` and `deliver.mjs`. S3
`scripts/review-checks-lib.mjs`. S4 `review-checks-io.mjs`, `review-checks.mjs`,
`npm run review:checks`, the `CLAUDE.md` line. S5 the policy's passes, the
`deliver-lib.mjs` comment, `/review` §1 and §3, both reviewer agents. S6 the
template, `/review`, `/auto`, `/deliver`, `sdlc.md`, `intents/README.md`, the
policy's "Merging" rule 4 and "The report", a `README.md` section. S7 the 16
names on the Reviewed row and the search. **S7 added no name beyond the 16**:
the search on the real `scripts/` (§127's and §128's included) names nothing else.

**Seen failing first.** T1-T7 on the old `checkPreconditions`: `expected
{ ok: true } to match object { ok: false, failed: 'open-findings' }` and
`expected 'check-intent' to be 'open-findings'` (the reader itself is a new
module). T8-T10 on the old `deliver.mjs`: the dry run printed `ok
preconditions hold (check:intent PASS)` for an open LOW. T14, T16-T19 on the
old texts, 15 failures, among them `table: pass 4 is "undefined", wanted
"Tests prove the rule, and their setup is real"`, `auto: 0 of 0 uses of the
words`, and the template and version pins. T11-T13 test new modules, so they
were checked by mutants instead, and T15 passes on the old reader by design.
Mutants, each restored by copy, each killed: T1 (search the block for
`Closed:` anywhere), T3 (`>` for `>=`), T4 (lower `CLOSINGS_SINCE`), T5, T6
(accept any F<n>), T7, T8 (leave `open` out), T11 (`scripts/unity-*` as kit),
T12 (9 places; no join over lines; scripts ignored), T13 (compare with a
parent; an error as an empty list), T15 (skip `## Passes`), T17, T19.

**Tests run** (single files, `--maxWorkers=2`): the 11 files that exercise this change (the five `deliver*`, both `review-checks*`,
`review-passes-docs`, `templates-docs`, `review-layout`, `mutant-rules-docs`):
320 tests passed.
`tsc --noEmit` and eslint on the changed `.mjs` files are clean;
`check:intent`: PASS. **Not run:** `npm run verify`, the full suite, `npm run
e2e` (not called for), the live check's step 3.

**Divergences and readings.**
- The search's exceptions list `inbox-lib.mjs` for `rebase` only: it holds no
  quoted `push`, and an unused exception would let a later one pass.
- A survivor's `F<n>` or `equivalent — <why>` is read outside its row's first
  cell, where the mutant's own name may look like a finding.
- A `Closed:` line may have backticks and a full stop; two in one block leave
  the finding open. An HTML comment that starts a line is not read.
- A deferred follow-up closes a finding (B13: not delivered, not abandoned).
- `p2BringsNothing` counts a merge as one of `main` only when `--base` is `main`.
- The citation check also lists the shorthand `110/plan.md:221` as a missing
  file, and will list the lines quoted in the trial below.

**Subtask 8, the trial (AC13).** `npm run review:checks` on this branch:

```text
Do not apply: 3 (no game path), 11 (no merge of main).

Pass 3, game paths changed
  none

Pass 6, citations
  commit on neither the branch nor the base: 47b757cb (intents/129-review-passes-fit-kit-work/spec.md)
  commit on neither the branch nor the base: 73e5efb0 (intents/129-review-passes-fit-kit-work/plan.md)
  scripts/autonomy-lib.mjs:148-165 (intents/129-review-passes-fit-kit-work/plan.md:97): no such file
  scripts/deliver-push.mjs:111 (intents/129-review-passes-fit-kit-work/plan.md:98): no such file
  "until §113" (intents/129-review-passes-fit-kit-work/spec.md:83): §113 is merged
  "once §113" (intents/129-review-passes-fit-kit-work/spec.md:83): §113 is merged
  "until §113" (intents/129-review-passes-fit-kit-work/plan.md:215): §113 is merged

Pass 7, leftovers (removed here, still standing elsewhere)
  "reports pass": REVIEW-POLICY.md:255

Pass 9, kit paths changed
  .claude/agents/heraklios-reviewer.md
  .claude/skills/auto/SKILL.md
  .claude/skills/deliver/SKILL.md
  .claude/skills/review/SKILL.md
  .codex/agents/heraklios-reviewer.toml
  scripts/deliver-lib.mjs
  scripts/deliver-lib.test.mjs
  scripts/deliver.mjs
  scripts/deliver.test.mjs
  scripts/main-sync.mjs
  scripts/open-findings-io.mjs
  scripts/open-findings-lib.mjs
  scripts/review-checks-io.mjs
  scripts/review-checks-lib.mjs
  scripts/review-checks-lib.test.mjs
  scripts/review-checks.mjs
  scripts/review-checks.test.mjs
  scripts/review-passes-docs.test.mjs
  scripts/templates-docs.test.mjs
  scripts/update-branch-io.mjs

Pass 11, merges from main
  no merge on the branch
```

`npm run review:checks -- 6f592749 --base 6f592749^2`: it names `scripts/hold.mjs` with its lost
`npm run claim` line (under `cafe1b46`) and the lost cases of
`scripts/main-sync-lib.test.mjs` (under `6f592749`).

```text
Do not apply: 3 (no game path).

Pass 3, game paths changed
  none

Pass 6, citations
  scripts/queue.mjs:78-90 (intents/111-intent-ids-claimed-on-main/spec.md:23): scripts/queue.mjs has 41 lines
  110/plan.md:297-298 (intents/111-intent-ids-claimed-on-main/plan.md:112): no such file
  110/plan.md:221 (intents/111-intent-ids-claimed-on-main/plan.md:192): no such file
  110/plan.md:222 (intents/111-intent-ids-claimed-on-main/plan.md:193): no such file
  110/plan.md:223 (intents/111-intent-ids-claimed-on-main/plan.md:194): no such file
  110/plan.md:224 (intents/111-intent-ids-claimed-on-main/plan.md:195): no such file
  110/plan.md:225 (intents/111-intent-ids-claimed-on-main/plan.md:196): no such file
  110/plan.md:297-298 (intents/111-intent-ids-claimed-on-main/plan.md:197): no such file
  110/plan.md:300 (intents/111-intent-ids-claimed-on-main/plan.md:198): no such file
  110/plan.md:246 (intents/111-intent-ids-claimed-on-main/plan.md:199): no such file
  110/plan.md:328 (intents/111-intent-ids-claimed-on-main/plan.md:200): no such file
  110/plan.md:12-15 (intents/111-intent-ids-claimed-on-main/plan.md:201): no such file
  "until §113" (CLAUDE.md:123): §113 is merged
  "until §112" (intents/111-intent-ids-claimed-on-main/spec.md:149): §112 is merged
  "until §113" (intents/111-intent-ids-claimed-on-main/plan.md:438): §113 is merged
  "once §110" (intents/111-intent-ids-claimed-on-main/plan.md:509): §110 is merged
  "once §112" (intents/111-intent-ids-claimed-on-main/plan.md:601): §112 is merged

Pass 7, leftovers (removed here, still standing elsewhere)
  none

Pass 9, kit paths changed
  .claude/skills/build-plan/SKILL.md
  .claude/skills/intent/SKILL.md
  .claude/skills/spec/SKILL.md
  scripts/claim-docs.test.mjs
  scripts/claim-lib.mjs
  scripts/claim-lib.test.mjs
  scripts/claim.mjs
  scripts/claim.test.mjs
  scripts/hold.mjs
  scripts/holder.test.mjs
  scripts/main-sync.mjs
  scripts/queue-io.mjs
  scripts/queue-lib.mjs
  scripts/queue-lib.test.mjs
  scripts/queue.mjs
  scripts/queue.test.mjs
  scripts/session-io.mjs
  scripts/spawn-intent.mjs

Pass 11, merges from main
  6f592749: settled by hand (git show --remerge-diff 6f592749)
    .claude/skills/intent/SKILL.md
      lost line: cause. **Leave every gate empty.** Set `holder:` to the `whoami` result.
      lost line: version: 0.1.7
      lost line: Stamp: `<!-- generated-by: heraklios/intent@0.1.7 -->` as line 1 of
      lost line: `intent.md`, and `# generated-by: heraklios/intent@0.1.7` as line 1 of
      lost line: restore starts from. **Leave every gate empty.** Set `holder:` to this clone's
    scripts/main-sync-lib.mjs
    scripts/main-sync-lib.test.mjs
      lost test: plans none, push and rebase-then-push
      lost test: lists every refused commit, not only the first
      lost test: are exactly push origin main
      lost test: refuse every force, delete or other ref
      lost test: reads git messages
      lost line: import { PUSH_ARGS, assertSafePush, classifyMain, pushRejection, syncPlan } from './main-sync-lib.mjs';
      lost line: describe('syncPlan', () => {
      lost line: const c = (hash) => ({ hash, parents: ['p'], subject: `s${hash}`, files: [] });
      lost line: const accept = (commit) => (commit.hash === 'x' || commit.hash === 'y' ? `bad ${commit.hash}` : null);
      lost line: it('plans none, push and rebase-then-push', () => {
      lost line: expect(syncPlan('behind', [], accept).action).toBe('none');
      lost line: it('lists every refused commit, not only the first', () => {
      lost line: const plan = syncPlan('ahead', [c('x'), c('a'), c('y')], accept);
      lost line: expect(plan.refused.map((r) => r.hash)).toEqual(['x', 'y']);
      lost line: expect(plan.refused[0].reason).toBe('bad x');
      lost line: describe('push arguments', () => {
      lost line: it('are exactly push origin main', () => {
      lost line: it('refuse every force, delete or other ref', () => {
      lost line: for (const bad of [['push', '--force', 'origin', 'main'], ['push', '--force-with-lease', 'origin', 'main'], ['push', '-f…
      lost line: expect(() => assertSafePush(bad), bad.join(' ')).toThrow();
      lost line: describe('pushRejection', () => {
      lost line: it('reads git messages', () => {
      lost line: expect(pushRejection(' ! [rejected]        main -> main (fetch first)')).toBe('non-fast-forward');
      lost line: expect(pushRejection(' ! [rejected]        main -> main (non-fast-forward)')).toBe('non-fast-forward');
      lost line: expect(pushRejection('Updates were rejected because the remote contains work that you do not have locally.')).toBe('non-…
      lost line: expect(pushRejection("remote: error: cannot lock ref 'refs/heads/main': is at 523d548 but expected 8fd4bfe\n ! [remote r…
      lost line: expect(pushRejection("remote: error: cannot lock ref 'refs/heads/main': Unable to create 'main.lock': File exists")).toB…
      lost line: expect(pushRejection('fatal: Authentication failed for x')).toBe('other');
      lost line: expect(pushRejection('remote: error: protected branch hook declined')).toBe('other');
      lost line: expect(pushRejection('fatal: Could not resolve host: github.com')).toBe('other');
      lost line: expect(pushRejection(' ! [remote rejected] main -> main (pre-receive hook declined)')).toBe('other');
    scripts/main-sync.mjs
      lost line: // on one checkout (`root`). The fetch is branch-copy-io.mjs's `fetchOrigin` (§112). Push never prompts for credentials.
      lost line: import { spawnSync } from 'node:child_process';
      lost line: import { PUSH_ARGS, assertSafePush } from './main-sync-lib.mjs';
      lost line: const r = run(root, ['rebase', 'origin/main']);
  cafe1b46: settled by hand (git show --remerge-diff cafe1b46)
    CLAUDE.md
      lost line: the preconditions in `REVIEW-POLICY.md` → "Merging". One exception, narrow:
    README.md
      lost line: fetches `origin` first (never pruning; `--no-fetch` skips it) and also counts
    intents/README.md
    scripts/claim.mjs
      lost line: import { aheadBehind, fetchOrigin, hasOrigin, pushMain, rebaseOntoOrigin, unpushedCommits } from './main-sync.mjs';
      lost line: if (!fetched.ok) fail(`could not fetch origin (${fetched.reason}).\n${unclaimedText(currentId)}`);
    scripts/hold.mjs
      lost line: console.log(`on main, not pushed: npm run claim -- ${id} pushes it (on your request)`);
    scripts/holder.test.mjs
      lost test: rewrites only the holder line, commits that file alone, and warns it never pushes (one side removed it)
      lost line: expect(r.stdout).toContain('npm run claim -- 60');
    scripts/main-sync-lib.mjs
      lost line: /** Fetch timeout, the same value as §112's CLI fetch cap. */
      lost line: export const FETCH_TIMEOUT_MS = 15000;
    scripts/main-sync.mjs
      lost line: // on one checkout (`root`). Fetch and push never prompt for credentials.
      lost line: import { FETCH_TIMEOUT_MS, PUSH_ARGS, assertSafePush } from './main-sync-lib.mjs';
      lost line: /** `git fetch origin` (no --prune). Returns `{ok:true}` or `{ok:false, reason}`. */
      lost line: export function fetchOrigin(root) {
      lost line: if (!hasOrigin(root)) return { ok: false, reason: 'no origin remote' };
      lost line: const r = run(root, ['fetch', '-q', 'origin'], { timeout: FETCH_TIMEOUT_MS });
      lost line: const reason = r.err.split(/\r?\n/).filter(Boolean).pop() ?? 'fetch failed';
      lost line: return { ok: false, reason };
    scripts/queue-io.mjs
      lost line: import { git, intentDirsAt, nextIdSources, readIntentMetadataFromBranch } from './session-io.mjs';
      lost line: for (const dir of intentDirsAt(root, MAIN)) {
      lost line: import { git } from './session-io.mjs';
      lost line: const dirs = intentDirs(MAIN);
    scripts/queue.mjs
      lost line: // committed yet). §111: `--next-id` first fetches origin (never --prune, never
      lost line: // a push; `--no-fetch` skips it) and also counts origin/main and the remote
      lost line: // intent branches, so two computers do not draft the same id. The warning
      lost line: // goes to stderr, stdout stays one number. The listing never fetches.
      lost line: // The listing shows committed intents only (those on main). The pure half is queue-lib.mjs.
      lost line: import { fetchOrigin } from './main-sync.mjs';
      lost line: const fetched = args.includes('--no-fetch') ? { ok: true } : fetchOrigin(root);
      lost line: if (!fetched.ok) console.error(`not fetched (${fetched.reason}): \u00a7${id} is unclaimed until npm run claim -- ${id} s…
      lost line: // committed yet). The listing shows committed intents only (those on main,
      lost line: // plus those another computer pushed, §112); it fetches origin first (15 s cap, `--no-fetch` skips). The pure half is q…
      lost line: // B7: fetch first (not for --next-id, which is §111's), the failure line to stderr so --json stays JSON
      lost line: if (!args.includes('--next-id')) {
      lost line: if (fetched.line) console.error(fetched.line);
    scripts/queue.test.mjs
      lost test: shows the holder main records, not the one the branch says (one side removed it)
      lost test: counts a remote intent branch, and keeps it after origin deletes it (no --prune)
      lost test: the listing does not fetch (B4)
      lost line: it('counts a remote intent branch, and keeps it after origin deletes it (no --prune)', () => {
      lost line: it('the listing does not fetch (B4)', () => {
      lost line: run();
```
