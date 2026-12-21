<!-- generated-by: heraklios/review@0.3.0 -->
# §124 review — the intent, spec, plan and review templates fit the work as it is done now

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
