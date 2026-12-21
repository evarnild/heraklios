<!-- generated-by: heraklios/review@0.4.0 -->
# §125 review, round 2 — `sdlc:scan` reports the four DORA metrics from the project's own records

**What changed.** The round-1 rework adds the missing tests for F3-F7, makes a negative accepted lead time no data (F2 a), and prints the failure rate as `k of n deliveries (p%)` (F8); F1 a needed no code.

**Verdict.** rework — 4 findings need rework, 2 of them your decision.

**You.** Answer F3 and F4 (for example "125 F3 a F4 a"); the implementer then reworks F1, F2 and the answered findings, and round 3 runs.

verdict: rework
tier: reviewed
reviewed-commit: 29e04ca
round: 2
sampled: no
run: auto
live-check: not-needed
diff-read: not-needed

## Findings

**F1 · MEDIUM** `scripts/dora-lib.mjs:146,149` — the new `>= 0` guards have no test at the zero boundary: M22 (`stamped >= 0` → `> 0`) and M24 (`days >= 0` → `> 0`) survive. 28 of this repo's 82 date-only accepted lead times are exactly `0 d`; M24 would drop them all and move the median and n with every test green.
Needs rework: in `dora-lib.test.mjs`, a same-day date-only gate (`intent_accepted: '2026-12-02'`, delivered 2026-12-02) asserting `acceptedDateOnly.values` is `[0]`, and a stamped gate equal to the delivery instant asserting `acceptedStamped.values` is `[0]`.

**F2 · LOW** `scripts/dora-format.mjs:28,37` — F8's word order is proven only by the `rate()` unit test: M20 (the split line without the noun) survives because AC10's `toContain('1 of 5 deliveries')` matches the totals line; M21 (the totals line back to `${rate(f.failed, f.of)} deliveries · from`) survives because no `doraLines` test has n ≥ 20.
Needs rework: a `doraLines` test with at least 20 deliveries asserting the totals line matches `/: \d+ of \d+ deliveries \(\d+%\) · from/` and a split line matches `/failure \d+ of \d+ deliveries/`.

**F3 · LOW** `scripts/dora-lib.mjs:231,245-246` — amendment F2 a (3) says a negative duration "counts as no data in every duration group … both accepted lead times", but the accepted groups are built with `group(accepted(kind))` and have no no-data count: a negative accepted lead time leaves n without trace, in the text and the JSON. The commit and restore groups count theirs. No figure changes today (no negative accepted lead times here).
Needs decision:
a) give each accepted group a `noData` count of the negative values it left out, printed `, no data k` by `withCounts`, and assert `noData: 1` in the F2 a test · b) keep the code and reword amendment (3): a negative accepted value "is left out"
Recommend a: "no data" then means the same in every group, as the amendment says.

**F4 · LOW** `scripts/dora-lib.mjs:25` and `spec.md:152-153` — the code comment and B12's body still say "recent" is measured "at the window's 'to'"; F2 a (1) settled on the scan's instant `now`, which the code uses (`:268`, `window.nowMs`). B14 was annotated in place for F1 a; B12 was not.
Needs decision:
a) correct the comment ("less than 28 days old at the scan's instant `now`, F2 a (1)") and annotate B12 in place ("*amended, review F2 a: from `now`*") · b) correct the comment only; the Amendments line stands as the record
Recommend a: whoever reads B12 next sees the rule applied, as B14 already does.

## The change

- `scripts/dora-lib.mjs` `leadOf` — a negative stamped or date-only accepted lead time is no longer counted (F2 a (3)); the `dateOnlyGates` limit, which reads `lead.accepted?.days`, no longer counts such a delivery either.
- `scripts/dora-format.mjs` — `rate(k, n, noun)` prints `k of n deliveries (p%)` on the totals and split lines (F8, B9).
- `scripts/dora-lib.test.mjs` — a feature's `follows_up:` is no failure (F7, B6); the fallback charge (F2 a (2)); negative durations in every group (F2 a (3)); a word-order case in the `rate()` test.
- `scripts/sdlc-scan-dora.test.mjs` (AC10) — fix §4 carries `found:` (F3); the areas asserted (F4); §6's `intent.md` added, removed and added again, with a proxy-restore test from the first add (F5); §5 delivered on the other line, reaching `main` only through the update merge (F7).
- `scripts/scan-lib.test.mjs` — `2026-02-30` among the malformed `found:` values (F6).
- `spec.md` B14 amended in place and `## Amendments` (F1 a, F2 a); `plan.md` "Answers and amendments" and a Progress entry; `metadata.yml` `auto_round: 2`.

## Read before approving

None this round: `git diff 341fb16..HEAD` touches no Reviewed path. The three skill hunks of round 1 (`/intent` 0.1.7, `/grid` 0.1.3) are unchanged; their second reading agreed.

## Live check

not needed — no rule-1 path or `.claude/settings.json` change; AC12 is a command the reviewer ran.

## Not checked

- The DORA section's share of the scan time (taken on trust, as in round 1).
- `--since` with a value that is not a date; `num()` on a multi-valued `follows_up:` (carried over; neither required).
- The commit lead time's own zero boundary (`:140`, `h >= 0`), on a line this round did not change.
- Semantic interaction with §112 and §124 beyond `git merge-tree` (clean; neither touches this branch's files).

## Earlier rounds

- r1: rework — F1 decided a, F2 decided a (eric@new-lenovo, "125 f1 a f2 a"); F3-F7 fixed in round 2; F8 fixed in `rate()`, printed lines untested (r2 F2)

---
Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | findings (2): F3, F4 against the amendments |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | not run (digital-only tooling); B9's word order, amended B12, B14 and I7 checked against the code |
| 4 | Tests prove the rule | findings (2): F1, F2; 14 mutants, 10 killed, 4 survived |
| 5 | Boundary and conventions | finding: F4 |
| 6 | Numbers in prose | pass (Progress's figures reproduced; the scan now counts 91 deliveries because `main` gained §112 and §124) |
| 7 | Documentation | finding: F4 (B12's body) |
| 8 | Guardrails and hygiene | pass (lint 17, cap 17) |
| 9 | Footguns | not applicable |
| 10 | Architecture | pass (`dora-lib.mjs` 302 lines) |

## Type check

```
type-check: PASS (intent 125, feature)
  note:  14 file(s), 904 line(s) changed outside intents/.
```

## Mutants

| Mutant | Result |
| --- | --- |
| M20 `dora-format.mjs:37` split line without the noun | survived (F2) |
| M21 `dora-format.mjs:28` totals line in the old order | survived (F2) |
| M22 `dora-lib.mjs:146` `stamped >= 0` → `> 0` | survived (F1) |
| M24 `dora-lib.mjs:149` `days >= 0` → `> 0` | survived (F1) |
| M7 drop the date round trip | killed by scan-lib "flags a malformed found: on a fix" |
| M8 drop `--diff-merges=first-parent` | killed by sdlc-scan-dora "counts the deliveries, charges the follow-up, and reads without writing" |
| M9 oldest add `<` → `>` | killed by sdlc-scan-dora "measures a proxy restore from the oldest add of intent.md" |
| M11 negative commit lead kept | killed by dora-lib "treats a negative duration as no data in every group (F2 a 3)" |
| M12 negative restore kept | killed by the same test |
| M13 no fallback charge | killed by dora-lib "charges a follow-up whose target was delivered only after it …" |
| M14 drop `i.type !== 'fix' \|\|` | killed by dora-lib "does not count a feature's follows_up: as a failure" |
| M17 drop `found: meta.found` | killed by sdlc-scan-dora "counts the deliveries …" |
| M19a, M19b negative accepted lead kept (stamped, date-only) | killed by dora-lib "treats a negative duration as no data in every group" |

## Verified myself vs. taken on trust

- **Reviewer:** HEAD 29e04ca; read `git diff 341fb16..HEAD`, the amended spec, the plan's answers and Progress, the round-1 report; `npm run verify` exit 0, 154 files, 2396 passed, 2 skipped, lint 17; `check:intent` PASS (14 files, 904 lines); 14 mutants on the full suite, restored by copy, `git status --short` clean; `npm run sdlc:scan` (91 deliveries, 5.06 per week; lead median 6.3 h, n=90, no data 1; accepted date-only median 1 d, n=82, 28 of them 0 d; failure 8 of 91 deliveries (9%); restore proxy median 12.2 h, n=22; game 55, tooling 36); `--sample-due auto --exclude 125` nth = 53, sampled: no; `git merge-tree --write-tree main HEAD` clean.
- **Coordinator, re-run:** `npm run verify` exit 0, 2396 passed, 2 skipped, 17 warnings; `npm run check:intent` PASS, 14 files, 904 lines; all 14 mutants on the full suite with the reviewer's results and killing tests (M20, M21, M22, M24 survive at 2396 passed; the other ten killed by one test each). A first run was stopped by the system for low memory during M14; `dora-lib.mjs` was restored from its backup after checking it against HEAD (equal ignoring line endings), and M14, M17, M19a, M19b re-ran. `git status --short` clean. Matches the reviewer and the implementer's Progress entry.
- No second reading: no Reviewed-path hunk this round.
- **Taken on trust:** the DORA section's share of the scan time.
