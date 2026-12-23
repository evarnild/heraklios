# Live check, §128, round 3

Commit checked: `5e49e8b2a234670f3f1d7cfaf0a4b4bfaa70d3ef` (worktree clean before and after). Date: 2026-12-23, 02:47Z to 02:55Z.
`<wt>` = `<worktrees>/128-skip-redundant-coordinator-verify`, `<main>` = `<home>/src/heraklios`.

| Step | Tag | Did | Saw | Result | Files |
| --- | --- | --- | --- | --- | --- |
| 1 | agent | In `<wt>`, clean: `npm run verify`, then `npm run verify:covered -- --commit $(git rev-parse HEAD)` | verify exit 0: `Test Files 182 passed (182)`, `Tests 2941 passed \| 2 skipped (2943)`, `17 problems (0 errors, 17 warnings)`. Then `covered: 5e49e8b tree 998031e, green, 182 files, 2943 tests, 17 warnings, 2026-12-23T02:50:50Z`, exit 0. The three counts are equal (T is vitest's total in brackets, with the 2 skipped). | pass | `step-01-verify.txt`, `step-01-covered.txt` |
| 2 | agent | `npm run verify:covered -- --commit HEAD~1` | `not covered: --commit HEAD~1 is not HEAD 5e49e8b`, exit 3 | pass | `step-02-covered-head1.txt` |
| 3 | agent | Saved `dice.ts`; started the LIVE mutant from the script; after 12 s listed 21 descendants, hard-killed the command, then stopped by id those still there; `npm run sessions -- --no-fetch` | The file still held `rng() * 7`, and the record and backup were there. §128 row: `mutant` in the `dirty` column. Under the table: `§128: mutant LIVE in src/engine/dice.ts since 2026-12-23T02:51:48.320Z; npm run mutant -- --restore in <wt>` | pass | `step-03-kill.txt`, `step-03-mutant-output.txt`, `step-03-sessions.txt`, `step-03-dice.ts.saved` |
| 4 | agent | From `<main>`: `node <wt>/scripts/deliver.mjs 128 --dry-run` | `WOULD STOP start  mutant LIVE is left in src/engine/dice.ts (<wt>). Restore it there with ..., then run again.` Exit 0. Same before and after: `main`, `origin/main`, the branch and its origin copy, both `git status --short`, the worktree list, `dice.ts`. | pass | `step-04-deliver-dry-run.txt`, `step-04-before-after.txt` |
| 5 | agent | `npm run verify` in `<wt>` | `verify refused: mutant LIVE is left in src/engine/dice.ts. Restore it first: npm run mutant -- --restore`, exit 1 after 0.4 s; no build, lint or test line; no verify record written | pass | `step-05-verify-refused.txt` |
| 6 | agent | `npm run mutant -- --restore`, `npm run mutant -- --status`, `git status --short` | `mutant LIVE in src/engine/dice.ts restored` (exit 0), `no mutant` (exit 0), empty status, file equal to the saved copy byte for byte (691 bytes), record and backup gone | pass | `step-06a-restore.txt`, `step-06b-status.txt`, `step-06c-file.txt` |
| 7 | agent | The ARG mutant, with `MSYS_NO_PATHCONV=1` | `ARG: applied in src/engine/dice.ts: >>>// Every die in the game<<< in place of >>>Every die in the game<<<` (both slashes), `ARG: survived, 182 files, 2943 tests` (step 1's counts), exit 3, empty status, file equal to its saved copy, `no mutant` | pass | `step-07-mutant-arg.txt`, `step-07-dice.ts.saved` |

The command's own `--restore` did the restore in step 6; the script's fallback found nothing to do (`cleanup.txt`).

## Seen outside the steps

- Step 4's output also has a second stop: `WOULD STOP preconditions check-intent: npm run check:intent reports FAIL for the branch.` Run by itself on the clean worktree afterwards, `check:intent` fails with one error, `A live check is owed and not recorded` (`extra-check-intent.txt`). So it is the missing `live_checked` gate, not the mutant.
- The hard kill of step 3 left 7 folders made by the tests it interrupted in the user's temp folder (`h123d-…`, `h123-…`, `h112-hold-…`, `h111-claim-…`, `h113-sync-…`, `h46-ship-…`, and one with a random name, probably vitest's). The folders are matched by their time only. Not deleted.
- 21 descendants were listed, not about a dozen. 9 of those were still there to stop by id, plus 2 that had started since; the rest (short git processes and their parents) ended by themselves. None was running at the end.
- The raw output files hold local paths and the holder's handle, as the commands print them. Redact them before publishing.

## Run it again

Steps 2 to 6 in one run (under a minute; the worktree must be clean; step 1 need not be repeated while its record is there):

    node steps-02-06.mjs <wt> <main> <output folder>

Exit 0: all pass. 1: a step failed. 2: refused to start (worktree not clean, or a mutant already there). It restores the file in every case, also after a failed step or Ctrl+C; only a hard kill of the script itself would leave the mutant (then `npm run mutant -- --restore`). The failure and Ctrl+C paths were not exercised.
Steps 1 and 7 (about 3 minutes each): `bash step-01.sh <wt> <output folder>`, `bash step-07.sh <wt> <output folder>`.
