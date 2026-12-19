<!-- generated-by: heraklios/intent@0.1.5 -->
# §113 — Delivery copes with main moving on the other computer, and the shared counts stay right

**Type:** feature
**Originator:** the owner (see §110)
**Source:** split from the first draft of §110 (owner: "Should we already create the sub intents? if yes, create all of them now", 2026-12-19)

## Problem

`npm run deliver` merges locally and pushes `main`. When the other computer has
delivered first it stops ("origin/main has commits that main lacks") and leaves
the person to bring `main` up to date, rebase the intent branch and re-run by
hand. Nothing sends the "main moved, rebase" notice when the move came from the
other computer. And some numbers are shared through `main` but spent locally:
sampling ("every third approved auto change", `sdlc:scan --sample-due`), the lint
warning cap in `package.json` and `scripts/size-baseline.json`; two people can
each spend the same slack or each count the same sampling slot. `OVERVIEW.md` and
`docs/sdlc-grid.md` are edited by both and conflict.

## Outcome

- `deliver` fetches, fast-forwards the local `main` when it can, and, when the
  intent branch is behind, either rebases it itself (spec decides) or stops with
  the exact commands; it re-runs `check:intent` and `verify` on the result before
  merging, as today.
- `npm run sessions` (and the orchestrator) show when `origin/main` has moved and
  which local branches are behind it.
- `sampled:` is computed from the fetched `main`, so the two computers agree; the
  lint cap and size baseline can only go down, and a delivery that finds them
  changed on `main` re-checks against the new values.
- `OVERVIEW.md` and the grid stop conflicting (generated, or one owner; spec decides).

## Constraints

- Never a forced push; never a rewritten `main`.
- A red `verify` after merging is still reported, not undone.

## Type-specific questions

### Feature
- **Users:** both co-owners delivering.
- **Rulebook basis:** digital-only.
- **Known simplification it removes:** none.
- **Decided with the owner (2026-12-19), for the whole §110–§113 set:**
  co-owners (either may record any gate and deliver; each intent names its
  holder, who approves its gates by default, the other on request); intent
  branches are pushed to GitHub while in progress; drafting an intent claims its
  id by committing and pushing its folder to `main` at once.
- **Open design questions (for the spec):**
  - Whether `deliver` may rebase an intent branch itself (today no agent rebases).
  - Whether a review stays valid after a rebase onto a moved `main` (`reviewed-commit` and `REVIEW-POLICY.md` → "Merging" rule 1).
  - The sampling counter's source of truth.
  - `OVERVIEW.md` and the grid.

## Assumptions I made

- Deliveries are rare enough that "fetch, fast-forward, retry" covers most races.
