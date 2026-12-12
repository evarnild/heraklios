<!-- generated-by: heraklios/intent@0.1.5 -->
# §92 — The README says plainly how to start and play the game

**Type:** adjustment
**Originator:** the owner, reading the README: "the readme is not saying how to start the game as far as I can see"
**Source:** none

## Problem

A reader looking for how to start the game didn't find it. `README.md`
does have a `## Running it` section (lines 21-28), but it comes after the
license, and it mixes the player's two commands in with developer commands
(`npm test`, `verify`, a long `e2e` passage). It says only:

> ```
> npm install
> npm run dev
> ```
> Then open the printed `localhost` URL in a browser. 2-4 players share one
> screen/machine, taking turns.

It leaves out:
- what has to be installed first (Node.js and npm; the version is stated nowhere: `package.json` has no `engines`, the repo has no `.nvmrc`);
- the address (`vite.config.ts:9`, `port: 5173`, so `http://localhost:5173`);
- the stable way to play: `npm run build` then `npm run preview`, which `README.md:198-199` mentions only in passing, under saving ("`npm run preview` (the stable copy)");
- what you see first and where to go next: the Menu, then "## How to play".

## Outcome

- In the README, before "## How to play", a reader with no other context finds the prerequisite, the commands, the address `http://localhost:5173` and what the first screen is, and can start a game without reading anything else.
- The README says how to play from a production build (`npm run build`, `npm run preview`), what the preview's address is, and that saving works there too.
- Developer commands (`npm test`, `verify`, `e2e`) are still documented, separate from the player's steps.

## Constraints

- README only; no rule, code or config change. Adding `engines` to `package.json` is out of scope (see assumption 3).
- Every number stated is reproducible (`REVIEW-POLICY.md` pass 6): the dev port from `vite.config.ts`, the preview port from running `npm run preview`.
- Keep the README's existing style; this is not a rewrite of the other sections.

## Type-specific questions

### Adjustment
- **Exactly what changes:** `README.md`'s `## Running it`: a short "Prerequisites" line (Node.js with npm; the version the project is known to work on), the two commands, the address, "the Menu opens; see How to play", a "Play from a build" pair (`npm run build`, `npm run preview`, its address), and then the developer commands under their own sub-heading. Possibly moving `## Running it` above `## License and credits`.
- **Blast radius:** 1 file (`README.md`), about 20-30 lines changed; no rule code.

## Assumptions I made

1. **Adjustment, not feature:** wording in one file, well under 5 files and 60 lines.
2. **The Node version to state** is the one in use here (v22.18.0), worded as "tested with Node 22", not as a minimum, because no minimum has been measured.
3. **No `engines` field and no `.nvmrc`:** a config change goes beyond "the README doesn't say". It would be its own adjustment if wanted.
4. **The preview port** is Vite's default (4173) unless `vite.config.ts` sets one; the implementer confirms it by running `npm run preview`, not from memory.
5. **Moving the section above the license** is left to the implementer's judgement; the outcome only requires the start steps to come before "How to play".
6. The `heraklios-stable` checkout (the owner's own stable copy) is a local setup, not something a reader of the README has, so it stays out.
