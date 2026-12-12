<!-- generated-by: heraklios/intent@0.1.5 -->
# §95 — The production build stops warning about a chunk over 500 kB

**Type:** adjustment
**Originator:** the owner (2026-12-12): "I get this warnining when I run the game: (!) Some chunks are larger than 500 kB after minification."
**Source:** none

## Problem

Every production build (`npm run build`, so also `npm run verify`, and the
`npm run build` a stable copy needs before `npm run preview`) ends with:

```
(!) Some chunks are larger than 500 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

It reads like something is wrong, but nothing is. Measured on `main`
(`11befe4`, Vite 8.3.4, `npx vite build` to a scratch folder):

| chunk | minified | gzip |
| --- | --- | --- |
| `assets/main-*.js` (the game) | 1,423.47 kB | 385.72 kB |
| `assets/hexRender-*.js` (shared) | 28.81 kB | 5.70 kB |
| `assets/mapEditor-*.js` | 10.06 kB | 4.28 kB |

Most of `main` is Phaser: `node_modules/phaser/dist/phaser.min.js` (3.90.0)
is 1,196,122 bytes on its own, more than twice the 500 kB limit. No amount
of splitting our own code gets a chunk under 500 kB while Phaser sits in one
piece. The game is served from localhost (the save API refuses any other
`Host`, `README.md` "Saving and loading"), so download size has no cost
worth the warning. A warning that is always there trains everyone to ignore
build output, including a warning that matters.

## Outcome

- `npm run build` prints no "Some chunks are larger than 500 kB" warning.
- The limit chosen is written in `vite.config.ts` with a comment that says
  why (Phaser's size, the measured chunk) and what would trip it (the game
  growing well past today's size).
- `npm run verify` and `npm run e2e` stay green. The game and the map editor
  load and play as before.

## Constraints

- Config only: no source or rule change, no new dependency, no Phaser
  custom build.
- Numbers in the comment and the README are reproducible from a `vite
  build` (`REVIEW-POLICY.md` pass 6).
- `vite.config.ts` is touched, so a live check is owed (`REVIEW-POLICY.md`
  → "Live checks", rule 1): the owner runs `npm run build` and `npm run
  preview`, and starts a game and the map editor.
- §94 also edits `vite.config.ts` (its import on line 2). Whichever merges
  second rebases; the two changes don't overlap.

## Type-specific questions

### Adjustment
- **Exactly what changes:** in `vite.config.ts`'s `build` block, one of:
  1. **Raise the limit (recommended):** `chunkSizeWarningLimit` set just
     above today's main chunk (for example 1600 kB), with the comment above.
  2. **Split Phaser into its own chunk and raise the limit:** a vendor chunk
     for `phaser` (about 1,200 kB) and the game's own code separately.
     The browser could cache Phaser across rebuilds, but that gains nothing
     on localhost, and the limit still has to go above 1,200 kB.

  Option 1 unless the owner prefers 2.
- **Blast radius:** 1 file (`vite.config.ts`, about 5 lines). Possibly
  `README.md` (one line), if the build output is described there. No rule
  code.

## Assumptions I made

1. **"When I run the game"** means the build step (`npm run build`, or
   `npm run build` before `npm run preview` in the stable copy). `npm run
   dev` doesn't bundle and never prints this warning.
2. **Adjustment, not fix:** nothing is broken. The output is a size notice,
   and the change is one config value.
3. **Raise rather than split by default:** splitting can't get under 500 kB
   with Phaser whole, and the game is localhost-only, so caching or load
   time is no reason to split.
4. **The limit sits above today's size with some headroom** (about 1600 kB
   against 1,423 kB), so it fires again only if the bundle grows a lot. The
   exact number is the implementer's, with the measured size beside it.
5. **Out of scope:** the `configLoader: 'native'` warnings (§94), and
   moving `build.rollupOptions` to Vite 8's `rolldownOptions` name, which
   neither warning asks for.
