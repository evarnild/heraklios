<!-- generated-by: heraklios/intent@0.1.8 -->
# §132 — A command that shows how much of the code the unit tests run, by area

**Type:** feature
**Originator:** the owner: "can you measure the test coverage?", then "draft intent for coverage"
**Source:** a one-off measurement on `main` at 89ba2f2e, 2026-12-22 (below)

## Problem

Nobody can say how much of the code the unit tests run, or whether that is
going up or down. The project has 2,800 or so tests, but a number of tests says
nothing about what they reach. Answering the question once took a separate
copy, a package the project does not have, and hand-written summing.

That measurement gave, for the game's own unit tests:

| Area | Lines | Branches |
| --- | --- | --- |
| `src/engine` | 98.3% | 92.2% |
| `src/data` | 100% | 87.2% |
| `server` | 98.5% | 90.7% |
| `src/ui` | 45.1% | 51.2% |
| `src/map-editor` | 28.5% | 23.2% |
| `src/scenes` | 0% | 0% |
| all of these | 54.7% | 62.3% |

`scripts/*-lib.mjs` was at 99.4% of lines. The other scripts and `tools/` have
no fair figure: 23 of their test files were left out, and many of those start
the scripts as separate programs, which the measurement did not see.

The one total hides the useful fact: the rules are almost fully run by tests,
and the drawing code is not. A drop in `src/engine` would not show in it.

## Outcome

- `npm run coverage` prints line and branch coverage for each area above and
  for `scripts/`, and names the least covered files in `src/engine`,
  `src/data` and `server`.
- Someone can compare today's engine and server figures with earlier ones,
  without measuring an old commit again.
- The output says what it does not count (browser tests, and scripts started as
  separate programs), so a low figure is not read as "untested".

## Constraints

- **No target for the whole game**, and none for `src/scenes` or `src/ui`: they
  are "Phaser/DOM presentation" (`CLAUDE.md`, "Architecture"), checked by
  `npm run e2e` and live checks.
- **`npm run verify` stays as it is**: no coverage in it, and no slower.
- **A new dependency.** `docs/architecture.md` rule 14: "A new dependency needs
  a reason, is pinned and goes in the plan." Vitest's V8 coverage package must
  match the installed vitest version (5.0.3 today).
- **It is a heavy command** (`docs/runbook.md`: "one heavy command at a time").
  The one-off run used three parallel parts with one worker each: 64 s for the
  game's tests.
- A failing test makes the command fail; it never prints figures from a red run
  as if they were good.
- Raw reports are not committed, and vitest, eslint and the size budget do not
  pick them up.
- The summing is a pure function with its own tests, as for the other scripts.
- Out of scope: writing tests to raise a figure, and coverage from
  `npm run e2e`.

## Type-specific questions

### Feature
- **Users:** maintainers; the reviewer and `/grid`, if the spec says so.
- **Rulebook basis:** kit tooling — no rule.
- **Known simplification it removes:** none.
- **Open design questions:**
  1. Where do earlier figures live: a small committed file that the command
     updates on request (as `npm run size:baseline -- --write` does), a line in
     `docs/sdlc-grid.md`, or both?
  2. When engine or server coverage drops, does the command only show it, or
     does something warn or fail? If so, from what size of drop?
  3. Who runs it, and when: by hand, at each `/grid`, or in `/review`?
  4. Do `scripts/` and `tools/` count the programs their tests start, or are
     those files shown as "not measured"?

## Assumptions I made

- **A feature, not an adjustment:** it adds a dependency, a script with tests
  and a record to follow, more than 60 lines, with choices for the spec.
- "Watch the engine and server figures" means show and compare, not block a
  merge. Question 2 can change that.
- `src/data` is watched with the engine, since both hold rules.
- Line and branch coverage are enough; function coverage is left out.
- No blockers: it touches none of the files the open intents depend on, apart
  from one line each in `package.json` and the command lists.
