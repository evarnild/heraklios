<!-- generated-by: heraklios/intent@0.1.5 -->
# §101 — The README's dev-server address allows for a taken port

**Type:** adjustment
**Originator:** the owner (2026-12-12): "/intent fix for finding of 92".
**Source:** `intents/92-readme-start-instructions/review.md` → Findings, the LOW finding on `README.md:31`.

## Problem

Since §92, `README.md`'s "Running it" says to open `http://localhost:5173`
as a fixed address. The dev server doesn't always use that port. `vite.config.ts`
sets `server.port: 5173` without `strictPort`, so when 5173 is taken (another
checkout's dev server, for example), Vite moves to the next free port and
prints it. A reader who follows the README then opens the wrong page, perhaps
another checkout's game. §92's review found this:

> "Open http://localhost:5173" reads as fixed, but the dev server falls back
> like the preview does (`server.port: 5173`, no `strictPort`), so a reader
> with 5173 already taken gets 5174. The old text ("open the printed
> `localhost` URL") had no such gap, and the preview paragraph three lines
> below does cover it.

The two paragraphs are now inconsistent: the preview one says "or the next
free port if that one is taken", and the dev one doesn't.

## Outcome

- The README's dev-server step names `http://localhost:5173` and says that
  if 5173 is taken, the address `npm run dev` prints is the one to open, in
  the same style as the preview paragraph.
- Nothing else in the README changes.

## Constraints

- README only. No config change: making the port strict would change how
  the dev server behaves for everyone, which is beyond this finding.
- The wording matches Vite 8.3.4's behaviour, as §92's review measured it
  (the fallback loop in `node_modules/vite/dist/node/chunks/node.js:14697-14713`).

## Type-specific questions

### Adjustment
- **Exactly what changes:** one clause in `README.md`'s "Running it", at the
  `http://localhost:5173` sentence (about line 31 after §92).
- **Blast radius:** 1 file, 1-3 lines. No rule code.

## Assumptions I made

1. **Adjustment, not fix:** the owner said "fix", but nothing is broken.
   It is wording in one file, and the type rules put README wording under
   adjustment (`intents/README.md` → "Types").
2. §92's other nit (backticks around URLs, "below" in cross-references) is
   left out. It wasn't a finding, and the owner asked about the finding.
3. **No follows_up:** that key is for fix intents only.
