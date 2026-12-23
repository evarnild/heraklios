<!-- generated-by: heraklios/review@0.3.0 -->
# §124 review — the intent, spec, plan and review templates fit the work as it is done now

verdict: escalate
tier: reviewed
reviewed-commit: 0c51ec9
round: 3
sampled: no
run: auto
live-check: not-needed
diff-read: not-needed

- Both round-2 findings are fixed and nothing the rework broke was found: AC9 reads every template file, `metadata.yml` included, with no false positive today; `/konmari` is 0.1.1 (B22); all four mutants killed. The reviewer's verdict was `escalate`, with one LOW wording note.
- The second reading found two points the maintainer decides (F2 a plan text above the Progress marker, F3 the `konmari.md` record stamp), so this round is `rework` and the run stops at `decision needed`. Round 3 is the auto run's last: the two edits, once decided, are made by hand and re-checked, with no fourth round.
- `sampled: no` (`sample-due auto: nth approved auto change = 52, every 3, sampled: no`).
- **After the stop:** the maintainer took both recommendations ("124 F2 a F3 a"); the coordinator made the two edits by hand at 0c51ec9 (no fourth round), re-ran `verify` and `check:intent`, and a fresh reviewer read the commit: agrees. Verdict now `escalate` at 0c51ec9, nothing to rework; `diff-read: not-needed`.

## The change (round 3, `git diff 095946c..0ad1db6`)
- `scripts/templates-docs.test.mjs:115-116` — AC9 runs `readdirSync(dir)` with no `.md` filter and requires `'metadata.yml'` in its `arrayContaining` list (round-2 F1).
- `.claude/skills/konmari/SKILL.md:6` — `version: 0.1.0` → `0.1.1` (round-2 F2).
- `plan.md:262-271` — a Progress entry; `metadata.yml` `auto_round: 3`; `review.md` round 2.

## Decisions applied after round 3 (0c51ec9)
- F2 a — `plan.md:26` and the `/konmari` Weak point (`:219`) say the append rule is unedited, one §5 sentence (`:84-85`, `review-history.md`, B18) is edited and the skill is 0.1.1; the decision is in the plan's Answers and amendments (`:36`).
- F3 a — the record stamp is `heraklios/konmari@0.1.1` in `.claude/agents/heraklios-konmari.md:55` and `.codex/agents/heraklios-konmari.toml:32`; existing `konmari.md` records keep 0.1.0; no script or test pins a `/konmari` stamp (`scan-lib.mjs:50-58` accepts any version; `deliver-lib.mjs` reads `konmari.md` only for its hashes and `outcome:`).
- **Coordinator, re-run** at 0c51ec9: `npm run verify` exit 0, 152 files, 2359 passed, 2 skipped (2361), lint 17 warnings; `npm run check:intent` PASS, 18 files, 718 lines outside `intents/`.
- A fresh reviewer read `git show 0c51ec9` against F2, F3, B20 and B22: agrees, nothing else changed; notes only (`plan.md:36` cites `:26` alone; F1's Progress wording stands).

## Read before approving
1. `.claude/skills/konmari/SKILL.md:6` with its `:84-85` sentence, and `.claude/agents/heraklios-konmari.md:55` (the record stamp `heraklios/konmari@0.1.0`, unedited). Second reading: agrees on `:84-85` (it matches `deliver-lib.mjs:102,117,158`; B20 holds) and on the bump (B22); objections: the plan above its marker still says `/konmari` is unedited (F2), and the record stamp stays 0.1.0 while the skill is 0.1.1 (F3).
2. `scripts/templates-docs.test.mjs:113-118`, the AC9 loop. Second reading: agrees (all five templates read; a later subdirectory would make `readFileSync` throw, failing loudly).

## Passes
| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | finding (F2) |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | not applicable (kit tooling) |
| 4 | Tests prove the rule | pass (4 of 4 mutants killed) |
| 5 | Boundary and conventions | pass (no `src/` change) |
| 6 | Numbers in prose | finding (F1, no rework) |
| 7 | Documentation | finding (F3) |
| 8 | Guardrails | pass (lint 17 of 17; no new dependency) |
| 9 | Footguns | not applicable |
| 10 | Architecture | pass |

## Type check
```
type-check: PASS (intent 124, feature)
  note:  16 file(s), 714 line(s) changed outside intents/.
```

## Round-2 findings
| Finding | Round 3 |
| --- | --- |
| F1 (AC9 skips `metadata.yml`) | fixed (MB-metadata, AC9md killed) |
| F2 (`/konmari` version) | fixed (0.1.1); the record stamp is F3 |

## Findings
- **MEDIUM F2** `intents/124-templates-fit-the-work/plan.md:26`, `:218` — above the Progress marker the plan says "This plan leaves `.claude/skills/konmari/SKILL.md` unedited" and "`/konmari` is not edited (B15 item 10, B20)"; the branch edits `:84-85` (round-1 F7) and bumps it. The Progress note at `:267` explains it, but the plan's text is the maintainer's. Found by the second reading. Needs decision:
  - a) amend `:26` and `:218`: `/konmari` is edited in one sentence only (§5 `:84-85`, the list of what `deliver` accepts after the KonMari step, names `review-history.md`, B18) and bumped to 0.1.1; its append rule is unchanged (B20).
  - b) keep the plan as written and revert `:84-85` and the bump.
  - Recommend a: it records what was done, and b would leave §5 saying `deliver` accepts less than it does.
- **LOW F3** `.claude/agents/heraklios-konmari.md:55`, `.codex/agents/heraklios-konmari.toml:32` — the record stamp is `heraklios/konmari@0.1.0`, while the skill is now 0.1.1; `intents/README.md:261-262` says to stamp "with the skill's own name and version", and `templates-docs.test.mjs:214-224` pins the same rule for the drafting skills. Old records keep 0.1.0; the scan counts any version (`scan-lib.mjs:58`). Found by the second reading. Needs decision (the agent files are outside the plan's list, and the record stamp may be meant to stay apart from the skill version):
  - a) set both stamps to `heraklios/konmari@0.1.1`.
  - b) keep 0.1.0 and write down that a record stamp follows the agent prompt, not the skill.
  - Recommend a: it follows the README's rule as written, two lines.
- **LOW F1** `plan.md:267` — the Progress note says "no test pins skill versions"; `templates-docs.test.mjs:214-224` pins `spec`, `build-plan`, `review` and checks `intent`'s stamp. Its conclusion still holds (nothing pins `/konmari`). Worth a look; no rework.

## Not checked
- AC10, the maintainer's own reading of a report in the new layout: still owed (rounds 1 and 2).
- Whether a real `/review` run leaves `## KonMari check` out and `/konmari` then appends after the closing comment.
- The orchestrator's `review.md` reads, not run against a new-layout report.
- `plan.md:165` (subtask 5, above the marker) still puts KonMari before Verified; `:35` records that F1 a overrides it.
- e2e: not run, no e2e path changed.

## Live check
- not-needed: no rule-1 path, no `.claude/settings.json` change, nothing in Not checked only a browser shows (rule 3).

## Mutants
| Mutant | Target | Result |
| --- | --- | --- |
| MB-metadata | `_templates/metadata.yml`: append `# Manual browser check: x` | killed by "says "Manual browser check" in no template (AC9)" |
| MB-review | `_templates/review.md`: append `- Manual browser check: x` | killed by the same |
| K1 | `_templates/review.md`: `## KonMari check` before `## Verified myself…` | killed by "has the B15 headings in order…" and "puts the KonMari heading last or nowhere…" |
| AC9md | `templates-docs.test.mjs:115`: `readdirSync(dir).filter((f) => f.endsWith('.md'))` | killed by "says "Manual browser check" in no template (AC9)" |

## Verified myself vs. taken on trust
- **Reviewer:** HEAD 0ad1db6; `npm run verify` exit 0 — 152 files, 2359 passed, 2 skipped, lint 17 (cap 17); `npm run check:intent` PASS, 16 files, 714 lines; `git merge-tree --write-tree main HEAD` exit 0 (`64c5695`, main d609f41); `sdlc:scan --sample-due auto --exclude 124`: sampled: no; a brief re-read of `git diff main...HEAD`: all seven edited skills bumped against main (auto 0.3.1, build-plan 0.3.0, intent 0.1.6, konmari 0.1.1, live-check 0.1.1, review 0.4.0, spec 0.2.0); 4 mutants on the full suite, restored by copy, `git status --short` clean.
- **Coordinator, re-run** `npm run verify`: exit 0, 152 files, 2359 passed, 2 skipped (2361); lint 17 warnings. Matches.
- **Coordinator, re-run** `npm run check:intent`: PASS, 16 files, 714 lines. Matches.
- **Coordinator, re-run** MB-metadata and AC9md on the full suite, restored by copy, `git status --short` clean: both killed by "says "Manual browser check" in no template (AC9)". Matches the reviewer and the implementer.
- **Coordinator** the second reading (a fresh reviewer given the hunks above, the spec and the plan, reading `git show 0ad1db6:`): agrees on hunk 2 and on hunk 1's sentence and bump; objections F2 and F3.
- **Taken on trust:** rounds 1 and 2's checks on the parts this round did not change (the reader comparison across 83 reports; the plan's citations).


## KonMari check
- base 527a649; one tidy-up kept (0825c7c: `routeReasonStated`'s flag `inTypeCheck` → `skipped`, since it skips `## Type check` and `## Earlier rounds`); record 1863c2e, `outcome: kept`.
- **Coordinator, re-run** `npm run verify`: the first run failed only `scripts/deliver.test.mjs` as a whole file ("Hook timed out in 10000ms", 2325 passed, 36 skipped) while §111's and §112's reworks ran mutants on this machine; §124 does not touch that file, and three full-suite mutant runs right after failed only their target tests. Re-run alone: exit 0, 152 files, 2359 passed, 2 skipped (2361); lint 17 warnings (cap 17). Test and warning counts as the review's. The hook timeout is §112 F3's class (fixed on §112's branch).
- **Coordinator, re-run** `npm run check:intent`: PASS, 18 files, 722 lines outside `intents/`.
- **Coordinator, re-run** the killed mutants of the changed file (`scripts/deliver-lib.mjs`), at their moved lines, full suite each, restored by copy, `git status --short` clean: M4 (no `Earlier rounds` skip; killed by `deliver-lib.test.mjs` "ignores a reason under ## Earlier rounds…" and `review-layout.test.mjs` "a reason stated only in an earlier round does not count in either"), M5 (`break` at `## Earlier rounds`; killed by the `deliver-lib.test.mjs` test), M1 (`review-history.md` dropped from `own`; killed by "accepts review-history.md after the review (§124 B18), and no lookalike"). All still killed.
- **Coordinator, re-run** `npm run size:baseline`: unchanged; the tidy-up shrank no budgeted file.
- No e2e: no scene, UI, `main.ts` or e2e path changed.
- A fresh reviewer read only `git diff 527a649..HEAD`: within the reach (lines §124 added), no test touched, no dependency or `eslint-disable`, principles 5-12 respected, behaviour byte-identical apart from the local name; `konmari.md` in the agent's format. One LOW: `konmari.md:8` cites an "architecture principle on names matching their neighbours", which is the KonMari reach rule, not a numbered principle (wording; no effect on `deliver`).

---


# Round 2 (history) — the intent, spec, plan and review templates fit the work as it is done now

verdict: rework
tier: reviewed
reviewed-commit: 095946c
round: 2
sampled: no
run: auto
live-check: not-needed
diff-read: not-needed

- The rework fixes F1 (option a, the maintainer's "124 F1 a"), F2, F4, F5, F6 and F7, and breaks nothing found: every reader of `review.md` gives the same answers on all committed reports (83 on the branch, 82 on main, 0 differences) and on the template with and without F6's blank lines; 13 mutants, 12 killed.
- `rework` on two LOW mechanical findings: F3 is half fixed (the AC9 loop skips `_templates/metadata.yml`), and `/konmari`'s edited `SKILL.md` keeps its version (B22). No decision; the next round is round 3, the last.
- `sampled: no` by rule (verdict `rework`).

## The change (round 2, `git diff fea59b2..095946c`)
- `intents/_templates/review.md` — `## KonMari check` is no longer a heading: a closing comment says it comes last, appended by `/konmari`, never written by `/review` (F1 a, amended B15 item 10); blank lines between the three `**` lines (F6).
- The order now agrees in `.claude/skills/review/SKILL.md` step 4, `REVIEW-POLICY.md` "The report" (`:328-333`) and `scripts/templates-docs.test.mjs` (`REVIEW` without KonMari; `withoutTrailingKonMari` accepts it only last; the skill's headings taken by first mention; a new test that the template has no KonMari heading and that template, skill and policy carry the sentence) (F1).
- `scripts/check-intent.test.mjs` — the `git`/`check` and `sh`/`run` helpers themselves throw `/outside the sandbox/` (F2).
- `scripts/templates-docs.test.mjs` AC9 — loops over the `.md` files of `intents/_templates/`; the tautology is gone (F3, partial).
- Wording: `/review` `:100` "after `## Findings`", `/auto` 5.4's clause order (F4); B4's sentence in `/spec` §3 and the spec and plan templates' Answers comments (F5); `/review` `:87` a double-backtick span (F6); the policy `:368` `(<who>)`, `/review` step 0's stamp line, `/konmari` `:84-85` names `review-history.md` (F7).
- `scripts/review-layout.test.mjs` — the five readers agree with and without the blank lines, on a synthetic report and on the template (F6).
- `spec.md` B15 item 10 and `## Amendments` (f4190ff); `plan.md` Answers and Progress; `metadata.yml` `auto_round: 2`.

## Read before approving
1. `REVIEW-POLICY.md:328-333` and `:368` — the evidence order ends with the KonMari check, appended by `/konmari`, never written by `/review`; B17's history line. Second reading: agrees.
2. `.claude/skills/review/SKILL.md:34`, `:83-87`, `:100` — the stamp line of `review-history.md`; `## KonMari check` after `## Verified myself…`; the double-backtick form; "after `## Findings`". Second reading: agrees.
3. `.claude/skills/auto/SKILL.md:205-208` — the layout first, then "round n moves to `review-history.md` as `/review` step 0 says". Second reading: agrees.
4. `.claude/skills/spec/SKILL.md:49-50`, the Answers comments of `intents/_templates/spec.md` and `intents/_templates/plan.md` — B4's sentence, for Q and G items. Second reading: agrees.
5. `.claude/skills/konmari/SKILL.md:84-85` — `review-history.md` added to what `deliver` accepts after the KonMari step; the §5 append rule unchanged, so B20 holds. Second reading: objection — the edited skill keeps `version: 0.1.0` (B22: "Each edited `SKILL.md` bumps `metadata.version`"), and the plan (`:26`, `:218`) says `/konmari` stays unedited (F2).
6. `intents/_templates/review.md` (whole file) — B15 items 1-10 as amended, B16's table in a comment, B21's size comment. Second reading: agrees; the template, `/review` step 4 and the policy give one and the same order.

## Passes
| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | finding (F2: the plan says `/konmari` unedited) |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | not applicable (kit tooling) |
| 4 | Tests prove the rule | finding (F1) |
| 5 | Boundary and conventions | pass (no `src/` change) |
| 6 | Numbers in prose | pass (Progress counts reproduce: 2359 passed, 2 skipped, 152 files) |
| 7 | Documentation | finding (F2, version stamp) |
| 8 | Guardrails | pass (lint 17 of 17; no new dependency) |
| 9 | Footguns | not applicable |
| 10 | Architecture | pass (no lib change this round) |

## Type check
```
type-check: PASS (intent 124, feature)
  note:  16 file(s), 712 line(s) changed outside intents/.
```

## Round-1 findings
| Finding | Round 2 |
| --- | --- |
| F1 (decided a) | fixed (K1, K2, W1-W5 killed) |
| F2 | fixed (M12, M12sh killed) |
| F3 | half: `metadata.yml` skipped (now F1) |
| F4, F5, F6 | fixed |
| F7 | fixed; the `/konmari` edit owes its version bump (now F2) |

## Findings
- **LOW F1** `scripts/templates-docs.test.mjs:115` — round 1's F3 asked to "loop over every file in `intents/_templates/` (as `gate-forms-docs.test.mjs:15` does)"; the loop filters `.endsWith('.md')`, leaving out `_templates/metadata.yml`, so a planted `# Manual browser check: x` there survives (MB-metadata). Needs rework: drop the `.md` filter (or use `/./` as `gate-forms-docs` does) and add `'metadata.yml'` to the `arrayContaining` list. Must kill MB-metadata.
- **LOW F2** `.claude/skills/konmari/SKILL.md:6` — the file is edited (F7, `:84-85`) but keeps `version: 0.1.0`, against B22 ("Each edited `SKILL.md` bumps `metadata.version`"); the plan (`:26`, `:218`) still says `/konmari` is unedited. Found by the second reading. Needs rework: bump it to 0.1.1 (and its stamps, if the skill has any), and add a `## Progress` note that §5 `:84-85` was edited for B18 at review F7's request, against plan `:26`/`:218`. Keeping the edit is right: reverting it would leave §5 saying `deliver` accepts less than it does.

## Not checked
- AC10, the maintainer's own reading of a report in the new layout: still owed. The round-1 reading stands, now with F6's blank lines keeping the three opening lines apart when rendered.
- Whether a real `/review` run leaves `## KonMari check` out and `/konmari` then appends after the closing comment: only the template and the docs are tested.
- The orchestrator's `review.md` reads (`tools/orchestrator/actions.mjs:89`, `state.mjs:59`), unchanged, not run against a new-layout report.
- `plan.md:165` (subtask 5, above Progress) still lists `## KonMari check` before `## Verified myself`; `plan.md:35` records that F1 a overrides it (stale wording above the marker, the maintainer's to amend).
- e2e: not run, no e2e path changed.

## Live check
- not-needed: no rule-1 path, no `.claude/settings.json` change, nothing in Not checked only a browser shows (rule 3).

## Mutants
| Mutant | Target | Result |
| --- | --- | --- |
| MB-metadata | `_templates/metadata.yml`: append `# Manual browser check: x` | **survived** (F1) |
| M12 | `check-intent.test.mjs:40`: `cwd: inSandbox(repo)` → `cwd: repo` | killed by "the git and check helpers themselves refuse a cwd outside the sandbox (F2)" |
| M12sh | `check-intent.test.mjs:246`: `cwd: inSandbox(r, box)` → `cwd: r` | killed by "the sh and run helpers themselves refuse a cwd outside the sandbox (F2)" |
| K1 | `_templates/review.md`: `## KonMari check` before `## Verified myself` | killed by "has the B15 headings in order…" and "puts the KonMari heading last or nowhere…" |
| MB-review | `_templates/review.md`: append `- Manual browser check: x` | killed by "says "Manual browser check" in no template (AC9)" |
| K2 | `_templates/review.md`: an empty `## KonMari check` appended last | killed by "has the B15 headings in order…" and "puts the KonMari heading last or nowhere…" |
| W1 | `templates-docs.test.mjs:138`: `withoutTrailingKonMari` → identity | killed by both B15 tests |
| W2 | `:138`: strip KonMari anywhere | killed by "puts the KonMari heading last or nowhere…" |
| W3 | `:146`: no first-mention dedupe | killed by "has the B15 headings in order…" |
| W4 | `:146`: last-mention pick | killed by the same |
| W5 | `:138`: `hs.at(-1)` → `hs.at(0)` | killed by both B15 tests |
| T1 | `_templates/review.md`: `## Passes` and `## Type check` swapped | killed by "has the B15 headings in order…" |
| S1 | `review/SKILL.md:82-83`: the same swap in step 4 | killed by the same |

## Verified myself vs. taken on trust
- **Reviewer:** HEAD 095946c; `npm run verify` exit 0 — 152 files, 2359 passed, 2 skipped, lint 17 (cap 17); `npm run check:intent` PASS, 16 files, 712 lines; `git merge-tree --write-tree main HEAD` exit 0 (`97bca2c`); round 1's comparison script re-run: 83 reports on the branch and 82 on main, 0 differences, 7 route-true; `cmp124t.mjs`: identical reader output on the template with and without the blank lines, under main's and the branch's code; 13 mutants on the full suite, restored by copy, `git status --short` clean.
- **Coordinator, re-run** `npm run verify`: exit 0, 152 files, 2359 passed, 2 skipped (2361); lint 17 warnings. Matches.
- **Coordinator, re-run** `npm run check:intent`: `type-check: PASS (intent 124, feature)`, 16 files, 712 lines. Matches.
- **Coordinator, re-run** MB-metadata, M12, M12sh on the full suite, restored by copy, `git status --short` clean: MB-metadata survives (2359 passed); M12 and M12sh killed by the two F2 tests named above. Matches the reviewer and the implementer.
- **Coordinator** the second reading (a fresh reviewer given the hunks above, the spec and the plan, reading `git show 095946c:`): agrees on hunks 1-4 and 6 and on the single heading order; objection on hunk 5 (F2).
- **Taken on trust:** the plan's citations outside this round's diff (spot-checked in round 1); that `review.md` has no consumer outside `scripts/` and `tools/orchestrator/` (round 1's grep).

---


# Round 1 (history) — the intent, spec, plan and review templates fit the work as it is done now

verdict: rework
tier: reviewed
reviewed-commit: fea59b2
round: 1
sampled: no
run: auto
live-check: not-needed
diff-read: not-needed

- The branch does what the spec asks: every reader of `review.md` gives byte-identical answers on all 82 committed reports under main's code and the branch's; `sdlc:scan`'s review lines and `npm run inbox` are unchanged; the agreement test fails on a planted mismatch; 19 mutants, 18 killed, 1 survived.
- `rework` because of one decision (F1, the place of `## KonMari check`) and four small mechanical fixes (F2-F4, F7). The run stops for F1.
- `sampled: no` by rule (verdict `rework`).

## The change
- `scripts/deliver-lib.mjs` — `commitAccepted` accepts a post-review commit touching the intent's own `review-history.md` (B18); `routeReasonStated` skips `## Earlier rounds` as it skips `## Type check` (B19); the refusal names `review-history.md`.
- `scripts/check-intent.mjs:179-181` — branch mode also fails while `review-history.md` is uncommitted (B18).
- `scripts/inbox-lib.mjs` — `answerWords` takes the stop and names where it is answered: spec questions → `spec.md` → Decisions; plan found the spec incomplete → `plan.md` → Decisions; plan exists unapproved → "approve plan.md (`plan_approved`) or say redraft" (G1 b); else `review.md` → Findings (B23).
- `scripts/check-intent.test.mjs` — a sandbox guard (`inside`/`inSandbox`) on both sandboxes' helpers, a guard test, and an untracked `review-history.md` case (AC6). `deliver-lib.test.mjs`, `inbox-lib.test.mjs` — AC6-AC8 with lookalikes.
- New `scripts/templates-docs.test.mjs` (template↔skill heading agreement for the four pairs, order, header keys, verdict table, policy pointer, stamps: AC1, AC2, AC4, AC9, B25) and `scripts/review-layout.test.mjs` (old and new layouts read alike; every committed report parses: AC3, AC5).
- `intents/_templates/{spec,plan,intent}.md` — `## Decisions` first in spec and plan, the keep-one blocks, bounded Verified with subtask 0, the `Live check:` line, the intent prompts (B1-B13). New `intents/_templates/review.md` (B14-B16, B21).
- `REVIEW-POLICY.md` — the fenced example replaced by a pointer to the template; the Earlier-rounds rule rewritten to B17; rule 1 lists `review-history.md` (B14, B17, B18).
- Skills: `/spec` 0.2.0, `/build-plan` 0.3.0, `/intent` 0.1.6, `/review` 0.4.0, `/auto` 0.3.1, `/live-check` 0.1.1 (B22). `intents/README.md` layout and "Drafting an artefact" lines.

## Read before approving
1. `REVIEW-POLICY.md:232`, rule 1 — adds `review-history.md` to the files allowed after the reviewed commit, matching `commitAccepted` (`deliver-lib.mjs:115-120`; M1-M3 killed). B18. Second reading: agrees.
2. `REVIEW-POLICY.md:323-372`, "The report" and Earlier rounds — one copy of the layout, in `intents/_templates/review.md`; round n moves to `review-history.md`, stamped, newest first, under `# Round <n> (history)`; old reports migrated only when a new round is written (B14, B17, B24). Second reading: agrees; nit, `:365`'s example line lacks B17's `(<who>)` (F7).
3. `.claude/skills/review/SKILL.md:27-36`, step 0 — writes `review.md` and `review-history.md`, with the migration sentence. Second reading: agrees; worth a look, it does not say `review-history.md` carries the skill's stamp as its first line (F7).
4. `.claude/skills/review/SKILL.md:76-100`, step 4's order and forms — B15's order; the finding and `Needs decision:` forms. Second reading: agrees, but `:100` "`## The change` (every report, after the header)" is stale (F4).
5. `.claude/skills/auto/SKILL.md:204-206` (5.4), `:272-273` (re-check), `:355-359` (9.3) — the template layout, the previous round read from `review-history.md` or an old `# Round`, the file named per stop. Second reading: agrees; 5.4's sentence reads oddly (F4).
6. `.claude/skills/live-check/SKILL.md:30`, §0 — `review-history.md` added to the allowed later files (B18; the spec's "§1" is the slip). Second reading: agrees.
7. `.claude/skills/spec/SKILL.md` §3 and `.claude/skills/build-plan/SKILL.md` §3 — each writes its round as Q or G items in `## Decisions`, marks the dependent lines, decides no design point (B1, B2, B22). Second reading: agrees for `/build-plan`; objection for `/spec`: B4's "A non-recommended answer edits its *(Q<n>)* lines before the gate is recorded" is written nowhere (F5).
8. `intents/_templates/review.md:94-98` against `.claude/skills/konmari/SKILL.md:74-77` (unchanged) — Second reading: objection, the same as F1: the template places `## KonMari check` before `## Verified myself`, where `/konmari`'s "append" never lands.

## Passes
| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | finding (F1: B15 item 10 against B20) |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | not applicable (kit tooling) |
| 4 | Tests prove the rule | findings (F2, F3) |
| 5 | Boundary and conventions | pass (no `src/` change) |
| 6 | Numbers in prose | pass |
| 7 | Documentation | findings (F4, F5, F7) |
| 8 | Guardrails | pass (lint 17 of 17; no new dependency) |
| 9 | Footguns | not applicable |
| 10 | Architecture | pass (rule logic in the pure `*-lib.mjs` files) |

## Type check
```
type-check: PASS (intent 124, feature)
  note:  15 file(s), 643 line(s) changed outside intents/.
```

## Findings
- **MEDIUM F1** `intents/_templates/review.md:94-98`, `.claude/skills/review/SKILL.md:84`, `REVIEW-POLICY.md:333`, `scripts/templates-docs.test.mjs:132` — the template and `/review` put `## KonMari check` before `## Verified myself vs. taken on trust`, but `/konmari` §5 (unchanged, B20) appends to the end of `review.md`. Real reports will not match the template, and a `/review` copying the template's headings can write an empty `## KonMari check` that `/konmari` then duplicates. The spec contradicts itself (B15 item 10 against "appended by `/konmari`, unchanged"). Found by the reviewer and, independently, by the second reading. Needs decision:
  - a) move `## KonMari check` last, after `## Verified myself…`, in the template (a comment only, no empty heading), `/review` step 4, the policy's "The report" and the test's `REVIEW` list; `/review` never writes that heading. Amends spec B15 item 10's order.
  - b) keep the order and have `/konmari` §5 insert its section before `## Verified myself…`. Edits `/konmari`, which B20 keeps unchanged.
  - Recommend a: no reader parses either heading, B20 stays true, and appending stays the simplest rule for a section another agent adds.
- **LOW F2** `scripts/check-intent.test.mjs:40-41` — M12 survives: taking `inSandbox` out of the `git` helper leaves the suite green; the guard test only calls `inSandbox` directly. Needs rework: assert that the helper itself refuses (set `repo = process.cwd()`, expect `git('status')` to throw `/outside the sandbox/`, restore in `finally`); the same for `sh` in the budget describe. The rework must kill M12.
- **LOW F3** `scripts/templates-docs.test.mjs:113-116` — AC9's "no template contains 'Manual browser check'" loops over intent, spec and plan only, and `:115` is a tautology. Needs rework: loop over every file in `intents/_templates/` (as `gate-forms-docs.test.mjs:15` does) and delete `:115`.
- **LOW F4** `.claude/skills/review/SKILL.md:100` says `## The change` comes "after the header"; in B15's order it follows `## Findings`. `.claude/skills/auto/SKILL.md:205-206` leaves "including `## Type check` …" attached to `review-history.md`. Needs rework: "after `## Findings`"; move 5.4's `review-history.md` clause after the `## Verified myself` mention.
- **LOW F5** `.claude/skills/spec/SKILL.md` §3 and the Answers comments of `intents/_templates/spec.md:38-45` and `intents/_templates/plan.md` — B4's "A non-recommended answer edits its *(Q<n>)* lines before the gate is recorded" is written nowhere (`git grep` finds it nowhere). Found by the second reading. Needs rework: add the sentence to `/spec` §3 and both templates' Answers comments (for the plan, *(G<n>)* lines).
- **LOW F6** `intents/_templates/review.md:6-8` — the three `**`-led lines have no blank line between them, so rendered Markdown joins them into one paragraph; blank lines are harmless to `parseReviewHeader`. And `.claude/skills/review/SKILL.md:87` puts a backslash-escaped backtick inside a code span, which Markdown does not honour. Worth a look.
- **LOW F7** small wording from the second reading: `REVIEW-POLICY.md:365`'s example line ends without B17's `(<who>)`; `/review` step 0 does not say `review-history.md` starts with the skill's stamp (B17: "stamped by `/review`"); `.claude/skills/konmari/SKILL.md:82-85` lists what the ship accepts after the reviewed commit without `review-history.md` (the policy `:232` and `deliver-lib.mjs:158` include it). Needs rework: the three edits (the `/konmari` one is a list sentence, not its append rule, so B20 holds).

## Not checked
- AC10 in part: no spec `## Decisions` was drafted from §123's questions. The reviewer's reading of the layout: §122's report would read better (the next step and the `sampled: yes` consequence move into the three opening lines); §110's round 9 gains most (rounds 1-8, 1486 lines, become eight `- r<n>: …` lines). F6's rendering would undo part of that in a Markdown viewer. The owner's own reading is still owed.
- No `needs-answer` inbox item exists today: B23's words are proven by `inbox-lib.test.mjs` and M6-M10 only.
- The orchestrator's `review.md` reads (`tools/orchestrator/actions.mjs:89`, `state.mjs:59`), unchanged code, not run against a new-layout report.
- `heraklios-live-checker.md` and `heraklios-reviewer.md:154` do not name `review-history.md` (out of scope; a plan weak point).
- `/konmari`, `/drain` and the drafting skills followed by a real agent: AC1 checks heading names only.
- e2e: not run, no e2e path changed.

## Live check
- not-needed: no rule-1 path and no `.claude/settings.json` change; nothing in Not checked is browser-runtime-only (rule 3). AC10 is a reading at review.

## Mutants
| Mutant | Target | Result |
| --- | --- | --- |
| M12 | `check-intent.test.mjs:40`: `cwd: inSandbox(repo)` → `cwd: repo` | **survived** (F2) |
| M1 | `deliver-lib.mjs:117`: drop `review-history.md` from `own` | killed, `deliver-lib.test.mjs` "accepts review-history.md after the review (§124 B18), and no lookalike" |
| M2 | `deliver-lib.mjs:121`: accept any `*/review-history.md` | killed, same test |
| M3 | `deliver-lib.mjs:121`: `review-history.mdX` accepted | killed, same test |
| M4 | `deliver-lib.mjs:71`: no `Earlier rounds` skip | killed, "ignores a reason under ## Earlier rounds…" and `review-layout.test.mjs` |
| M5 | `deliver-lib.mjs:71`: `break` at `## Earlier rounds` | killed, "…but not one under ## Findings after it" |
| M6-M8 | `inbox-lib.mjs:30-32`: each stop branch dropped | killed, "names the file to answer in by stop (§124 B23)" |
| M9 | `inbox-lib.mjs:33`: the old default words | killed |
| M10 | `inbox-lib.mjs:97`: `answerWords` without the stop | killed |
| M11 | `check-intent.test.mjs:34`: `inside` always true | killed, "the guard refuses a cwd outside the sandbox…" |
| M13 | `check-intent.mjs:179`: drop `review-history.md` | killed, "fails the branch-mode check while review-history.md is untracked…" |
| M14 | `_templates/spec.md`: a planted `## Extra` | killed, `templates-docs.test.mjs` "has the B6 headings in order…" |
| M15 | `spec/SKILL.md:68`: un-backtick `## Out of scope` | killed, same test |
| M16 | `templates-docs.test.mjs:42`: `onlySkill: []` | killed, "report a planted mismatch on either side" |
| M17 | `_templates/review.md:94`: rename `## KonMari check` | killed, "has the B15 headings in order…" |
| M18 | `_templates/review.md:8`: `**You.**` → `You:` | killed, "has exactly the nine header keys… (AC2)" |
| M19 | `templates-docs.test.mjs:22`: no comment skip | killed, "skip fences and comments…" |

## Verified myself vs. taken on trust
- **Reviewer:** HEAD fea59b2 on `feat/124-templates-fit-the-work`; `npm run verify` exit 0 — 152 files, 2354 passed, 2 skipped, lint 17 (cap 17); `npm run check:intent` PASS, 15 files, 643 lines; `git merge-tree --write-tree main HEAD` exit 0 (tree 53d5e43; main's 3 newer commits are §125 records); a scratch script ran main's and the branch's `parseReviewHeader`, `parseReviewFields`, `liveCheckResult`, `routeReasonStated` and `reviewPageLink` on all 82 committed reports: 0 differences; `sdlc:scan` and `npm run inbox` compared across code and trees: review lines and inbox identical; 19 mutants on the full suite, restored by copy, `git status --short` clean.
- **Coordinator, re-run** `npm run verify`: exit 0, 152 files, 2354 passed, 2 skipped (2356); lint 17 warnings. Matches.
- **Coordinator, re-run** `npm run check:intent`: `type-check: PASS (intent 124, feature)`, 15 files, 643 lines. Matches.
- **Coordinator, re-run** M12 on the full suite (the first of the two `cwd: inSandbox(repo)` sites), restored by copy, `git status --short` clean: survives, 2354 passed. Matches.
- **Coordinator** the second reading (a fresh reviewer given the hunks above, the spec and the plan, reading `git show fea59b2:`): agrees on hunks 1-6, objects on `/spec` §3 (F5) and the KonMari placement (F1), with the F7 notes.
- **Taken on trust:** the plan's Verified citations (spot-checked through the diff); §111's and §123's rebase overlaps as the plan describes; that no other consumer of `review.md` exists outside `scripts/` and `tools/orchestrator/` (a grep).
