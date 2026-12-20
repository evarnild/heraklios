<!-- generated-by: heraklios/review@0.3.0 -->
# §109 review: Delivering an intent deletes its live-check evidence folders

verdict: escalate
tier: reviewed
reviewed-commit: bfebc74
round: 3
sampled: yes
run: auto
live-check: not-needed
diff-read: not-needed

- **Tier: Reviewed.** The path table sets it, because the change touches `REVIEW-POLICY.md`, `.claude/skills/live-check/SKILL.md` and `.claude/skills/deliver/SKILL.md`. Nothing lowers it.
- **ROUTE reason (owner decision, unchanged):** `check:intent` reports ROUTE: 8 files and 168 lines outside `intents/` (152 added, 16 deleted), against the adjustment limit of 5 files and 60 lines. The owner chose "Keep, record reason", so §109 stays an adjustment. The lines over the limit come from:
  - the 4a sandbox cases;
  - the evidence I/O split into `scripts/deliver-evidence.mjs`, which keeps `deliver.mjs` at 479 lines;
  - the 3a `live-check/` acceptance in `commitAccepted`;
  - the deliver skill note.

  Round 3 adds 11 lines: the wrap in step 1, the text of step 5 and the hardening of case 52.
- **Verdict: `escalate`.** No finding needs rework or a decision. The three round-2 findings are resolved, and every production-code mutant was killed. On the Reviewed tier, the owner reads `## Read before approving`. `diff-read: not-needed`.
- **`sampled: yes`**, from `npm run sdlc:scan -- --sample-due auto --exclude 109` ("nth approved auto change = 42, every 3"), so a full read is due after the merge.
- **No KonMari step:** §109 is an adjustment.

## The change

- **`scripts/deliver-lib.mjs`**
  - `liveCheckFolders(id, names)` returns `[]` for an id that is not all digits, otherwise the names matching `^<id>-r\d+$`.
  - `commitAccepted` also accepts a commit made after the review whose files are all the intent's `review.md`, `metadata.yml` or `konmari.md`, or files under `<intentDir>/live-check/` (3a).
- **`scripts/deliver-evidence.mjs`** (new, 34 lines)
  - `evidenceFolders` lists the directories under `<parent of the repo>/heraklios-wt/live-checks`.
  - `removeEvidence` deletes each folder recursively. A folder it cannot delete becomes a "delete … by hand" left item, and the run goes on.
- **`scripts/deliver.mjs`**
  - `cleanup` reports the deletion and joins the left item.
  - The dry run reports "would delete live-check evidence …".
  - The header comment is updated.
- **Tests**
  - `deliver-lib.test.mjs`: lookalike names in the listing, and a case for `live-check/` files and their lookalikes.
  - `deliver.test.mjs`, sandbox case 51: only `51-r1` is deleted; the dry run deletes nothing.
  - `deliver.test.mjs`, sandbox case 52: a held folder becomes a left item and the run exits 0. Off Windows, the case asserts the folder is still there; as root, it skips.
- **`REVIEW-POLICY.md` and the live-check skill (steps 0, 1, 4 and 5)**
  - Delivery deletes the evidence folder.
  - The fallback page is committed under `intents/<id>-<slug>/live-check/`, together with `review.md`.
  - Merging rule 1 accepts those files.
- **The deliver skill:** the left item.

## Resolutions

| # | Round-2 finding | Fix | Holds? |
| --- | --- | --- | --- |
| 1 | MEDIUM: step 5 said "Commit only `review.md`" | dc90e08: step 5 also commits the `live-check/` files, in one commit | Yes. It agrees with step 4, rule 1 and `deliver-lib.mjs:111`. P1 is killed. |
| 2 | LOW: case 52 off Windows | a416e6b: asserts the folder off Windows, and skips as root | Yes, by reading. The non-Windows branch can't run here. T2 shows the assertion is live. |
| 3 | LOW: the count in Progress | dc90e08: now 2058 | Yes. |

## Read before approving

- **`REVIEW-POLICY.md:155-158`** ("What it records"): deliver deletes the folder. Anything worth keeping is copied to `docs/live-check-examples/` first. The fallback page is committed under `intents/<id>-<slug>/live-check/`.
  - **Second reading: agrees.** "Outside the repo and never committed" is about the folder only, so the new sentence does not contradict it.
- **`REVIEW-POLICY.md:221-222`** (Merging rule 1): it also accepts a file under the intent's own `live-check/` folder.
  - **Second reading: agrees.** This matches `deliver-lib.mjs:100` and `:111`. The KonMari exception is unchanged.
- **`.claude/skills/live-check/SKILL.md:29-31`** (step 0): the later commits may include files under the intent's `live-check/` folder.
  - **Second reading: agrees.** This is the same set as rule 1 and `commitAccepted`.
- **`.claude/skills/live-check/SKILL.md:49-51`** (step 1, wrapped): delivery deletes the folder, and the fallback page is the exception.
  - **Second reading: agrees.** This agrees with step 4 and the policy.
- **`.claude/skills/live-check/SKILL.md:90-94`** (step 4): the fallback page goes in the repo under `intents/<id>-<slug>/live-check/`, at most 1280 px wide and about 3 MB, never in `../heraklios-wt/live-checks/`.
  - **Second reading: agrees,** with one LOW nit. "Commit it on the intent's branch" could read as a commit separate from step 5's single commit. That would still pass rule 1. It could say "it is committed with `review.md` in step 5". This is recorded as a nit, not a finding.
- **`.claude/skills/live-check/SKILL.md:105-108`** (step 5, new): commit `review.md` and, when step 4 wrote the fallback page, its `live-check/` files in one commit on the branch.
  - **Second reading: agrees.** This is exactly what rule 1 and `commitAccepted` accept.
- **`.claude/skills/deliver/SKILL.md:67-69`:** the same step deletes the `<id>-r*` evidence folders. One it cannot delete shows as "delete … by hand".
  - **Second reading: agrees.** This matches `deliver-evidence.mjs:32`.
- **Second reading, consistency:** steps 0, 1, 4 and 5 and rule 1 agree with each other. It also noted, and needs no action since the owner chose 3a: a fallback page committed to the repo is visible to anyone who can see the repo (public here). Step 4 already excludes prompt text and personal data.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass: the intent's scope plus 3a and 4a |
| 2 | Type check | ROUTE, 8 files / 168 lines, with the owner's reason above |
| 3 | Rulebook fidelity | not run: no game rule |
| 4 | Tests prove the rule | pass: every production-code mutant killed. T1 (the skip guard) cannot be killed by any test. |
| 5 | Boundary and conventions | pass |
| 6 | Numbers in prose | pass |
| 7 | Documentation | pass, with one LOW nit (second reading, step 4 wording) |
| 8 | Guardrails and hygiene | pass: lint 0 errors and 17 warnings, the cap unchanged, no dependency, UTF-8 |
| 9 | Repository footguns | not run |
| 10 | Architecture | pass |

## Type check

```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: ROUTE (intent 109, adjustment)
  route: Declared adjustment, but 8 files / 168 lines changed (limit 5 / 60). Route to fix or feature.
  note:  8 file(s), 168 line(s) changed outside intents/.
```

The reason is stated in the header, from the owner's decision "Keep, record reason".

## Findings

None needing rework or a decision.

Mutants, each run on the full suite and restored by copy:

| Mutant | Target | Result |
| --- | --- | --- |
| T1 | `deliver.test.mjs:257`, the skip guard flipped to `=== 'win32' \|\|` | survived: 0 failed, 3 skipped instead of 2. No test can kill it, since a skipped test cannot fail. Not a finding. |
| T2 | `deliver.test.mjs:275`, `.toBe(false)` | killed (case 52) |
| D4 | `deliver.mjs`, `ev.left` dropped from the join | killed (case 52) |
| D8 | `deliver-evidence.mjs`, the catch returns `false` | killed (case 52) |
| D9 | `deliver-evidence.mjs`, `gone = names` | killed (case 52) |
| P1 | `deliver-lib.mjs:111`, the prefix widened to `${intentDir}/` | killed (the `live-check/` acceptance case) |

Nits (no action required):
- the step 4 wording above;
- the frontmatter `version:` of the live-check and deliver skills was not bumped.

## Not checked

- The non-Windows branch of case 52 (this machine runs Windows).
- Why the Windows branch keeps `result.md` (seen on Node 24.11.0).
- A real `npm run deliver` against the real `../heraklios-wt/live-checks/`.
- An end-to-end deliver run with a later commit that adds `live-check/` files. Only `checkPreconditions` is tested.
- The merged result with `main`: `git merge-tree` is clean, but the merge was not run.
- The overlap with §110 (`commitAccepted`, rule 1, the skill steps, `deliver.mjs`): whichever merges second resolves the conflicts.
- `npm run e2e`: not needed. No path calls for it.

## Live check

Not needed: no rule-1 or rule-2 path. Sandbox cases 51 and 52 exercise the runtime behaviour.

## Verified myself vs. taken on trust

**Reviewer:**
- HEAD bfebc74; the branch is not pushed.
- `npm run verify`: 128 files, 2058 passed, 2 skipped, lint 17.
- `check:intent`: ROUTE, 8 files / 168 lines, matching `git diff --numstat`.
- The diff since 7ad72c1 and the scripts, policy and skills diff from `main`.
- 5 mutants: T1, T2, D4, D8 and P1. Its D8 (`gone = names`) is the coordinator's D9.
- UTF-8 is clean; `merge-tree` is clean; `git status --short` was clean.

**Coordinator, re-run:**
- `npm run verify`: 128 files, 2058 passed, 2 skipped; lint 0 errors and 17 warnings.
- `npm run check:intent`: ROUTE, 8 files / 168 lines.
- Mutants, each on the full `npx vitest run`, restored by copy in a `finally`:
  - T1 survived (2057 passed, 3 skipped);
  - T2, D4, D8 (the catch returns `false`), D9 (`gone = names`) and P1 were killed, 1 failed each.
- This matches the reviewer, allowing for the different D8 and D9 names.
- `git status --short` was clean.
- `npm run sdlc:scan -- --sample-due auto --exclude 109`: sampled: yes.

**Second reading:** a fresh reviewer, given only the intent and the hunks. Its answers are recorded under each hunk above.

**Taken on trust:**
- that §110 B14's prefix is the one the owner meant with 3a;
- round 2's results for the mutants not re-run this round (M3, M4a, M4b, P2, D1–D3, D5–D7), which the coordinator re-ran and saw killed in round 2.

# Round 2 (history)


verdict: rework
tier: reviewed
reviewed-commit: 7ad72c1
round: 2
sampled: yes
run: auto
live-check: not-needed
diff-read: not-needed

- **Tier: Reviewed.** The path table puts it there, because the change touches `REVIEW-POLICY.md` and `.claude/skills/live-check/SKILL.md`. Nothing lowers it.
- **ROUTE reason (owner decision):** `check:intent` reports ROUTE: 8 files and 157 lines changed outside `intents/`, against the adjustment limit of 5 and 60. The owner chose "Keep, record reason", so §109 stays an adjustment. The extra lines come from:
  - the sandbox test the owner chose (finding 4a);
  - the evidence I/O, split into `scripts/deliver-evidence.mjs` to keep `deliver.mjs` under 500 lines;
  - the `commitAccepted` rule that accepts the intent's `live-check/` files after the review (3a);
  - the `/deliver` skill note (finding 7).
- **Scope:** still the intent's, plus the two decisions. The one behaviour beyond the original outcome, accepting `live-check/` files after the review, was chosen with 3a and uses §110 B14's prefix.
- **Verdict: `rework`.** Two findings need rework (1 and 3), both in documentation. There is no code defect and no surviving mutant.
- **`sampled: yes`**, from `npm run sdlc:scan -- --sample-due auto --exclude 109`. It applies once a round attests or escalates.

## The change

- **`scripts/deliver-lib.mjs`**
  - `liveCheckFolders(id, names)` returns `[]` for an id that is not all digits, and otherwise matches `^<id>-r\d+$`. This covers the outcome and findings 1 and 5.
  - `commitAccepted` also accepts a commit after the review when every file it touches is the intent's `review.md`, `metadata.yml` or `konmari.md`, or sits under `<intentDir>/live-check/` (3a).
- **`scripts/deliver-evidence.mjs`** (new, 34 lines)
  - `evidenceFolders` lists `<parent of the repo>/heraklios-wt/live-checks` without the slug, directories only. A missing or non-folder `live-checks/` gives none.
  - `removeEvidence` deletes each folder with `rmSync`, recursively. A folder it cannot delete becomes a "delete … by hand" left item. This covers findings 6 and 7.
- **`scripts/deliver.mjs`** (479 lines)
  - `cleanup` calls `removeEvidence`, reports what it deleted and joins the left item.
  - `dryRun` reports what it would delete.
  - The header comment is updated.
- **`scripts/deliver-lib.test.mjs`:** the listing now includes `100-r1x`, `100-r2-old` and `'1.0'`, and there is a new case for `live-check/` files and their lookalikes.
- **`scripts/deliver.test.mjs`** has two sandbox cases (4a).
  - Case 51: only `51-r1` is deleted. `5-r1`, `510-r1` and a plain file `51-r2` stay. The dry-run text is checked, and the dry run deletes nothing.
  - Case 52: a held folder becomes "Left for you … by hand", and the run exits 0.
- **`REVIEW-POLICY.md`, the live-check skill (steps 0, 1 and 4) and the deliver skill:** deliver deletes the folder; the fallback page is committed under `intents/<id>-<slug>/live-check/`; rule 1 accepts those files.

## Resolutions

| # | Round-1 finding | Fix | Holds? |
| --- | --- | --- | --- |
| 1 | M3 survived | `100-r1x` and `100-r2-old` added to the listing | Yes. M3 is killed. |
| 2 | 0xA7 byte | Written as UTF-8 in `deliver-evidence.mjs` | Yes. All 8 files decode strictly. |
| 3 | The fallback page would be deleted (3a) | Skill steps 0, 1 and 4; the policy; `commitAccepted` | Partly. Step 5 still says "commit only `review.md`" (finding 1). The code holds: P1 and P2 are killed. |
| 4 | Untested glue (4a) | Sandbox cases 51 and 52 | Yes on Windows: D1–D9 are killed. The non-Windows branch of case 52 never ran (finding 2). |
| 5 | `'1.0'` was mapped to 10 | A digit guard and a `'1.0'` test | Yes. M4a and M4b are killed. |
| 6 | The parent depended on the slug | It is now built with a fixed dummy slug | Yes. D6 is killed. |
| 7 | Header, skill, ENOTDIR, plain files | Updated; `try` around the listing; `isDirectory()` filter | Yes. D7 is killed. |

## Read before approving

- **`REVIEW-POLICY.md:155-158`**: deliver deletes the folder, and the fallback page is committed under `intents/<id>-<slug>/live-check/`. **Second reading: agrees.** It separates the fallback page from the deleted folder, so "outside the repo and never committed" still holds.
- **`REVIEW-POLICY.md:221-222`**: Merging rule 1 also accepts a file under the intent's own `live-check/` folder. **Second reading: agrees.** It matches `deliver-lib.mjs:111` exactly, and is scoped to the intent (tests at `deliver-lib.test.mjs:56-62`).
- **`.claude/skills/live-check/SKILL.md`**, steps 0 (30-31), 1 (49) and 4 (87-92): the precondition, the brief and the fallback page in the repo, with screenshots at most 1280 px wide and about 3 MB. **Second reading: objection.** Each step is right on its own, but step 5 (line 103) still says "Commit only `review.md`", which contradicts step 4. This is the same as finding 1, and it is mechanical. Nits: line 49 is one unwrapped line, and the brief doesn't need the fallback note.
- **`.claude/skills/deliver/SKILL.md:67-69`**: the deletion and the "delete … by hand" left item. **Second reading: agrees.** It matches `deliver-evidence.mjs:32` and `deliver.test.mjs:272`.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass: the intent's scope plus 3a and 4a |
| 2 | Type check | ROUTE, with the owner's reason stated above |
| 3 | Rulebook fidelity | not run |
| 4 | Tests prove the rule | pass: 14 mutants, all killed |
| 5 | Boundary and conventions | pass |
| 6 | Numbers in prose | findings (1): finding 3 |
| 7 | Documentation | findings (1): finding 1 |
| 8 | Guardrails and hygiene | pass, with one LOW (finding 2). Lint shows 17 warnings with the cap unchanged; `deliver.mjs` is at 479 lines. |
| 9 | Repository footguns | not run |
| 10 | Architecture | pass |

## Type check

```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: ROUTE (intent 109, adjustment)
  route: Declared adjustment, but 8 files / 157 lines changed (limit 5 / 60). Route to fix or feature.
  note:  8 file(s), 157 line(s) changed outside intents/.
```

The reason is stated in the header, from the owner's decision "Keep, record reason".

## Findings

1. **MEDIUM. `.claude/skills/live-check/SKILL.md:104-106`.** Step 5 still says "Commit only `review.md` on the branch", while step 4 now commits the fallback page on the branch. A coordinator who follows step 5 would leave the page uncommitted. **Needs rework:** step 5 commits `review.md` and, when step 4 wrote the fallback page, the files under `intents/<id>-<slug>/live-check/`, in the same `§<id>: live check result` commit.
2. **LOW. `scripts/deliver.test.mjs:258-276`, the non-Windows branch of case 52.** `chmodSync(live, 0o555)` leaves `52-r1` itself writable, so on POSIX `result.md` may still be removed, and root ignores the mode. Worth a look: on non-Windows, assert `existsSync(stuck)`, and skip the test for root.
3. **LOW. The last Progress bullet in `intent.md`** says 2057 passed; the count is 2058. **Needs rework:** update it.

## Not checked

- The non-Windows branch of the stuck-folder test.
- Why the Windows branch keeps `result.md` (seen on Node 24.11.0).
- A real `npm run deliver` against the real `live-checks/`.
- An end-to-end deliver run whose commit after the review adds `live-check/` files. Only `checkPreconditions` is tested.
- The overlap with §110: the same areas conflict textually, and `deliver.mjs` could approach 500 lines after both. Not measured.
- `npm run e2e`: not needed.

## Live check

Not needed. No rule-1 or rule-2 path is touched, and the sandbox cases exercise the runtime behaviour.

## Verified myself vs. taken on trust

**Reviewer:**
- HEAD is 7ad72c1, and the branch is not pushed.
- `npm run verify`: exit 0, 128 files, 2058 passed, 2 skipped, lint 17.
- `check:intent`: ROUTE.
- 14 mutants, each on the full suite and restored by copy.
- A memory-pressure stop interrupted D6, leaving `scripts/deliver-evidence.mjs` mutated. It was restored from the pre-mutation copy and checked clean, then D6–D9 were re-run.
- Strict UTF-8 check on all 8 files.
- `git status --short` was clean at the end.

**Coordinator, re-run:**
- `npm run verify`: 128 files, 2058 passed, 2 skipped; lint 0 errors, 17 warnings.
- `npm run check:intent`: ROUTE, 8 files, 157 lines.
- Mutants, each on the full `npx vitest run`, restored by copy, with a `finally` restore. All were killed:

  | Mutants | Result |
  | --- | --- |
  | M3, M4a, M4b, P1, P2 | 1 failed each |
  | D1, D2, D6 | 2 failed each |
  | D3, D4, D5, D7, D8, D9 | 1 failed each |

- This matches the reviewer.
- `git status --short` was clean.

**Second reading:** a fresh reviewer, given only the intent and the hunk list. Its answers are recorded under each hunk.

**Taken on trust:** that §110 B14's text is the prefix the owner meant.

# Round 1 (history)


verdict: rework
tier: reviewed
reviewed-commit: 3e3292e
round: 1
sampled: yes
run: auto
live-check: not-needed
diff-read: not-needed

- **Tier: Reviewed, by the path table**: the diff touches `REVIEW-POLICY.md` and `.claude/skills/live-check/SKILL.md`, both Reviewed paths. The intent's assumption ("the REVIEW-POLICY change does not raise the tier") does not hold: only editing the policy file lowers a tier, and touching it raises this change's.
- **Verdict: `rework`**, with two "Needs decision:" findings (3, 4): the run stops for the owner.
- `sampled: yes`: `npm run sdlc:scan -- --sample-due auto --exclude 109`: "nth approved auto change = 42, every 3, sampled: yes" (applies if a later round attests or escalates).

## The change

- `scripts/deliver-lib.mjs` (+6): pure `liveCheckFolders(id, names)`, names matching `^<id>-r\d+$`. Intent outcome "folders an id owns are picked from a listing".
- `scripts/deliver-lib.test.mjs` (+10): the required test over a listing, ids 100, '10', 7; failed before the change (aff275c precedes ecddd53).
- `scripts/deliver.mjs` (+32/-4): `evidenceFolders` (`<dirname of the worktree path>/live-checks`, missing → []), `removeEvidence` (`rmSync` recursive; a folder that resists is a "delete … by hand" left item), `cleanup` (the `remove` step and `--cleanup`) reports "deleted live-check evidence …", the dry run adds "; would delete live-check evidence …". Outcome bullet 1.
- `REVIEW-POLICY.md` (+2), `.claude/skills/live-check/SKILL.md` (1 line): one sentence each. Outcome bullet 3.
- `metadata.yml`: `status: in-review`, `auto_round: 1`.

## Read before approving

- `REVIEW-POLICY.md:155-156`
  ```
  +  `npm run deliver` deletes the folder when the intent is delivered; anything
  +  worth keeping is copied into the repo first (as `docs/live-check-examples/`).
  ```
  Records the evidence folder's new lifecycle in "What it records". Accurate for the claude.ai page; incomplete for the local-HTML fallback (finding 3).
  - **second reading: agrees** (nit: could say only the delivered intent's `<id>-r*` folders are deleted).
- `.claude/skills/live-check/SKILL.md:48`
  ```
  -- the evidence folder;
  +- the evidence folder (`npm run deliver` deletes it on delivery: copy anything worth keeping into the repo first, as `docs/live-check-examples/`);
  ```
  Same sentence in step 1's brief list; step 4 (lines 86-87) still writes the fallback page into that folder (finding 3).
  - **second reading: objection**: step 4's fallback page is the approval record linked from `review.md` and would be deleted on delivery; "Needs decision:" (the same as finding 3, found independently).
- `scripts/deliver-lib.mjs:236-240`
  ```
  +export function liveCheckFolders(id, names) {
  +  const own = new RegExp(`^${String(id).replace(/\D/g, '')}-r\\d+$`);
  +  return names.filter((n) => own.test(n));
  +}
  ```
  The whole deletion selector; anchored both sides, digits required. The test pins neither the `$` anchor nor the `\D` strip (findings 1, 5).
  - **second reading: agrees** (optional hardening: return `[]` for an id with no digits; same as finding 5).

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | findings (1): finding 3; otherwise the scope matches "Exactly what changes" (5 files, 56 lines) |
| 2 | Type check | pass (adjustment, 5 files, 56 lines) |
| 3 | Rulebook fidelity | not run: no game rule |
| 4 | Tests prove the rule | findings (3): M3, M4 and D1–D6 survive |
| 5 | Boundary and conventions | pass: the decision in the pure lib, I/O in the script |
| 6 | Numbers in prose | pass ("about 40 lines" was an estimate; 56, within the cap) |
| 7 | Documentation | findings (1, LOW): finding 7 |
| 8 | Guardrails and hygiene | findings (1): finding 2; lint 0 errors / 17 warnings; no dependency; `deliver.mjs` 499 of 500 lines |
| 9 | Repository footguns | not run |
| 10 | Architecture | pass |

## Type check

```
> node scripts/check-intent.mjs
type-check: PASS (intent 109, adjustment)
  note:  5 file(s), 56 line(s) changed outside intents/.
```

## Findings

1. **MEDIUM** `scripts/deliver-lib.test.mjs:306` (target `deliver-lib.mjs:238`). M3 (drop `$`) survives: `100-r1x`, `100-r1-old` would be deleted for §100, against the constraint "matched by the `<id>-r<digits>` pattern; never anything else". **Needs rework:** add `'100-r1x'` and `'100-r2-old'` to the test's listing (expected stays `['100-r1', '100-r2']`).
2. **LOW** `scripts/deliver.mjs:318`. The new comment holds a raw 0xA7 byte (Latin-1 `§`); the blob is not valid UTF-8. **Needs rework:** write `§` as UTF-8; check with a UTF-8 decode of the file.
3. **MEDIUM** `.claude/skills/live-check/SKILL.md:86-87` vs `scripts/deliver.mjs:325-337`. With the artifacts server unavailable, the skill writes the evidence page as a local HTML file in the evidence folder and links it from `review.md`; delivery now deletes it, the approval record the intent says "is not touched", and the link dangles. **Needs decision:** (a) the fallback page is written into the intent folder in the repo and committed; (b) the skill copies it into the repo before delivery; (c) accept the loss and say so in the policy.
4. **MEDIUM** `scripts/deliver.mjs:319-337, 359-363, 385-389`. No test exercises the deletion glue; D1–D6 survive (no `removeEvidence` call, no `rmSync`, no report text, stuck folders dropped from "Left for you", no dry-run text, wrong parent). One `deliver.test.mjs` sandbox case (seed `live-checks/11-r1`, `1-r1`, `110-r1`; ship §11; only `11-r1` gone, the report says so, `--dry-run` deletes nothing) kills all six, but exceeds the adjustment's 5 files / 60 lines. **Needs decision:** (a) add the case and retype §109 as a fix; (b) accept the untested glue for this adjustment (the reviewer ran a copy in a sandbox: right folders only, junctions not followed).
5. **LOW** `scripts/deliver-lib.mjs:237`. `String(id).replace(/\D/g, '')` maps a non-digit id to another (`'1.0'` → `10-r1`); M4 survives. Unreachable today (`deliver.mjs:59` requires `^\d+$`). **Needs rework:** return `[]` when the id is not all digits, drop the `.replace`, test `liveCheckFolders('1.0', ['10-r1', '1.0-r1'])` is `[]`.
6. **LOW** `scripts/deliver.mjs:320`. The parent derives from the slug; a slug with `/` moves it. Bounded by the name pattern. Worth a look: build `<parent of root>/heraklios-wt/live-checks` without the slug.
7. **LOW** worth a look: `deliver.mjs:7-8` header; `.claude/skills/deliver/SKILL.md` does not mention the deletion or the new left item; `live-checks` as a file throws ENOTDIR after the push (the intent says it should not stop the run); a plain file `<id>-r<n>` is deleted too.

**Mutants** (reviewer, full suite each): killed M1 (drop `^`), M2 (`\d+`→`\d*`), M5 (`-r\d+`→`-\w+`), M6 (no filter); survived M3, M4, D1–D6.

## Not checked

- A folder that resists deletion on Windows (the `left` path never ran).
- A real `npm run deliver` against the real `live-checks/` (forbidden); the glue ran only as an extracted copy in a sandbox.
- `--cleanup` and the dry run end to end (read, not run).
- Whether the `.codex` live-checker should mention the deletion.

## Live check

Not needed: no rule-1 or rule-2 path; the runtime gap is reachable by a `deliver.test.mjs` sandbox test (finding 4).

## Verified myself vs. taken on trust

- **Reviewer:** HEAD 3e3292e; `npm run verify` exit 0 (128 files, 2055 passed, 2 skipped; lint 0 errors, 17 warnings); `check:intent` PASS, 5 files, 56 lines; 12 mutants on the full suite (backup/restore by copy, diff and syntax guards); encoding checked; sandbox run of the glue (missing folder, listing, junctions, slug, `'1.0'`, ENOTDIR); `git status --short` clean; branch not pushed.
- **Coordinator, re-run:** `npm run verify`: 128 files, 2055 passed, 2 skipped; lint 0 errors, 17 warnings. `npm run check:intent`: PASS, 5 files, 56 lines. Mutants (full suite each, restored by copy): **M3** survived, **M4** survived, **D1** survived, **D2** survived, **D4** survived, **D5** survived, **D6** survived; **D3** not applied (my pattern did not match the file's line endings; not counted). `git status --short` clean. All match the reviewer.
- **Second reading:** a fresh reviewer given only the intent and the three hunks; answers recorded under each hunk.
- **Taken on trust:** the size of the two old evidence folders; that they were deleted by hand.
