<!-- generated-by: heraklios/build-plan@0.3.0 -->
# §69 plan — /auto allows five review rounds by default

Intent: [intent.md](intent.md) · Spec: [spec.md](spec.md)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

## Decisions

What you decide: nothing open: approve or say what to change.

### Gaps

None.

### Weak points

- The plan is written before §116 (its prerequisite), §126 and §128 are merged. All three move the lines it cites, and §116's third review may still change them. Subtask 0 re-reads every entry; the entries under "On §116's branch" were read on that branch, not on `main`.
- The orchestrator's and the inbox's words for `out of rounds` ("continues by hand") stay as they are. They are right at five rounds and incomplete for a run stopped below five, where `/auto <id>` in the terminal also works (spec B4). Such a stop can only come from before this change.
- The test of B6 knows the old forms by their words. A new text that states the limit in other words passes it (spec, weak points).

### Answers and amendments

None.

## Goal

A run of `/auto` or `/drain` takes up to five review rounds before it stops
with `out of rounds`, automatic delivery follows the same number, and the number
is defined once and held together with its texts by a test.

## Risks

- **An import cycle.** `intent-check-lib.mjs` imports `autonomy-lib.mjs` (§116), which says it never imports back. The constant therefore moves to a module both can import (S1).
- **A test that passes whatever the text says.** The docs test must compare with the constant, not with a literal 5, and must fail if a text disappears, not only if its number is wrong (S2, mutants below).
- **The old-forms search hits itself or an unrelated "three".** `README.md` ("at most three tries"), `REVIEW-POLICY.md` ("at most three times") and "preconditions 1 to 3" are not this limit. The forms are those of spec B6 and no wider; the test file leaves itself out.
- **Stale citations,** see the first weak point.
- **The lint cap** stays at what `main` has.

## Verified against the codebase

Re-read on `main` at `57f8e4c4`.

- `scripts/intent-check-lib.mjs:156-164` — the comment "(1 to 3, the cap)" and `export const AUTO_MAX_ROUND = 3;` (S1)
- `scripts/intent-check-lib.mjs:307-308` — the check and its message, both from the constant (S1)
- `scripts/intent-check-lib.test.mjs:528-534` — refuses `4, 0, two, 1.5, -1` with "from 1 to 3"; accepts 1 to 3 (S1)
- `scripts/stops-lib.mjs:19-20` — `BY_HAND = ['out of rounds']`, "Stops the skill does not resume at all"; the file has 100 lines and no import (S1, S3)
- `.claude/skills/auto/SKILL.md:117` — the resume row "report the open findings again; the intent continues by hand (B9)" (S3)
- `.claude/skills/auto/SKILL.md:185, 194-197` — the heading of step 5 and "The cap" (S3)
- `.claude/skills/auto/SKILL.md:270, 378` — "one of the three rounds", "never above 3" (S3)
- `.claude/skills/drain/SKILL.md:16-17` — "three-round cap" (S3)
- `CLAUDE.md:91-92` — "for at most three review rounds" (S3)
- `sdlc.md:148` — "At most three review rounds" (S3)
- `intents/README.md:219` and `intents/_templates/metadata.yml:22` — `auto_round: <1-3>`, "1 to 3" (S3)
- `intents/50-sdlc-auto-mode/spec.md:64-65, 102-104` — B5's cap and B9 (S4)
- `tools/orchestrator/orchestrator-lib.test.mjs:452`, `scripts/stops-lib.test.mjs:18`, `scripts/drain-lib.test.mjs:36` — `out of rounds` is refused, by hand, and not moved; they stay unchanged (S3)

On §116's branch at `2d5bae64`:

- `scripts/autonomy-lib.mjs:1-5` — imports only `maintainers-lib` and `stops-lib`, "never intent-check-lib (which imports this file), so there is no cycle" (S1)
- `scripts/autonomy-lib.mjs:317, 335-338` — its own `AUTO_MAX_ROUND = 3` and the condition "auto_round is … past …" (S1)
- `scripts/autonomy-lib.test.mjs:193, 302-307` — "auto_round 4" is refused; "allows round 3" (S1)
- `intents/README.md:181` — "`auto_round` is at most 3 and the run is not stopped" (S3)
- `intents/116-autonomy-levels/spec.md:96` — "`auto_round` ≤ 3 and the run is not stopped" (S4)

## Where this goes

- **Modules touched:** `scripts/stops-lib.mjs` (gains the constant), `scripts/intent-check-lib.mjs` (imports it and exports it again, so its users do not change), `scripts/autonomy-lib.mjs` (imports it, drops its own), their tests, and the texts of spec B5.
- **New modules:** `scripts/auto-rounds-docs.test.mjs`: the limit's texts say what the constant says.
- **Why there:** `stops-lib.mjs` holds what the kit knows about a run's stops, `out of rounds` included, and imports nothing, so both users reach it without a cycle. Spec B7 names `intent-check-lib.mjs` as the source; the name is still exported there, and there is one number.
- **Budget lines:** none. No file over 500 lines grows except `intent-check-lib.test.mjs` (603 lines), whose lines are changed in place.

## Subtasks

0. **Re-read.** On the branch's base, re-read every entry under "Verified against
   the codebase", the second list now on `main`. Search again for the limit, over line
   breaks too (`three-round`, `three rounds`, `three review rounds`, `<1-3>`, `1 to 3`,
   `at most 3`, `above 3`): §126 and §128 may have added a text. Such a text joins S3 and
   the test. Note a moved line in `## Progress`; a changed meaning stops
   (`spec or plan amendment needed`).
1. **The number.** Tests first (AC1, AC5). `AUTO_MAX_ROUND = 5` with its one comment in
   `stops-lib.mjs`; `intent-check-lib.mjs` imports and re-exports it, and its comment says
   "1 to the cap"; `autonomy-lib.mjs` imports it and drops its own.
2. **The docs test.** `scripts/auto-rounds-docs.test.mjs`, seen failing on the old texts:
   the number in each text of B5 equals the constant, each text is found; no old form in a
   tracked kit file (AC3's file list); the resume row (AC4); `const AUTO_MAX_ROUND` occurs
   once in `scripts/` outside tests. Committed together with 3, so `verify` is green.
3. **The texts.**
   - `/auto`: step 5's heading "at most five rounds"; item 1: "If `n` would be 6 … `auto_round` stays at 5 (the most `check:intent` accepts): at this stop, step 9 writes 5, never 6"; step 5a "or use up a round of the cap"; step 9 "never above the cap".
   - `/auto`'s resume row for `out of rounds`: "at the cap: report the open findings again; the intent continues by hand (B9). Below it (a stop from when the cap was lower): give the implementer the open findings (a new `heraklios-implementer` if it cannot be resumed), wait, then **a new round** `auto_round` + 1".
   - `/drain`: "its review-round cap" for "three-round cap".
   - `CLAUDE.md` and `sdlc.md`: "at most five review rounds". `intents/README.md`: `auto_round: <1-5>`, and in the automatic-delivery text "`auto_round` is within the cap". `_templates/metadata.yml`: "1 to 5".
   - the comment over `BY_HAND`: "Stops neither `/drain` nor the Auto button resumes".
   - versions: `/auto` next minor, `/drain` next patch, after what the branch's base has.
   The `CLAUDE.md` line is the one spec B5 names; nothing else in that file changes.
4. **The records.** A dated amendment under B5 and B9 of §50's spec and at B8 of §116's: "Amended by §69 (<date>, eric@new-lenovo): …". The original text stays.

## Tests

- **AC1** `intent-check-lib.test.mjs`: 1 to 5 pass; 6, 0, `two`, `1.5`, `-1` fail with "from 1 to 5". Fails if the constant is 3, 4 or 6, or `>` becomes `>=`.
- **AC5** `autonomy-lib.test.mjs`: 3, 4 and 5 are eligible, 6 is refused with "past 5". Fails if the module keeps its own number.
- **AC2, AC3, AC4** `auto-rounds-docs.test.mjs` as in S2.
- **Mutants the review can expect killed:** the constant set to 4 and to 6; each text of B5 set back to three, one at a time; each such sentence removed; "never above 3" put back; a second `const AUTO_MAX_ROUND` in `autonomy-lib.mjs`; the resume row's second half removed.

## Validation

- `npm run verify` green
- `npm run check:intent` PASS or ROUTE (the Reviewed path `.claude/skills/**`)
- `npm run e2e`: not called for (no game or page code)
- Live check: not owed — no path of the rule, and every behaviour is a pure function or a text a test pins

## Assumptions I made

- **The amendments in §50's and §116's specs** are edits to merged intents' records, asked for by spec B10.
- **`/auto`'s own description** names no number and does not change.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->
