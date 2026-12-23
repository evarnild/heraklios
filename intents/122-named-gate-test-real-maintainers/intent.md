<!-- generated-by: heraklios/intent@0.1.5 -->
# §122 — The named-gate test checks real metadata against the real maintainers list

**Type:** adjustment
**Originator:** the §111 implementer found it, and the coordinator confirmed it on `main` (2026-12-21)
**Source:** none (found while draining §111–§113)

## Problem

`npm run verify` is red on `main` at df0a661. The failing test is `scripts/intent-check-named.test.mjs` > "existing metadata still passes (B5)" > "every intents/*/metadata.yml gate and auto_authorized stays well-formed":

```
AssertionError: 111-intent-ids-claimed-on-main auto_authorized: expected 'malformed' not to be 'malformed'
```

The test reads every real `intents/*/metadata.yml`, but it parses the gates against the fixture maintainer list it builds for the other tests (`eric … desk,laptop`, `:9`), not against the repository's `maintainers.yml`. So any real record that names a real computer fails it, such as `auto_authorized: 2026-12-21T13:55Z by-agent eric@new-lenovo` (written by `/drain` under §110's rules). The records are right and the test is wrong. Nothing hit this before because no real record named a person until §110 merged.

While it is red:
- every `npm run deliver` stops at "verify on main";
- every branch cut from `main` since 0c86118 (§111, §112, §113) fails `verify` on this test.

## Outcome

- That one test parses each real `metadata.yml` against `parseMaintainers(<the repository's maintainers.yml>)`.
- The other tests in the file keep their fixture list.
- `npm run verify` is green on `main`.
- A malformed real record still fails the test (for example an unknown computer, or a time without `Z`).

## Constraints

- No other test or code changes.
- `maintainers.yml` is read from the repository root, the way the test already reads `intents/`.

## Type-specific questions

### Adjustment
- **Exactly what changes:** in `scripts/intent-check-named.test.mjs`'s "existing metadata still passes (B5)" block, `people` comes from `parseMaintainers(readFileSync('maintainers.yml', 'utf8'))` instead of the fixture.
- **Blast radius:** 1 file, about 3 lines, test only, no rule code.

## Assumptions I made

- The §111 branch's identical edit is dropped there (or becomes a no-op on rebase) once this merges. The §111 implementer made it outside its plan.
- This is an adjustment, not a fix: it is test-only and well inside the adjustment limits. Since `follows_up:` is for fixes only, §110 is in `links:`.
