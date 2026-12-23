<!-- generated-by: heraklios/review@0.3.0 -->
# §122 review: the named-gate test checks real metadata against the real maintainers list

verdict: attest
tier: attested
reviewed-commit: 686b1c7
round: 1
sampled: yes
run: auto
live-check: not-needed
diff-read: not-needed

- The change is test-only: `scripts/intent-check-named.test.mjs`, +7/−1. It is within the adjustment limits.
- Every outcome bullet holds:
  - the B5 check parses real metadata against the real `maintainers.yml`;
  - the file's other tests keep their fixture list;
  - a new test shows an unknown computer, and a time without `Z`, are still malformed against the real list.
- `verify` is green again: this test is the one that was red on `main`.
- **`sampled: yes`.** The reviewer wrote `no`, but `npm run sdlc:scan -- --sample-due auto --exclude 122` printed "nth approved auto change = 51, every 3, sampled: yes". The scan decides, so a full read after the merge is due.

## The change

- **`scripts/intent-check-named.test.mjs`:**
  - `realPeople = parseMaintainers(readFileSync('maintainers.yml', 'utf8')).people`, used by the "every intents/*/metadata.yml gate and auto_authorized stays well-formed" loop;
  - the new test "a made-up computer or a time without Z is still malformed against the real list".
- **`intents/122-…/metadata.yml`:** status and round only.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent match | pass; within the adjustment limits |
| 2 | Tests prove the rule | pass (mutants below) |
| 3 | Numbers in prose | pass |
| 4 | Boundary | pass: test only |
| 5 | Docs | n/a |
| 6 | `main` and push | pass |

## Type check

```
type-check: PASS (intent 122, adjustment)
  note:  1 file(s), 8 line(s) changed outside intents/.
```

## Findings

None needing rework or a decision.

- **LOW, an observation:** the "time without Z" assertion would fail under any list. The existing `rejects %s` cases already cover the format. It is harmless, and it follows outcome bullet 4 literally.

## Mutants

| Mutant | Target | Result | Killed by |
| --- | --- | --- | --- |
| M1 | the B5 loop back to the fixture `people` (`:98`) | killed | the B5 loop (§111's `auto_authorized`) |
| M2 | `intent-check-lib.mjs:112`, `parseGate` accepts any computer | killed | "a made-up computer or a time without Z…", among 9 failures |
| M3 | `realPeople = null` (`:85`) | killed | the new test |
| M4 | `realPeople = people`, the fixture (`:85`) | killed | the B5 loop |

## Not checked

- e2e: not called for (scripts only).

## Live check

Not needed. No path in the diff owes one, and the change is test only.

## Verified myself vs. taken on trust

**The reviewer verified**, at 686b1c7:
- the B5 loop on `main`'s file: 1 failed and 17 passed; with the change, 19 passed;
- M1-M4;
- `npm run verify`: 150 files, 2326 passed and 2 skipped, lint 17;
- `check:intent`: PASS.

**Coordinator, re-run:**
- `npm run verify` at 686b1c7: 150 files, 2326 passed and 2 skipped (2328), lint 0 errors and 17 warnings. This matches.
- `npm run check:intent`: PASS, 1 file and 8 lines. This matches.
- `main`'s version of the test file, run in this worktree: 1 failed and 17 passed (18). This matches the reviewer's "before" result.
- Restored by copy; `git status --short` clean.
- No surviving mutants, and none claimed by a rework.

**Taken on trust:** that the `maintainers.yml` entry itself is right.

---
