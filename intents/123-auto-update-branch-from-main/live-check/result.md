# Live check §123, round 4

result: pass pending owner

- Commit checked: 8b68c0f (`feat/123-auto-update-branch-from-main`; worktree HEAD verified, `git status --short` clean before and after)
- Date: 2026-12-22
- Where: disposable clone `<home>/AppData/Local/Temp/lc123/repo` (cloned `--no-local` from the worktree, `main` at 8b68c0f, push URL set to `DISABLED` first, then to a local bare `<home>/AppData/Local/Temp/lc123/origin.git`; never GitHub). Clone identity: fake email `live-check@example.invalid`, `heraklios.computer lc-box`, a `lc` line added to the clone's `maintainers.yml`, so `npm run whoami` = `lc@lc-box`. Fixture intents 901 (A), 902 (B), 903 (C, the "fresh behind branch" of step 2), type adjustment, holder `lc@lc-box`, worktrees under `.../lc123/heraklios-wt/`. Commands: `setup-commands.sh`.
- No `npm ci` in the clone's main checkout (the scripts ran without it); the only `npm ci` runs were the ones `update-branch` did itself in worktrees A and C.
- No dev server, no browser, no Claude session; no process left running.

| step | tag | did | saw | result | files |
|---|---|---|---|---|---|
| 1 | agent | Commit on A (a0b88d3); main moved by 12b6686 (package.json + package-lock.json version 0.1.0 -> 0.1.1); from the clone's main checkout `HERAKLIOS_UPDATE_VERIFY='node -e "console.log(\"verify stand-in ok\")"' npm run update-branch -- 901` (verify replaced by a passing stand-in, to keep it light; the step's expectations do not involve verify) | `update-branch: §901 updated a0b88d3..a6f0f08 (main 12b6686, +1 commits from main)`, exit 0, 13 s. Tip a6f0f08 has two parents `a0b88d3 12b6686` (first = old tip), subject `§901: update from main (12b6686)`; a0b88d3 still an ancestor. Real `npm ci`: worktree had no `node_modules` before; after, 202 entries, `node_modules/.package-lock.json` written 14:03:41 with `"version": "0.1.1"`, `npm ls --depth=0` exit 0. Worktree status clean. `npm run sessions`: `§901 ... +2/-0 ↑2`, and §901 gone from `Behind main (rebase before review): §902 (-1), §903 (-1)` | pass | step-01-sessions-before.txt, step-01-update.txt, step-01-after.txt |
| 2 | agent | C (b58cd25, no `node_modules`) behind main's lock change 12b6686; `HERAKLIOS_UPDATE_VERIFY='node -e "process.exit(1)"' npm run update-branch -- 903` | `update-branch: §903 red: verify failed on the merged tree`, exit 5. Branch tip and worktree HEAD still b58cd25; `git status --porcelain` empty; no `MERGE_HEAD` (path `.git/worktrees/903-lc-c/MERGE_HEAD` absent); worktree lock back at `0.1.0`, `node_modules/.package-lock.json` at `0.1.0` (the `npm ci` after the abort ran); `npm ls --depth=0` exit 0 | pass | step-02-red.txt |
| 3 | agent | B changed `lc-shared.txt`; main changed the same line (b14cd47); `npm run update-branch -- 902 --check`; refs listed before/after; `node scripts/inbox.mjs --no-fetch`; `node scripts/sessions.mjs --no-fetch` | `update-branch: §902 would conflict: lc-shared.txt`, exit 4; `refs/heads` identical before and after, B worktree clean. Inbox: `§902  Live-check test intent 902` / `stop:  behind main by 2; conflict in lc-shared.txt` / `say:   rebase 902`. Sessions' Behind line beside it: `Behind main (rebase before review): §901 (-1), §902 (-2), §903 (-2)` (no conflict mention; B's row `+1/-2`) | pass | step-03-conflict.txt, refs-before.txt, refs-after.txt |
| 4 | owner only — interactive coordinator session in auto mode, its permission check, a push to a local bare origin | not attempted | | not done (owner only) | |

Side observations (not judged, for the owner):
- The inbox lists each fixture intent twice: once as `no run yet` / `say /drain or /auto <id>` and once as `behind main by N` / `update <id>` (or `rebase 902`).
- The inbox also shows `§111` and `§123` `held by eric@new-lenovo`: these come from the remote-tracking refs the clone copied from the worktree before its origin URL was repointed, not from the fixture.
- After step 1, A's `pushed` column reads `↑2`: `update-branch` does not push (as its header says); `push-branch` is the separate step.

## Step 4: instructions for the owner

Use a disposable clone, never the real checkout. The one above can be reused (`<home>/AppData/Local/Temp/lc123/repo`, bare origin `.../lc123/origin.git`); it is outside the evidence folder and is not deleted by delivery; delete it when done.

1. In that clone, `git remote -v` must show only `.../lc123/origin.git` (no GitHub). Run `npm ci` once in the clone's main checkout (a Claude session there loads its `.claude/` settings and hooks).
2. Make A behind again with a clean merge: A (§901) is already `-1` behind (main's b14cd47 touches only `lc-shared.txt`, which A did not change). Optionally also move main by another lock change.
3. The fixture intents are `adjustment` type with only `intent_accepted`; `/auto` may want more of the record (e.g. an intent with content to implement). If `/auto 901` stops at a precondition, give it what it asks for in the clone only.
4. Start an interactive Claude Code session in the clone's main checkout, in auto mode, and type `/auto 901`. Expect: at the round start it runs `npm run update-branch -- 901` with no permission denial (prompt or auto-mode block), then its `npm run push-branch -- 901` reaches the bare origin: afterwards `git -C .../lc123/origin.git log -1 adjust/901-lc-a` equals the local tip, and `npm run sessions` shows §901 `0 behind` (`+n/-0`, absent from the Behind line).
5. Type `/auto 902` (B conflicts with main on `lc-shared.txt`). Expect it to stop with `update from main conflict` (`npm run sessions` showing `auto · r<n> · update from main conflict`), B's tip unchanged, and `npm run inbox` saying `rebase 902, then /drain` for §902.
6. End the session; check that nothing was pushed anywhere but the bare origin (`git remote -v`), then delete `<home>/AppData/Local/Temp/lc123`.
