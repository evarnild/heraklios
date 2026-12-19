<!-- generated-by: heraklios/intent@0.1.5 -->
# §109 — Delivering an intent deletes its live-check evidence folders

**Type:** adjustment
**Originator:** the owner, after §106's delivery: "are you cleaning the live checked artefacts when the intent is delivered"
**Source:** none (conversation, 2026-12-19)

## Problem

Every agent live check (§104) leaves an evidence folder
`../heraklios-wt/live-checks/<id>-r<round>/` beside the worktrees: screenshots,
recordings, the agent's scratch script, `result.md`, a server log and an empty
saves folder (13 to 22 MB each). `npm run deliver` removes the worktree and the
branch but never this folder, and no skill says to, so the folders pile up after
every live-checked delivery. The two that existed (`100-r1`, `106-r2`) were
deleted by hand on 2026-12-19, after the text files `docs/runbook.md` section 7
cites were copied to `docs/live-check-examples/` and committed.

## Outcome

- `npm run deliver -- <id>`'s `remove` step also deletes every
  `../heraklios-wt/live-checks/<id>-r*` folder of that intent (and only that
  intent's: `<id>-r` exactly, so §10's folders are not §100's), and says so in
  its report line; a dry run lists them as "would". A folder it cannot delete
  is reported as left for the owner, like a held worktree, and does not stop the run.
- The private evidence page on claude.ai is not touched: it is the record of the
  owner's approval, linked from `review.md`.
- `REVIEW-POLICY.md` ("What it records") and `.claude/skills/live-check/SKILL.md`
  (step 1, the evidence folder) say the folder is deleted on delivery and that
  anything worth keeping is copied into the repo first (as
  `docs/live-check-examples/` was).
- A test in `scripts/deliver-lib.test.mjs` fails before and passes after: the
  folders an id owns are picked from a listing (`100-r1`, `100-r2` for 100; not
  `10-r1`, `1000-r1`, `100-notes`).

## Constraints

- Only folders under `../heraklios-wt/live-checks/`, matched by the
  `<id>-r<digits>` pattern; never anything else, never a path outside that folder.
- An undelivered intent's folder stays (a rework round may reuse it).
- No `.codex/` file names the evidence folder today (checked 2026-12-19), so none changes.

## Type-specific questions

### Adjustment
- **Exactly what changes:** a pure `liveCheckFolders(id, names)` in
  `scripts/deliver-lib.mjs` with its test; `scripts/deliver.mjs`'s `cleanup`
  deletes what it returns (`rmSync`, recursive) and adds it to the report; one
  sentence each in `REVIEW-POLICY.md` and the live-check skill.
- **Blast radius:** `scripts/deliver-lib.mjs`, `scripts/deliver-lib.test.mjs`,
  `scripts/deliver.mjs`, `REVIEW-POLICY.md`, `.claude/skills/live-check/SKILL.md`
  (5 files, about 40 lines).

## Assumptions I made

- Deleting on delivery (not on `spawn --remove` or by a separate command) is what
  the owner wants: delivery is the point after which the evidence is no longer needed.
- `deliver --cleanup` (the re-run after a held worktree) also deletes the folders.
- The REVIEW-POLICY change does not raise the tier: it is one sentence, no rule.

## Progress

- 2026-12-19, rework round 1 (commits 4b1f139, c8f8be7 and this one). There is no `plan.md` for this adjustment, so the entry is here.
  - Finding 1: `'100-r1x'`, `'100-r2-old'` added to the listing; M3 killed.
  - Finding 2: the `§` comment moved with the evidence code into the new `scripts/deliver-evidence.mjs` (UTF-8, every touched file decodes strictly).
  - Finding 3 (3a), on the coordinator's instruction: `commitAccepted` also accepts a commit whose every file is the intent's `review.md`, `metadata.yml`, `konmari.md` or under `${intentDir}/live-check/` (the §110 B14 line). Test: page.html accepted; `live-checkX/`, another intent's `live-check/`, `plan.md`, `src/live-check/` refused. Mutants widen-to-`${intentDir}/` and match-in-any-folder both killed (deliver-lib.test.mjs run). Live-check skill (steps 0, 1, 4) and REVIEW-POLICY (evidence bullet, Merging rule 1) updated: the fallback page goes to `intents/<id>-<slug>/live-check/`, 1280 px, about 3 MB, committed and linked from review.md.
  - Finding 4 (4a): two sandbox cases in `deliver.test.mjs` (ids 51 and 52, since 11 is taken): only `51-r1` deleted, `5-r1`, `510-r1` and the plain file `51-r2` stay, report and dry-run texts asserted; a held folder (Windows: a process with that cwd; elsewhere: a read-only parent) is "Left for you ... by hand". D1-D6 all killed (D4 needed the second case).
  - Finding 5: non-digit id returns `[]`; `'1.0'` test; M4 killed.
  - Findings 6, 7: the parent is built without the slug; a missing or non-folder `live-checks` gives none; directories only; header comment and `.claude/skills/deliver/SKILL.md` updated. The evidence I/O moved to `scripts/deliver-evidence.mjs` so `deliver.mjs` is 479 lines.
  - Tests: 128 files, 2058 passed, 2 skipped; lint 0 errors, 17 warnings, cap unchanged.
- 2026-12-19, rework round 2: live-check skill step 5 commits `review.md` and the `live-check/` files together, step 1's long line wrapped; the round-1 count corrected to 2058 passed; case 52 asserts the folder (not the file) off Windows and skips as root.
