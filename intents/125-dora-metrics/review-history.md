<!-- generated-by: heraklios/review@0.4.0 -->
# Round 2 (history) — `sdlc:scan` reports the four DORA metrics from the project's own records

**What changed.** The round-1 rework adds the missing tests for F3-F7, makes a negative accepted lead time no data (F2 a), and prints the failure rate as `k of n deliveries (p%)` (F8); F1 a needed no code.

**Verdict.** rework — 4 findings need rework, 2 of them your decision.

**You.** Answer F3 and F4 (for example "125 F3 a F4 a"); the implementer then reworks F1, F2 and the answered findings, and round 3 runs.

- verdict: rework
- tier: reviewed
- reviewed-commit: 29e04ca
- round: 2
- sampled: no
- run: auto
- live-check: not-needed
- diff-read: not-needed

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

# Round 1 (history) — `sdlc:scan` reports the four DORA metrics from the project's own records

**What changed.** `npm run sdlc:scan` (and `--json`) gains a DORA section (deployment frequency, two lead times, change failure rate, two restore times) from local `main` and `intents/`, split by area and tier, with its limits; fix intents gain an optional `found:`, validated by the scan and `check:intent`.

**Verdict.** rework — 7 findings need rework, 2 of them your decision.

**You.** Answer F1 and F2 (for example "125 F1 a F2 a"); the implementer then reworks F3-F7 and round 2 runs.

- verdict: rework
- tier: reviewed
- reviewed-commit: 341fb16
- round: 1
- sampled: no
- run: auto
- live-check: not-needed
- diff-read: not-needed

## Findings

**F1 · MEDIUM** `scripts/dora-format.mjs:35-38` — the splits are not "in the same line format". B14 says each metric is given per area and per tier "in the same line format, under the totals"; `splitLine` prints one compact line per split, dropping frequency per week and by month, both accepted lead times (B5), the follow-up, revert and no-cause counts (B7), lead time's `no data` count (the tooling row shows `(n=34)` for 35 deliveries) and the date-only `found:` note. `--json` (`byArea`, `byTier`) has every metric. The implementer's assumption; the spec does not settle it that way.
Needs decision:
a) keep the compact line and amend B14: "one line per split: deliveries, lead (first own commit), failure, restore; the JSON carries every metric" · b) print the seven total lines for each split, indented under its name (about 42 more lines here)
Recommend a: readable, every number is in `--json`, and B11 still applies to each figure on the line.

**F2 · LOW** `scripts/dora-lib.mjs:140,143-144,152-153,193,262` — three readings the spec does not settle; none changes today's figures (no negative durations in this repo, every follow-up target delivered before its fix). (1) "Recent" (B12, G1 a) is measured from `now`'s instant, the spec says "at the window's 'to'" (a date); the two differ by under a day. (2) A follow-up whose target has no delivery before the charge time is charged to the target's last delivery (the `chargedTo` fallback at `:153`); B6 covers only "its last delivery before the fix's delivery". (3) A negative duration counts as no data for the commit lead time (`:140`) and restore (`:193`), but the accepted lead times (`:143-144`) keep negative values. Mutants M11, M12, M13 survive on these lines.
Needs decision:
a) accept all three in one spec amendment, make `:143-144` treat a negative accepted duration as no data too, and add a test for each (M11, M12, M13 die) · b) item by item: recent from `to`'s 00:00Z; no fallback charge (no earlier delivery is no failure); negative values kept as data
Recommend a: each reading is the natural one, and a only makes rule 3 the same everywhere.

**F3 · MEDIUM** `scripts/sdlc-scan.mjs:68` — nothing tests that `found:` reaches the scan: mutant M17 (drop `found: meta.found`) leaves the suite green. B10's scan problem and B8's `found` group are proven only on hand-built records.
Needs rework: in `scripts/sdlc-scan-dora.test.mjs`, give fix §4 `found: 2026-12-09T10:00Z` and assert `dora.restore.found.n === 1` in `--json`; optionally a malformed `found:` elsewhere in `problems`.

**F4 · MEDIUM** `scripts/dora-io.mjs:26` — the area split (B14) is not proven through git: M8 (drop `--diff-merges=first-parent`) makes every merge delivery `tooling`, and nothing fails.
Needs rework: in AC10, assert `dora.deployments` areas (`§1` → `game`, `§3` → `tooling`).

**F5 · LOW** `scripts/dora-io.mjs:39` — "the oldest add per folder" is not proven: M9 (`<` → `>`) survives; the AC10 repo has no `intent.md`.
Needs rework: in AC10, add `intents/4-four/intent.md`, remove it, add it again later; assert `dora.restore.proxy.values[0]` is measured from the first add.

**F6 · LOW** `scripts/intent-check-lib.mjs:145` — the real-date round trip (plan subtask 1) is not proven: M7 (drop `t.toISOString().startsWith(m[1]) &&`) survives; the tests only use values that are already `Invalid Date`.
Needs rework: add `'2026-02-30'` to the malformed list in `scan-lib.test.mjs` ("flags a malformed found: on a fix").

**F7 · LOW** — two gaps against the spec and the plan's Tests table. `scripts/dora-lib.mjs:172`: M14 (drop `i.type !== 'fix' ||`) survives, so a feature's `follows_up:` would count as a failure (B6: "a fix intent's `follows_up:`"). `scripts/sdlc-scan-dora.test.mjs:69-83`: the plan's B9/B15/B16 row asks for a delivery reached only through `Merge origin/main into main (…)`'s second parent; the repo has none, though the comment at `:69` says so (M10 is killed only by the update-merge count).
Needs rework: a `feat('9', { followsUp: '7' })` case in `dora-lib.test.mjs` asserting no failure; in AC10, a `Merge §5: …` on the `side` line reaching `main` only through the update merge, asserting §5 is in `dora.deployments`.

**F8 · LOW** `scripts/dora-format.mjs:28` — prints `8 of 90 (9%) deliveries`; B9's template is `<f> of <n> deliveries (<p>%)`. Cosmetic.
Worth a look.

## The change

- `scripts/dora-lib.mjs` (new, 296 lines, pure) — deliveries and their times (B1, B2, I4), own commits (B4, I5), the window (B13), frequency (B3), the two lead times (B4, B5), failures charged to deliveries (B6, B7, I2, I3, I6), restore (B8, I7), area and tier (B14), limits (B12, G1 a), `computeDora` (B15's shape).
- `scripts/dora-format.mjs` (new) — the `## DORA` section: B9's lines, B11's small-count rule, the split lines, the limits.
- `scripts/dora-io.mjs` (new) — three read-only `git log` calls: commits on `main`, each delivery's files, each `intent.md`'s first add (B16).
- `scripts/sdlc-scan.mjs` — `found` on the intent record, `report.dora`, the section printed last; pre-existing text and JSON byte-identical apart from one blank separator line (B9, B15).
- `scripts/intent-check-lib.mjs` `foundProblem` (in `checkNamedFields`) and `scripts/scan-lib.mjs` `metadataProblems` (B10, AC6).
- Tests: `dora-lib.test.mjs` (24), `sdlc-scan-dora.test.mjs` (3, AC10, a guarded sandbox repo), 3 `found:` tests each in `intent-check-lib.test.mjs` and `scan-lib.test.mjs`.
- Docs (B17): `found:` in `intents/_templates/metadata.yml`, `intents/README.md`, `sdlc.md`. `/intent` 0.1.6 → 0.1.7 (step 4 item 3 writes `found:`); `/grid` 0.1.2 → 0.1.3 (§3 copies the DORA section, B18); `docs/sdlc-grid.md` gets the empty `### DORA (from sdlc:scan)` table.
- `plan.md` Progress; `metadata.yml` status and auto fields.

## Read before approving

1. `.claude/skills/intent/SKILL.md`, the version and stamps (0.1.6 → 0.1.7) — main + 1, plan subtask 0. Second reading: agrees.
2. `.claude/skills/intent/SKILL.md:79-86`, step 4 item 3:
   ```
   +   cause. For a fix also write `found:`: the earliest time the material
   +   gives (a review's or report's date, the owner's words), else now; UTC to
   +   the minute (`YYYY-MM-DDTHH:MMZ`), or a date when only the day is known;
   +   never a person. It is a fact, not a gate, and is what the scan's time to
   +   restore starts from.
   ```
   B10's writer and B17; the format is what `foundProblem` accepts. Second reading: agrees (nit: "a date" not spelled `YYYY-MM-DD`; the template and README carry it).
3. `.claude/skills/grid/SKILL.md`, the version and stamp (0.1.2 → 0.1.3) and §3:
   ```
   +Copy the scan's `## DORA` section into the second Measures table (date,
   +window, deliveries per week, lead time median, change failure `k of n`,
   +restore median with its group), and cite it in the Deploy and Maintain
   +evidence, never a rate without its counts.
   ```
   B18 word for word, matching the new table's columns in `docs/sdlc-grid.md`. Second reading: agrees.

## Live check

not needed — no rule-1 path or `.claude/settings.json` is touched; AC12, the one manual criterion, is a command the reviewer ran; no Not-checked item is runtime-only behaviour.

## Not checked

- The DORA section's share of the scan time (the whole scan measured at 16.2 s against Progress's 14 s).
- Merges with the open branches: §111 conflicts textually in `.claude/skills/intent/SKILL.md` (the version and stamp lines, and step 4 item 3, where §111 rewrites the `holder:` sentence §125 extends) — whoever merges second resolves it and takes the higher version + 1. §113 merges cleanly with this branch. §123 has no branch yet.
- `--since` with a value that is not a date makes the DORA window `NaN` (not required).
- `num()` (`dora-lib.mjs:31`) strips non-digits from `follows_up:`, so `32, 45` would read as 3245; every value here is a single number.
- The format strings of `doraLines`, `frequency`'s byMonth and `group`'s quantiles beyond M16.

---
Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | findings (1): F1 |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | not run (digital-only tooling); every B rule checked against the code instead: B14's line format is F1, B9's word order F8, three readings F2 |
| 4 | Tests prove the rule | findings (5): F3-F7; 18 mutants, 10 killed, 8 survived |
| 5 | Boundary and conventions | pass (no `src/` change; interpretations carry comments) |
| 6 | Numbers in prose | pass (every Progress figure reproduced) |
| 7 | Documentation | pass |
| 8 | Guardrails and hygiene | pass (lint 17, cap 17, no dependency) |
| 9 | Footguns | not applicable |
| 10 | Architecture | pass (lib/io/format split, every file ≤ 500 lines) |

The sandbox guard (`sdlc-scan-dora.test.mjs:23-26`) refuses `..`, absolute and other-drive results and throws before the sandbox exists; every `git` and `scan` call goes through it and `GIT_*` is stripped. `dora-io.mjs` only runs `git log` on `main`: no fetch, push, `origin/` or write.

## Type check

```
type-check: PASS (intent 125, feature)
  note:  14 file(s), 842 line(s) changed outside intents/.
```

## Mutants

| Mutant | Result |
| --- | --- |
| M7 `intent-check-lib.mjs:145` drop the round trip | survived (F6) |
| M8 `dora-io.mjs:26` drop `--diff-merges=first-parent` | survived (F4) |
| M9 `dora-io.mjs:39` oldest add `<` → `>` | survived (F5) |
| M11 `dora-lib.mjs:140` negative lead kept | survived (F2) |
| M12 `dora-lib.mjs:193` negative restore kept | survived (F2) |
| M13 `dora-lib.mjs:153` no fallback charge | survived (F2) |
| M14 `dora-lib.mjs:172` drop `i.type !== 'fix' ||` | survived (F7) |
| M17 `sdlc-scan.mjs:68` drop `found: meta.found` | survived (F3) |
| M1 `dora-format.mjs:9` `n >= 20` → `n > 20` | killed by dora-lib "prints counts, and a percentage only from 20" |
| M2 `dora-lib.mjs:262` 28-day `<` → `<=` | killed by "treats 27 days as recent and 28 as not" |
| M3 `dora-lib.mjs:95` own-commit exclusion off | killed by "excludes main commits brought in by an update merge…" |
| M4 `dora-lib.mjs:19` `UPDATE_RE` never matches | killed by "does not count the not-counted forms…" and sdlc-scan-dora |
| M5 `dora-lib.mjs:17` drop `^` | killed by "counts two fixes naming one § as one failure, and a revert…" |
| M6 `intent-check-lib.mjs` drop `fix only` | killed by intent-check-lib and scan-lib `found:` tests |
| M10 `dora-io.mjs` add `--first-parent` | killed by sdlc-scan-dora "counts the deliveries…" (through the update-merge count only, F7) |
| M15 `dora-lib.mjs:101` clamp off | killed by "clamps from…" and others |
| M16 `dora-format.mjs:14` `n < 5` → `n < 4` | killed by "lists values below 5, a median from 5…" |
| M18 `scan-lib.mjs:34` drop the `found` push | killed by scan-lib `found:` tests |

## Verified myself vs. taken on trust

- **Reviewer:** HEAD 341fb16 in its worktree; read the whole diff, intent, spec, plan and Progress; `npm run verify` exit 0, 154 files, 2392 passed, 2 skipped, lint 17; `check:intent` PASS; `npm run sdlc:scan` reproduced 90 deliveries (2026-08-18 → 2026-12-21, 5.01 per week), lead median 6.2 h (p25-p75 0.7-18.4 h, longest 16.8 d §85, n=89, no data 1), failure 8 of 90 (10 follow-ups, 0 reverts, 12 no cause), restore proxy median 12.2 h (n=22); main's `scripts/` against the same tree gives identical text apart from one blank line, and identical JSON minus `dora`; `--sample-due auto --exclude 125` nth = 53, sampled: no; `git merge-tree --write-tree main HEAD` clean; 18 mutants, restored by copy, `git status --short` clean.
- **Coordinator, re-run:** `npm run verify` exit 0, 154 files, 2392 passed, 2 skipped, 17 warnings; `npm run check:intent` PASS, 14 files, 842 lines; the eight survivors M7, M8, M9, M11, M12, M13, M14, M17 each survive on the full suite (2392 passed). A first run was stopped by the system for low memory during M8; `dora-io.mjs` was restored from its backup after checking the backup against HEAD, and M8-M17 re-ran. `git status --short` clean. Matches the reviewer and the implementer's counts.
- **Coordinator:** the second reading (a fresh reviewer given the three hunks, the spec and the plan, reading `git diff main...341fb16`): agrees on all three.
- **Taken on trust:** the DORA section's 0.2 s share of the scan time.
