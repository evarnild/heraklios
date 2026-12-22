<!-- generated-by: heraklios/review@0.4.0 -->
# §125 review, round 3 — `sdlc:scan` reports the four DORA metrics from the project's own records

**What changed.** The round-2 rework adds the zero-boundary tests (F1) and a 20-delivery `doraLines` test for the printed counts (F2); each accepted lead-time group gets a `noData` count, printed `, no data k` and carried in `--json` (F3 a); the "recent" comment and spec B12 say the age is measured from `now` (F4 a).

**Verdict.** escalate — round 3's one rework, F1 (mutant M32), is fixed by hand after the round (see `## Decisions applied after round 3`), so nothing needs rework. Reviewed tier: read `## Read before approving` (both skill hunks: second reading agrees), then approve.

**You.** After KonMari, `/deliver 125` (no live check is owed). The branch is behind `main` (§112 merged), which merges cleanly.

verdict: escalate
tier: reviewed
reviewed-commit: d57886a
round: 3
sampled: no
run: auto
live-check: not-needed
diff-read: not-needed

## Findings

**F1 · LOW** `scripts/dora-lib.mjs:248`, `scripts/dora-lib.test.mjs:283-293` — mutant M32 survives: the date-only group's `noData` filter reading `x.lead.acceptedNegative === 'stamped'` passes the full suite (2398 passed). The F2 a (3) test has exactly one negative in each group, so the two counts are equal and a cross-wiring cannot show; the 20-delivery test checks only the stamped line. The mirror, M29, is killed.
Fixed by hand (2e4187f), see below. Was: Needs rework: in "prints the counts of a section with 20 deliveries (F2, F3)", add `expect(d.leadTime.acceptedDateOnly.noData).toBe(0)` (or that the date-only line does not contain "no data"); that fixture has one negative stamped gate and none date-only.

**F2 · LOW** — the branch is not on `origin`: it was cut before §112, so it has no `push-branch` script.
Worth a look: it is pushed by delivery; nothing else reads it from the other computer.

**F3 · LOW** — `main` has moved on (Merge §112, §123's holder commit). `git merge-tree --write-tree main HEAD` is clean; main's new commits touch none of this branch's files except `intents/README.md`, which also merges cleanly.
Worth a look: `deliver` merges a behind branch as it is.

## The change

Since round 2 (`29e04ca..58a09b1`):
- `scripts/dora-lib.mjs` `leadOf` (`:137-152`): a negative stamped or date-only accepted lead time records which group it fell out of (`acceptedNegative`). F3 a, amendment F2 a (3).
- `scripts/dora-lib.mjs` `metricsFor` (`:247-248`): each accepted group passes that count to `group()` as `noData`; `withCounts` (`dora-format.mjs:18`, unchanged) prints it and `--json` carries it, in the totals and every split. F3 a, B15.
- `scripts/dora-lib.mjs:25`: the `RECENT_DAYS` comment says "at the scan's instant `now`, F2 a (1)". F4 a.
- `scripts/dora-lib.test.mjs`: "keeps an accepted lead time of zero" (F1); "prints the counts of a section with 20 deliveries" (F2, F3); the F2 a (3) test asserts `noData: 1` in both accepted groups.
- `spec.md` B12 annotated in place; `## Amendments` and the plan's "Answers and amendments" record "125 F3 a F4 a"; a Progress entry; `auto_round: 3`.

The whole branch re-read against the spec: B1-B18 where rounds 1-2 left them; nothing new beyond F1.

## Read before approving

The tier is Reviewed for the two skill hunks only, unchanged since round 1 (`ebd2457`); this round changed no Reviewed path. From `git diff 536a60e..HEAD`:

`.claude/skills/grid/SKILL.md` (0.1.2 → 0.1.3):
```
@@ -55,6 +55,10 @@ at its real level, and building that infrastructure is a legitimate move.
 ## 3. Outcome beside progress
 
 Copy the scan's outcome block into the grid's measures table with the date.
+Copy the scan's `## DORA` section into the second Measures table (date,
+window, deliveries per week, lead time median, change failure `k of n`,
+restore median with its group), and cite it in the Deploy and Maintain
+evidence, never a rate without its counts.
```
B18 word for word. Second reading: agrees — the six columns match the empty table at `docs/sdlc-grid.md:77` and what the scan prints (`per week`, `k of n`, the `found` and `drafted (proxy)` restore groups); version is main + 1. Its note: under B11 the scan prints values, not a median, when n < 5, so a median column can be empty; that would be a spec change, not a fix to the hunk.

`.claude/skills/intent/SKILL.md` (0.1.6 → 0.1.7):
```
@@ -79,7 +79,11 @@
-   cause. **Leave every gate empty.** Set `holder:` to this clone's
+   cause. For a fix also write `found:`: the earliest time the material
+   gives (a review's or report's date, the owner's words), else now; UTC to
+   the minute (`YYYY-MM-DDTHH:MMZ`), or a date when only the day is known;
+   never a person. It is a fact, not a gate, and is what the scan's time to
+   restore starts from. **Leave every gate empty.** Set `holder:` to this clone's
```
B10 and B17. Second reading: agrees — both formats are the ones `foundProblem` accepts (`intent-check-lib.mjs:141-149`), `dora-lib.mjs:192-201` starts restore from a valid `found:` and falls back to the proxy group; version is main + 1.

## Live check

Not needed: no rule-1 path and no `.claude/settings.json` in the diff; AC12 is a command, run by the reviewer (below).

## Not checked

- M32's fix (not written yet).
- The DORA section's share of the scan time (about 0.2 s of 14.8 s), on trust.
- Carried over: `--since` with a value that is not a date; `num()` on a multi-valued `follows_up:`; the commit lead time's zero boundary (`dora-lib.mjs:140`, `h >= 0`, unchanged); a malformed `intent_accepted` (neither counted nor no data; no B rule says otherwise); the `dateOnlyGates` limit counts kept date-only values only, unpinned.
- Semantic interaction with §112 beyond `git merge-tree` (clean).

## Decisions applied after round 3 (2e4187f, d57886a)

- The owner: "125 F1 by hand". 2e4187f adds to "prints the counts of a section with 20 deliveries (F2, F3)": `acceptedDateOnly.noData` is 0, `acceptedStamped.noData` is 1, and the date-only printed line holds no "no data".
- **Coordinator, re-run** at d57886a: M32 (`dora-lib.mjs:248` date-only filter `=== 'stamped'`) killed by that test alone (1 failed, 2397 passed); restored by copy, status clean. `npm run verify` exit 0, 154 files, 2398 passed, 2 skipped, 17 warnings; `check:intent` PASS, 14 files, 930 lines.
- F2 and F3 stay "Worth a look".

## Earlier rounds

- r2: rework — F1, F2 fixed (M20, M21, M22, M24 now killed); F3 a and F4 a decided (eric@new-lenovo, "125 F3 a F4 a") and fixed.
- r1: rework — F1 a and F2 a decided (eric@new-lenovo, "125 f1 a f2 a"); F3-F7 fixed in round 2; F8 fixed in `rate()`, its printed lines tested in round 3.

---
Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass — the rework is the plan's "Review round 2, F3 → a and F4 → a" line plus F1/F2's tests |
| 2 | Type check | pass (14 files, 926 lines) |
| 3 | Rulebook fidelity | not run (digital-only tooling); amended B12 and F2 a (3) checked against the code |
| 4 | Tests prove the rule | findings (1): F1; 12 mutants, 11 killed, 1 survived |
| 5 | Boundary and conventions | pass — logic in `dora-lib.mjs`, text in `dora-format.mjs`, git in `dora-io.mjs`; no `src/` change |
| 6 | Numbers in prose | pass — "real figures unchanged" reproduced: 91 deliveries, accepted stamped n=2 and date-only n=82, both `noData` 0, 28 of 82 at 0 d |
| 7 | Documentation | pass — B12 annotated, comment matches |
| 8 | Guardrails and hygiene | pass — lint 17 (cap 17); `dora-lib.mjs` 304 lines, `dora-format.mjs` 52, `dora-lib.test.mjs` 302 |
| 9 | Footguns | not applicable |
| 10 | Architecture | pass — no new module or layer |

## Type check

```
type-check: PASS (intent 125, feature)
  note:  14 file(s), 926 line(s) changed outside intents/.
```
exit 0 (**Coordinator, re-run**: the same).

## Mutants

Full suite (`npx vitest run`) each, one at a time; backed up and restored by copy; `git status --short` empty at the end.

| Mutant | Change | Result | Killing test |
| --- | --- | --- | --- |
| M32 | `dora-lib.mjs:248` date-only `noData` filter reads `=== 'stamped'` | **survived** (2398 passed), F1 | none |
| M20 (r2) | `dora-format.mjs:37` split line `rate(f.failed, f.of)` without the noun | killed | "prints the counts of a section with 20 deliveries (F2, F3)" |
| M21 (r2) | `dora-format.mjs:28` totals line back to `${rate(f.failed, f.of)} deliveries · from` | killed | same |
| M22 (r2) | `dora-lib.mjs:146` `stamped >= 0` → `> 0` | killed | "keeps an accepted lead time of zero (F1: same day, same instant)" |
| M24 (r2) | `dora-lib.mjs:150` `days >= 0` → `> 0` | killed | same |
| M25 | `:247` stamped group without its `noData` | killed | "treats a negative duration as no data in every group (F2 a 3)", "prints the counts … 20 deliveries" |
| M26 | `:248` date-only group without its `noData` | killed | "treats a negative duration …" |
| M27 | `:147` drop `else lead.acceptedNegative = 'stamped'` | killed | "treats a negative duration …", "prints the counts … 20 deliveries" |
| M28 | `:151` drop `else lead.acceptedNegative = 'days'` | killed | "treats a negative duration …" |
| M29 | `:247` stamped `noData` filter reads `=== 'days'` | killed | "prints the counts … 20 deliveries" |
| M30 | `dora-format.mjs:18` `withCounts` never prints `, no data k` | killed | "prints the counts … 20 deliveries" |
| M31 | `dora-format.mjs:18` `withCounts` without ` · n=${g.n}` | killed | "prints the counts … 20 deliveries" |

## Verified myself vs. taken on trust

- **Verified myself (reviewer):** HEAD 4c390b5; diffs `29e04ca..58a09b1`, `5020754..58a09b1` and the branch against `536a60e`; `npm run verify` exit 0, 154 files, 2398 passed, 2 skipped, 17 warnings; `check:intent` PASS, 14 files, 926 lines; the 12 mutants; `npm run sdlc:scan` (91 deliveries, 2026-08-18 → 2026-12-22, 5.04 per week; lead median 6.3 h, n=90, no data 1; failure 8 of 91 (9%); restore proxy median 12.2 h, n=22); `--sample-due auto --exclude 125` gives `sampled: no`; `git merge-tree --write-tree main HEAD` clean.
- **Coordinator, re-run:** `npm run verify` exit 0, 154 files, 2398 passed, 2 skipped, 17 warnings; `check:intent` PASS, 14 files, 926 lines. M32 survives (2398 passed); M22 and M24 killed by "keeps an accepted lead time of zero" alone; M20 and M21 killed by "prints the counts of a section with 20 deliveries" alone. Restored by copy, status clean. All match the reviewer.
- **Second reading (fresh `heraklios-reviewer`, hunks, spec and plan only):** both hunks agree.
- **Taken on trust:** the DORA section's share of the scan time.

## KonMari check

`konmari.md`: outcome kept, base e699427; tidied 9d892b9 (one `foundTime` helper for `found:` instants, `intent-check-lib.mjs` and `dora-lib.mjs`), 0d26b65 (`dayStart` and `gateTime` for dora-lib's repeated time strings), 990a803 (`frequency` computes each month key once); record 1066684. No proposed refactor.

- **Coordinator, re-run:** `npm run verify` exit 0, 154 files, 2398 passed, 2 skipped (the review's count), 17 warnings (not up); `check:intent` PASS, 14 files, 938 lines (926 before the rework and tidy-up helpers). No e2e path changed. No file in `scripts/size-baseline.json` shrank, and the baseline is unchanged.
- **Coordinator, re-run** — the killed mutants whose file the tidy-up changed (`dora-lib.mjs`), re-applied to the moved lines: M22 (`stamped >= 0` → `> 0`) killed (1 failed); M24 (`days >= 0` → `> 0`) killed (1 failed); M27 (drop `else lead.acceptedNegative = 'stamped'`) killed (2 failed); M28 (drop `else lead.acceptedNegative = 'days'`) killed (1 failed); M32 (date-only filter `=== 'stamped'`) killed (1 failed). Restored by copy, backup checked against HEAD, status clean. (The batch was stopped for low memory during its closing verify, after the five mutants; verify was re-run alone.)
- **Reviewer's read** (fresh `heraklios-reviewer`, the KonMari commits only): agrees. Within reach (`foundProblem` and its call were added by §125, B10); each helper builds exactly the string it replaced (`foundTime`'s length test picks the same branch as the old `m[2]` test, NaN for an invalid date is kept; the month key is the same expression computed once); no test, dependency or `eslint-disable` changed; principle 6 improved, 12 holds.

