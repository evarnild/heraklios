<!-- generated-by: heraklios/konmari@0.1.3 -->
# §131 KonMari record

outcome: nothing to tidy
base: 84eeb155

## Tidied
- none

## Looked at and left
- `root`, `read` and `flat` at the top of `scripts/instruction-refs-docs.test.mjs`: the same three lines as in `scripts/mutant-rules-docs.test.mjs`. Sharing them for two files needs a new module and two imports to save three one-line helpers; it is worth doing for all the doc tests or not at all. See below.
- `flat(read(...))` repeated in the tests: `read` alone is needed where a pattern is anchored to a line, so the two stay separate.
- Point 2's split of the runbook at headings beside `section` in `mutant-rules-docs.test.mjs`: not the same. That one takes a known heading; this one looks for every section that holds the command.
- Point 6's test beside `bareNeverPush` in `push-rules-docs.test.mjs`: one reads an agent's `description:` line, the other whole files. The plan says why the pattern was not widened.
- The two comments in `src/engine/agent.ts` that both say how a computer seat and a human seat are driven: each belongs to its own interface, and the plan asks for the text.
- The label in `scripts/deliver-lib.mjs`: no copy of the old text is left in the scripts, tools, docs, skills or agents.
- The instruction texts: read line by line in two reviews; not reworded.
- No dead code, unused import or unused helper; ESLint is clean on the four changed code files.

## Proposed refactor intents
- One shared helper module for the seven `scripts/*-docs.test.mjs` files: six define their own `read`, five their own whitespace `flat`, and three read relative to the current folder instead of the repo root. Do it once §116, §126 and §129 have merged, in case they change the same tests.
