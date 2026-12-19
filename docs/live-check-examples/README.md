# Live-check examples

Kept from two agent live checks so `docs/runbook.md` section 7 can point to
them after their evidence folders (`../heraklios-wt/live-checks/<id>-r<round>/`,
never committed) are deleted. Text files only; the screenshots and recordings
were not kept. Local paths are replaced by `<worktrees>` and `<home>`; otherwise
the files are as the agents wrote them.

- `100-r1/`: the §104 trial on §100 (2026-12-18). `lib.mjs.txt` is the reusable
  driver (canvas clicks through the dev hook, reaching Placement from the Menu);
  `result.md` is the agent's account.
- `106-r2/`: §106's live check (2026-12-19). `check.mjs.txt` builds two armies and
  checks the Placement list in English and French; `result.md` is the account.

The scripts are stored as `.mjs.txt` so that eslint, vitest and tsc never pick
them up: they are examples, not tools. To reuse one, copy it to a scratch folder
outside the repo, drop the `.txt` and fix the paths.
