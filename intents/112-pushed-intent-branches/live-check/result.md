# §112 live check, round 3

- Commit checked: `f89af10281cb048165051a3ec2b518bf0e770e1f` (worktree `<worktrees>/112-pushed-intent-branches`, `git status --short` clean before and after)
- Date: 2026-12-21, 21:41 to 21:48 UTC
- Checker: fresh `heraklios-live-checker` agent. I did not read the diff, plan, konmari or review outside `## Live check`.

## How the §990 state was set up (no push)

Step 1 is owner only, so I built the state that clone B would see after step 1, without any push. Everything was in `%TEMP%\h112-lc-agent\` (deleted at the end):

1. `git clone --bare <worktree> origin.git`. The bare repo's own `origin` pushurl was set to `DISABLED`. Then `update-ref refs/heads/main refs/heads/feat/112-pushed-intent-branches` (= f89af10).
2. `git -C origin.git worktree add ../ow main` (a worktree of the bare repo, with `heraklios.computer old-lenovo`). In it I made two commits on main: `intents/990-live-probe/` (`id: 990`, `type: fix`, `status: accepted`, `intent_accepted` set, empty `holder:`), then `holder: eric@old-lenovo`. I created `fix/990-live-probe` at that tip, then moved origin's `main` back to f89af10. This matches what `spawn` does according to `scripts/spawn-intent.mjs`: the holder commit stays on A's local main (spawn prints "not pushed"), and only the branch reaches origin. My setup did not include spawn's worktree, CLAUDE.local.md or event log, which live only in clone A.
3. `git clone origin.git b`. Straight away: `git remote set-url --push origin DISABLED`, `heraklios.computer new-lenovo`, and the same `user.email` as the worktree (`npm run whoami` gave `eric@new-lenovo`). Then `npm ci` and main checked out at f89af10. B's main has no §990 folder; `origin/fix/990-live-probe` is 2 commits ahead.

No push was made anywhere. Nothing was written to the real repo or the worktree.

## Steps

| step | tag | did | saw | result | files |
|---|---|---|---|---|---|
| 1 | owner only (pushes) | not done | | not done (owner only). I simulated its outcome without pushing, as described above | |
| 2 | agent | In B (push URL `DISABLED`): `npm run queue`, then `npm run sessions` | queue: `§990  Live-check probe  [fix] accepted  I·-  held eric@old-lenovo  elsewhere  origin`. sessions: the header has a `pushed` column. Row: `§990  origin/fix/990-live-probe  accepted  I·-  +2/-0` with empty pushed, dirty and port; the session column reads `elsewhere (eric@old-lenovo)`, then holder `eric@old-lenovo`. There is no session detail. The inbox part says `held by eric@old-lenovo` / `say: npm run hold -- 990`. | pass (on the simulated state) | step-02-queue.txt, step-02-sessions.txt |
| 2a | agent | In B (push URL `DISABLED`), ran `npm run queue` once (a successful fetch), then looked for `<git-common-dir>/heraklios-last-fetch` and ran `git status --short` | `.git/heraklios-last-fetch` exists and holds `2026-12-21T21:42:48.785Z`. `git status --short` is empty (the file is not listed). | pass | step-02a-last-fetch.txt |
| 2b | agent | Set origin's fetch URL to a missing path (push URL stayed `DISABLED`), waited 65 s, then ran `npm run queue` at 21:44:03Z. Restored the URL afterwards. | `origin not reached (and the repository exists.); remote branches as last fetched 2026-12-21T21:42Z`. That is 2a's time, not now. The list still printed (exit 0) and §990 still shows `elsewhere origin`. The last-fetch file did not change. Side note: the parenthetical is a fragment of git's stderr and reads oddly. | pass | step-02b-unreachable.txt |
| 2c | agent | Orchestrator running in B (started about 21:44:22Z). I waited for its 60 s fetch (`.git/FETCH_HEAD` mtime 21:45:19Z), then repeated 2b: missing fetch URL, waited 65 s, ran `npm run queue` at 21:46:44Z, then read the page's status line (21:46:56). Restored the URL afterwards. | CLI: `origin not reached (...); remote branches as last fetched 2026-12-21T21:42Z`, the CLI's own last fetch. The orchestrator's 21:45 fetch did not move it: `heraklios-last-fetch` stayed 21:42:48Z. Page: `updated 22:46:56; remote as fetched 2026-12-21T21:45Z`, its own time. | pass | step-02c-cli.txt, step-02c-page.json, step-02c-page-full.png, step-02c-row-990.png |
| 3 | agent, owner judges | In B: `npm run orchestrator -- --port 5312`. Opened `http://127.0.0.1:5312` with Playwright (1280x900). Clicked nothing: I only hovered the first §990 button to show the tooltip, then read the DOM and took screenshots. Stopped the server (taskkill on listener PID 10392, which I started). | The §990 row reads `elsewhere (held by eric@old-lenovo)`. Next step (greyed): `Held by eric@old-lenovo: work there, or hand it over (npm run hold -- 990) (none)`. Buttons in the row: Spawn, Review and Auto, all `disabled`, each with title `Held by eric@old-lenovo: work there, or hand it over (npm run hold -- 990)`. Implementer and gate buttons do not appear in the row at all, so they are absent rather than disabled. From `public/app.js`: Implementer shows only when this clone has a worktree, and a gate button only when the next step names a gate. The status line was `updated 22:44:49; remote as fetched 2026-12-21T21:44Z`, read about 25 s after the server started, so within a minute. The Worktrees table also has a §990 row (`origin/fix/990-live-probe`, session `elsewhere (eric@old-lenovo)`, port empty). The native tooltip does not show in screenshots; its text is in the JSON. For the owner to judge: the trailing `(none)` in the next-step cell; the "updated" time is local (+01:00) while "remote as fetched" is UTC; and whether Implementer and gate buttons being absent meets "disabled". | recorded; owner judges | step-03-page.json, step-03-row-990.png, step-03-row-990-hover.png, step-03-page-full.png, step-03-orchestrator-server.log, step-03-page.mjs |
| 4 | owner only (pushes) | not done | | not done (owner only) | |
| 5 | owner only (needs an interactive auto-mode session, AC10) | not done | | not done (owner only) | |

## Caveats

- Steps 2 and 3 ran against a simulated step-1 state (commits made inside the bare origin's own worktree), not a real `spawn` + `push-branch` from clone A. The owner's step 1 would also give the branch's pushed age (used by step 4's messages). My simulation has no push event, so `pushed` stayed empty in B.
- Every temp clone was under `%TEMP%\h112-lc-agent`, push URL `DISABLED`, and the folder was deleted at the end. No dev server for the game was started: no step needed one.
