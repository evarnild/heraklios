<!-- generated-by: heraklios/review@0.3.0 -->
# §109 review: Delivering an intent deletes its live-check evidence folders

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
