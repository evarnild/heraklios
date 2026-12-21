<!-- generated-by: heraklios/build-plan@0.2.0 -->
# §124 plan — The intent, spec, plan and review templates fit the work as it is done now

Intent: [intent.md](intent.md) · Spec: [spec.md](spec.md) (feature only)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through. Written in the shape
this intent sets (B1, B9, B10, B12): `## Decisions` first, Verified bounded,
aim for 350 lines.

## Decisions

What you decide: answer G1 (or say all recommended), then `plan_approved`.

### Gaps

**G1. Which words does the inbox give a `plan exists unapproved` stop?** (B23, AC8, S1)
a) as B23 is written: "answer in review.md → Findings, then `/drain`" · b) "approve plan.md (`plan_approved`) or say redraft, then `/drain`" · c) "answer in plan.md → Decisions, then `/drain`"
Recommend b: that stop comes at `/auto` step 3.0, before any review exists, and is answered by approving or redrafting the plan, so a) points to a file with no finding and c) to a block with no question.

Lines that depend on G1 are marked *(G1)* and written as if b is taken.

### Weak points

- AC1's test checks that heading names agree, not that a skill writes good content under them (spec, Weak points).
- The spec's Sources row says `/konmari` §5 is touched, but B15 item 10 and B20 say its append is unchanged. This plan leaves `/konmari`'s append rule unedited (S0 confirms the append still lands at the file's end, in the evidence part); one sentence of §5 is edited and the skill bumped (*amended, review round 3 F2 a*).
- The B18 and B22 doc lines are checked by phrase (`templates-docs.test.mjs`), not by an agent following them.
- `.claude/agents/heraklios-reviewer.md:154` tells a second reading not to read `review.md`. It does not name `review-history.md`. Agents are out of scope, and the coordinator's brief already restricts the second reading to the hunks, the spec and the plan.
- Three likely rebases, settled by whichever merges second. §111 also bumps the intent skill and rewrites its step 4. §123 edits `commitAccepted:111`, next to this plan's `:112`. §116 adds cases to the same `answerWords` switch.
- The temp-dir guard (S1) compares real paths. On Windows `os.tmpdir()` can be a short 8.3 name, so it uses `realpathSync.native` on both sides.

### Answers and amendments

- G1 → taken: b (eric@new-lenovo, 2026-12-21: "124 G1 b"); now in `spec.md` B23. The *(G1)* lines stand as written.
- Review round 1, F1 → taken: a (eric@new-lenovo, 2026-12-21: "124 F1 a"); now in `spec.md` B15 item 10: `## KonMari check` last, after `## Verified myself…`; the template keeps only a comment for it.
- Review round 3, F2 → taken: a, F3 → taken: a (eric@new-lenovo, 2026-12-21: "124 F2 a F3 a"): the `/konmari` sentence and bump stay and the plan says so (`:26`, the Weak point on `/konmari`); the record stamp follows the skill, `heraklios/konmari@0.1.1`.

## Goal

Give the four artefacts one fixed layout that fits kit tooling as well as game rules, and make the skills write it:
- `## Decisions` first in spec and plan;
- a tooling form of Sources and Non-functional;
- a bounded Verified with a standard subtask 0, and a `Live check:` line in Validation;
- a `review.md` that opens in plain words, findings first, evidence last, with earlier rounds in `review-history.md`.

Every reader of `review.md` keeps giving the same answers on old and new reports, and a test fails when a template and its skill disagree.

## Risks

- **Tests that pass whatever the code does.** Every new assertion gets a planted counter-case: a planted heading mismatch, a lookalike path, a ROUTE reason in the wrong section.
- **Reader breakage.** `parseReviewHeader` reads every `key: value` line before the first `## `. A wrapped plain line whose continuation starts with `word:` would become a field. So the plain lines are one line each and start with `**`, and AC2's test checks every line before the first `##`.
- **Setext heading.** A `---` straight after a text line turns that line into an H2. The template puts a blank line before `---`, and a test checks it.
- **The template folder now holds a `review.md`.** AC5's walk must skip `intents/_templates/` (`sdlc-scan.mjs:49` already skips `_`-dirs). Otherwise the template's `verdict: attest | escalate | rework` fails it.
- **Stale line citations.** Subtask 0 re-reads every entry below on the branch base.
- **The lint cap (17).** Never raised. New tests add no warnings.
- **Drift-machine fall-through.** Not involved: there is no `src/` change.
- **Git in tests.** Only `check-intent.test.mjs` runs git, in its `mkdtemp` sandbox, and S1 adds a guard that refuses any cwd outside it.

## Verified against the codebase

Re-read on `main` at `cd686da`.

- `scripts/deliver-lib.mjs:64-74` — `routeReasonStated`, breaking at `^# Round\b` (:68), `inTypeCheck` (:69) (S1)
- `scripts/deliver-lib.mjs:110-117` — `commitAccepted`, with `:112` `const own = new Set([review.md, metadata.yml, konmari.md])` and `:113` the `live-check/` prefix. Also `:150`, the "besides review.md, metadata.yml, konmari.md" message (S1)
- `scripts/check-intent.mjs:179-182` — `git status --porcelain -- review.md metadata.yml` and the "changes not committed to" error (S1)
- `scripts/check-intent.test.mjs:29-31` — the `git`/`check`/`write` helpers. `:46` — `mkdtempSync(join(tmpdir(), 'h28-check-'))`. `:93-107` — the uncommitted-`review.md` test. `:117-128` — a test on `main` that needs the repo clean (S1)
- `scripts/deliver-lib.test.mjs:62-68` — the live-check folder test with its lookalikes. `:148-162` — `routeReasonStated` cases (S1)
- `scripts/inbox-lib.mjs:25-30` — `answerWords(kind, id, entry)` with `needs-answer` → "answer in review.md, then `/drain`". `:85` — `makeItem` calls `answerWords(kind, id, e)` (S1)
- `scripts/inbox-lib.test.mjs:22` — the `decision needed` answer expectation (S1)
- `scripts/stops-lib.mjs:11-18` — `NEEDS_ANSWER`, the six stops (S1)
- `scripts/intent-check-lib.mjs:346-354` — `parseReviewHeader` (`^([a-z][\w-]*):`, stops at `^## |^# Round\b`). `:362-373` — `liveCheckResult` (S1 test)
- `scripts/scan-lib.mjs:160-177` — `parseReviewFields`, `verdict`/`tier`/`round`/`sampled` by `^<key>:` anywhere (S1 test)
- `scripts/inbox-io.mjs:25-29` — `reviewPageLink`, the last URL in the first `## Live check` (S1 test)
- `scripts/sdlc-scan.mjs:49` — skips `_`-dirs and dirs without `metadata.yml` (S1 test)
- `intents/_templates/spec.md:8-15` — the rulebook Sources table. `:32-37` — the four game Non-functional bullets (S2)
- `.claude/skills/spec/SKILL.md:6,17` — version and stamp 0.1.0. `:39-43` — §3 Questions. `:45-57` — §4 lists the sections without headings (S2)
- `intents/README.md:250-252` — "Drafting an artefact" item 2, the batched round (S2)
- `intents/_templates/plan.md:18-21` — Verified. `:42-46` — Validation, ending "Manual browser check" (:46). `:52-56` — the Progress marker (S3)
- `.claude/skills/build-plan/SKILL.md:6,18` — 0.2.0. `:36-40` — §3 "Report it and stop". `:42-61` — §4 (S3)
- `intents/_templates/intent.md:17-21` — the Constraints prompt. `:34-38` — the Feature block (S4)
- `.claude/skills/intent/SKILL.md:6,19-21` — 0.1.5 (§111's branch: 0.1.6). `:67-68` — step 4 item 2 (S4)
- `REVIEW-POLICY.md:232-233` — rule 1's file list. `:323-380` — "The report" and its fenced example. `:406-412` — the round rule (`# Round N (history)`) (S5)
- `.claude/skills/review/SKILL.md:6,18` — 0.3.0. `:26-32` — "The only file you write is `review.md`", history below `# Round N`. `:72` — "Exactly the format in `REVIEW-POLICY.md`". `:144` — "Write nothing but `review.md`" (S5)
- `.claude/skills/auto/SKILL.md:6` — 0.3.0. `:200-206` — 5.4 "the format of `REVIEW-POLICY.md` → 'The report'". `:269-271` — the re-check reads "the previous round's findings". `:352-353` — 9.3, the stop report (S5)
- `.claude/skills/live-check/SKILL.md:6` — 0.1.0. `:28-31` — §0's allowed later files (the spec's "§1" is this §0) (S5)
- `.claude/skills/konmari/SKILL.md:74-80` — §5 "Append (never rewrite)" (S0, no edit)
- `intents/README.md:23` — the `review.md` layout line. `:227` — "`/review` writes `review.md` and nothing else here" (S5)
- `scripts/gate-forms-docs.test.mjs:15` — scans every file in `intents/_templates/` (S5)

## Where this goes

- **Modules touched:**
  - `scripts/deliver-lib.mjs` (279 lines, +3), `scripts/check-intent.mjs` (186, +1), `scripts/inbox-lib.mjs` (153, +8);
  - `intents/_templates/{intent,spec,plan}.md`;
  - `REVIEW-POLICY.md`, `intents/README.md`;
  - the `/intent`, `/spec`, `/build-plan`, `/review`, `/auto` and `/live-check` skills;
  - `scripts/{deliver-lib,check-intent,inbox-lib}.test.mjs`.
- **New modules:**
  - `intents/_templates/review.md` — the review report's layout, the one copy (B14);
  - `scripts/templates-docs.test.mjs` — fails when a template and its skill, the policy or the readers disagree (AC1, AC2, AC4, AC9);
  - `scripts/review-layout.test.mjs` — proves the readers give the same answers on both layouts and on every committed report (AC3, AC5).
- **Why there:** kit tooling, layer 4 of `docs/architecture.md`. The rule changes stay in the pure `*-lib.mjs` files that already own them (principle 15). The format moves next to the other templates, where one test reads all four. No file comes near 500 lines.
- **Budget lines:** none.

## Subtasks

0. **Re-read.** On the branch's base, re-read every Verified entry. Note a moved line in `## Progress`; a changed meaning stops (`spec or plan amendment needed`). Also:
   - Confirm `/konmari` §5's append lands at the end of a new-layout report.
   - Outside the repo, save `npm run sdlc:scan`'s `review §` lines and `npm run inbox`'s output, for S6.
   - Set the intent skill's version to main's + 1 (0.1.6, or 0.1.7 if §111 merged).
1. **Readers (B18, B19, B20, B23; AC3, AC5-AC8).**
   - `deliver-lib.mjs:112`: add `${intentDir}/review-history.md` to `own`. Update its comment (:99-103) and the `:150` message.
   - `routeReasonStated:69`: skip `^## (?:Type check|Earlier rounds)\b`, and say so in its comment.
   - `check-intent.mjs:179-181`: add `review-history.md` to the status paths and the message.
   - `inbox-lib.mjs`: `answerWords(kind, id, entry, stop = '')`. For `needs-answer` it picks the place by stop:
     - `spec questions` → "answer in spec.md → Decisions, then `/drain`";
     - `plan found the spec incomplete` → "answer in plan.md → Decisions, then `/drain`";
     - `plan exists unapproved` → "approve plan.md (`plan_approved`) or say redraft, then `/drain`" *(G1)*;
     - otherwise "answer in review.md → Findings, then `/drain`".

     `makeItem` (:85) passes `stop`.
   - `check-intent.test.mjs`: a guard on the helpers. `inSandbox(p)` throws unless `realpathSync.native(p)` is inside `realpathSync.native(sandbox)`, and `beforeAll` asserts the sandbox is inside `realpathSync.native(tmpdir())`.
   - Add the tests in the Tests table and create `review-layout.test.mjs`.
2. **Spec template and `/spec` (B1-B8, B22).**
   - `_templates/spec.md`, after the title:
     - `<!-- Aim for 250 lines or fewer. -->`, then the "Written against `main` at `<hash>`" and links preamble;
     - `## Decisions` with the "What you decide" line (both B3 forms), `### Open questions` (one item in B2 form), `### Weak points`, and `### Answers and amendments` (the B4 answer bullet, the B5 `A<n>` bullet, the `→ taken:` and *(A<n>)* marks, "None" when empty);
     - then the B6 headings in order. Sources and Non-functional each carry `<!-- Keep one: game rule | kit tooling -->`: the game blocks are today's, the tooling blocks are B7's (Non-functional: **Git safety**, **Records others read**, **Size and lint**, **Same words in several files**, **Skill versions**).
   - `/spec`:
     - stamp and version 0.2.0;
     - §2 adds the tooling sources (policy sections, scripts and their readers);
     - §3 writes the round into `## Decisions` in B2 form, and answers as B4;
     - §4 names every heading backticked, in order, and the keep-one choice;
     - §5 checks that Decisions comes first and every question has options and a Recommend line.
   - `intents/README.md` "Drafting an artefact" item 2 gains one sentence: a spec or plan writes its round, weak points, answers and amendments in `## Decisions`, its first heading, in the template's form.
   - Create `templates-docs.test.mjs` with its helpers, the planted case and the spec checks.
3. **Plan template and `/build-plan` (B9-B12, B22).**
   - `_templates/plan.md`:
     - `## Decisions` (as S2, with `### Gaps` items `G<n>`), Goal, Risks;
     - Verified in the B10 form: "Re-read on `main` at `<hash>`", `path:line — what is there (S<n>)`, untagged entries dropped;
     - Where this goes, unchanged;
     - Subtasks opening with B10's standard **0**;
     - Tests;
     - Validation with the B11 `Live check:` line (`owed (rule <1|2|3>)` with tagged draft steps, or `not owed — <reason>`). No "Manual browser check";
     - Assumptions, and the Progress marker unchanged;
     - `<!-- Aim for 350 lines or fewer, Verified included. -->`.
   - `/build-plan`:
     - 0.3.0;
     - §3 writes gaps as G items under `### Gaps`, finishes the plan with *(G<n>)* lines, reports, and stops (no design point decided);
     - §4 names the headings backticked;
     - §5 checks the subtask tags and subtask 0.
4. **Intent template and `/intent` (B13).**
   - Headings unchanged.
   - Constraints prompt: add the tooling clause and "hard prerequisites (they go in `blocked_by:`)".
   - **Users**: add "maintainers, the skills and agents". **Rulebook basis**: add "or kit tooling — no rule".
   - Add `<!-- Aim for 80 lines or fewer. -->`.
   - `/intent` step 4 item 2 names the five headings backticked, and the version is bumped (S0).
5. **Review template, policy and skills (B14-B18, B21, B22).**
   - New `_templates/review.md`, in B15's order:
     - stamp, title, `<!-- Aim for 200 lines or fewer, quoted hunks aside. -->`;
     - the three one-line `**` lines;
     - the nine header fields with today's value forms;
     - a comment holding B16's verdict-words table;
     - `## Findings` (the F form, the three kinds, "Needs decision:" as options and Recommend), then `## The change`, `## Read before approving`, `## Live check` (today's step form), `## Not checked`, `## Earlier rounds` (`- r<n>: <verdict> — …`);
     - a blank line, `---`, `Evidence: what the verdict rests on.`;
     - `## Passes`, `## Type check`, `## Mutants` (one row per mutant, survivors first), `## KonMari check` (appended by `/konmari`), `## Verified myself vs. taken on trust`.
   - `REVIEW-POLICY.md`:
     - "The report" keeps its heading, the field and verdict meanings (:382-417) and the round rule rewritten to B17, and points to the template; the fenced example (:327-380) goes;
     - rule 1 (:232) gains `review-history.md`.
   - `/review`, 0.4.0:
     - §0: the files it writes are `review.md` and `review-history.md`, and round n moves to `review-history.md` newest first, with fields as list items and old layouts migrated verbatim (B17);
     - §4: the template's layout, every heading backticked, the plain lines, the verdict words;
     - :144 is updated to match.
   - `/auto`, 0.3.1:
     - 5.4 points to the template;
     - step 6 reads the previous round from `review-history.md` (or below `# Round` in an old file);
     - 9.3 names the place: `spec.md` → `## Decisions` (spec questions), `plan.md` → `## Decisions` (plan found the spec incomplete), `review.md` → `## Findings` (decision, amendment, critical). No new stop text.
   - `/live-check` 0.1.1: §0 adds `review-history.md`.
   - `intents/README.md`: :23 gets a `review-history.md` layout line, and :227 says `review.md` and `review-history.md`.
   - Add the S5 checks to `templates-docs.test.mjs`.
6. **Sweep (B24).** Run `npm run sdlc:scan` and `npm run inbox` again. The `review §` lines must match S0's. The inbox may differ only in the answer words of `needs-answer` items. Record both in `## Progress`.

## Tests

| Line | Test that fails if it is mutated |
| --- | --- |
| B18 `commitAccepted` | `deliver-lib.test.mjs`: a commit touching only `${dir}/review-history.md` is accepted. The same with `${dir}/spec.md` is `unreviewed-changes`, and so are `intents/8-other/review-history.md` and `${dir}/review-history.mdX` (AC6) |
| B18 `check-intent` | `check-intent.test.mjs`: in the branch's own checkout, an untracked `review-history.md` → exit 1, "changes not committed to". The file is removed, then the repo goes back to `main` (AC6) |
| Guard | `check-intent.test.mjs`: `inSandbox(process.cwd())` throws, and `inSandbox(repo)` does not |
| B19 | `deliver-lib.test.mjs`: "ROUTE, reason stated" only under `## Earlier rounds` → false. The same line under `## Findings`, after an `## Earlier rounds` section → true (the skip ends at the next `##`) (AC7) |
| B23 | `inbox-lib.test.mjs`: `spec questions` → spec.md words, `plan found the spec incomplete` → plan.md words, `decision needed` and `critical finding` → "answer in review.md → Findings, then `/drain`", `plan exists unapproved` → *(G1)* b words. `:22` is updated to B23's words (AC8) |
| B20 | `review-layout.test.mjs`: one report in both layouts gives equal `parseReviewHeader`, `parseReviewFields`, `liveCheckResult`, `routeReasonStated` and `reviewPageLink`. The fixture pair has an earlier round with `result: fail`, an older URL and a ROUTE reason; a second pair has the reason only in the earlier round (AC3) |
| B24 | `review-layout.test.mjs`: every `intents/*/review.md` on disk (fs only, `_templates` skipped, count > 80) has verdict in `attest\|escalate\|rework`, and `tier`, `round` and `reviewed-commit` (AC5) |
| AC1 | `templates-docs.test.mjs`. `templateHeadings` (`^## ` lines outside fences and comments) and `skillHeadings` (backticked `` `## X` `` in the skill's `## 4. Write` section) agree both ways for the four pairs. A planted extra heading on either side is reported |
| B6, B9, B15 order | the same file: each template's `##` sequence equals the spec's list. `## Decisions` comes first in spec and plan, with `### Open questions`/`### Gaps`, `### Weak points` and `### Answers and amendments` |
| B7 | `<!-- Keep one: game rule \| kit tooling -->` appears twice in the spec template, and the five tooling bullet names appear |
| B10, B11, AC9 | the plan template has `(S<n>)` and the subtask 0 text, and its Validation has a `Live check:` line. No template contains "Manual browser check" |
| B14 | `REVIEW-POLICY.md` names `intents/_templates/review.md` and no longer contains `verdict: attest \| escalate \| rework` |
| B15, AC2 | the review template's `parseReviewHeader` keys are exactly the nine. Every line before its first `##` is the stamp, the title, a comment, a `**`-led line, a field or blank. `---` follows a blank line. `## Passes` comes after `---` and `## Findings` before |
| B16, AC4 | the verdict table has rows for `attest`, `escalate`, `escalate` with `diff-read: needed`, and `rework` |
| B18, B22 docs | `review-history.md` appears in policy rule 1, `/live-check` §0, `intents/README.md` and `/auto` step 6. `/auto` names `` `spec.md` → `## Decisions` ``, `` `plan.md` → `## Decisions` `` and `` `review.md` → `## Findings` `` |
| B22 stamps | in the four drafting and review skills, the stamp version equals `metadata.version`. spec 0.2.0, build-plan 0.3.0, review 0.4.0 |
| B13 | the intent template's headings are unchanged (the sequence assert), and it has "`blocked_by:`" and "kit tooling" |
| Old forms | `gate-forms-docs.test.mjs` (unchanged) scans the new template |
| AC10 | manual, at review: §122's report and §110's round 9 rewritten in the new layout, and a `## Decisions` filled from §123's questions |

## Validation

- `npm run verify` green, warnings ≤ 17.
- `npm run check:intent` PASS (feature with spec and plan; tests changed), or ROUTE with a reason recorded in `review.md`.
- `npm run e2e`: not needed — no `src/`, `e2e/` or UI path.
- Live check: not owed — no rule 1 or rule 2 path (no `src/scenes|ui`, no `.claude/settings.json`). Rule 3 is `/review`'s to decide, and AC10 is read at review.

## Assumptions I made

- "A skill names a heading" means a backticked `` `## X` `` in its `## 4. Write …` step, the section all four skills share.
- `answerWords` takes the stop as a fourth argument; `makeItem` already has it.
- The spec's "`/live-check` §1's precondition" is its §0.
- `/konmari`'s append is not edited (B15 item 10, B20). One sentence is: §5 `:84-85`, the list of what `deliver` accepts after the KonMari step, names `review-history.md` (B18), and the skill goes to 0.1.1, its record stamp in `.claude/agents/heraklios-konmari.md` and `.codex/agents/heraklios-konmari.toml` with it (*amended, review round 3 F2 a, F3 a*).
- Implied by B17 and B18, not listed there: `intents/README.md:227` and `/review` §0 and :144 also name `review-history.md`.
- The verdict-words table sits in an HTML comment in the template, so filled reports don't carry it.
- `/auto` and `/live-check` get patch bumps (B22: "Each edited `SKILL.md` bumps `metadata.version`").
- S0's captures live outside the repo and are not committed.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->

### 2026-12-21 — all subtasks (0-6), one phase

Commits: `cb0bb3f` (S1 readers, inbox, guard, tests), `7b7b8f0` (S2 spec template, /spec 0.2.0), `e70365a` (S3 plan template, /build-plan 0.3.0), `9865f41` (S4 intent template, /intent 0.1.6), `108f113` (S5 review template, policy, /review 0.4.0, /auto 0.3.1, /live-check 0.1.1, README).

Shipped: as planned. `review-history.md` is allowed after `reviewed-commit` (deliver, check-intent, policy rule 1, /live-check, README); `routeReasonStated` skips `## Earlier rounds`; `answerWords` names the file by stop (G1 b words for `plan exists unapproved`); `check-intent.test.mjs` has the sandbox guard on both its sandboxes; new `templates-docs.test.mjs` and `review-layout.test.mjs`.

Tests: `npm run verify` green, 152 files, 2354 passed, 2 skipped; lint 17 warnings (cap unchanged).

S0: Verified lines had moved by a few lines only (`deliver-lib.mjs` `commitAccepted` is now at :112-121 after my edit, `inbox-lib.mjs` `answerWords` at :24-30, `check-intent.mjs` pending check at :179-182); no meaning changed. `/konmari` §5's append lands at the end of a new-layout report (the evidence part). `/intent` is 0.1.6 (main has 0.1.5).

S6 sweep: the `review §` lines of `sdlc:scan` are identical before and after. `npm run inbox` differs in `behind main` counts (main moved), a new §125 item, and the new §124 `behind` item; the only answer-words change is the intended one (§125's `plan found the spec incomplete` now says "answer in plan.md → Decisions"). Captures were kept outside the repo.

Divergences: (1) the verdict-words table is HTML-comment rows starting with `|`, so a header reader can never take one for a field. (2) `check-intent.test.mjs`: the review-history test sits after the review.md test (it relies on that test's committed date) and its guard takes a root argument because the file has two sandboxes. (3) AC10 (a maintainer reads §122's report and §110's round 9 rewritten in the new layout, and a `## Decisions` filled from §123's questions) is not done: it is owed at review. (4) "Manual browser check" planted case in the test is a string check, not a template mutation.

### 2026-12-21 — review round 1 rework

Commits: `d1246ee` (all findings), plus this entry's commit.

- F1 (a, the maintainer's decision): `## KonMari check` is last. `intents/_templates/review.md` has a comment only after `## Verified myself…` ("appended by /konmari; /review never writes this heading"), no empty heading; `/review` step 4's list and order, `REVIEW-POLICY.md` "The report" say the same; `templates-docs.test.mjs`'s `REVIEW` list drops it, the test accepts the KonMari heading only as the last one (`withoutTrailingKonMari`), pins that the template has no such heading, and checks the three sentences. `/konmari`'s append rule is unchanged.
- F2: the `git`/`check` helpers and the budget describe's `sh`/`run` helpers themselves are tested to throw `/outside the sandbox/` with `repo`/`r` set to `process.cwd()`, restored in `finally`.
- F3: AC9 loops over every `.md` in `intents/_templates/` (and requires the four known files), the tautology deleted.
- F4: `/review` "`## The change` (every report, after `## Findings`)"; `/auto` 5.4 reordered so `review-history.md` follows the `## Verified myself` mention.
- F5: the sentence "a non-recommended answer edits its *(Q<n>)* lines before the gate is recorded" is in `/spec` §3 and the spec template's Answers comment; the plan template's says *(G<n>)* lines before the plan is approved.
- F6: blank lines added between the template's three `**`-led lines (they now read as three paragraphs); `review-layout.test.mjs` proves `parseReviewHeader`, `parseReviewFields`, `liveCheckResult`, `routeReasonStated` and `reviewPageLink` give the same answers with and without them, on a synthetic report and on the shipped template. The escaped backtick in `/review` step 4 is now a double-backtick code span.
- F7: the policy's example line ends `(<who>)`; `/review` step 0 says `review-history.md` starts with the skill's stamp; `/konmari`'s accepted-commits list names `review-history.md` (a list sentence only).

Skill versions: not bumped again (the bump is per merge, already against main).

Mutants (each on the full suite, restored by copy, `git status --short` clean): M12 (`cwd: inSandbox(repo)` → `cwd: repo`) killed by "the git and check helpers themselves refuse a cwd outside the sandbox (F2)"; `## KonMari check` put back before Verified in the template killed by "has the B15 headings in order…" and "puts the KonMari heading last or nowhere…"; a `Manual browser check` planted in `_templates/review.md` killed by "says "Manual browser check" in no template (AC9)".

Tests: full suite 2361 tests (2359 run, 2 skipped) with 152 files; `npm run verify` and `npm run check:intent` at the end, see the report. Divergences: none.

### 2026-12-21 — review round 2 rework

Commits: the `§124: round 2 rework` commit (both findings), plus this entry's commit.

- F1: `templates-docs.test.mjs` AC9 now loops over every file of `intents/_templates/` (no `.md` filter) and requires `metadata.yml` among them.
- F2: `/konmari` `metadata.version` 0.1.0 to 0.1.1; the skill states no stamp line for its artefacts and no test pins skill versions. Note: `/konmari` §5 `:84-85` was edited for B18 at review F7's request, against plan `:26`/`:218`, which is why the bump is owed.

Mutant (full suite, restored by copy, `git status --short` clean): `# Manual browser check: x` appended to `intents/_templates/metadata.yml` killed by "says "Manual browser check" in no template (AC9)" (1 failed, 2358 passed, 2 skipped).

Tests: see the report for `npm run verify` and `npm run check:intent`. Divergences: none.
