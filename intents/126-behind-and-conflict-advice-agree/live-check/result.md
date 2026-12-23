# Live check result: §126, round 5

- commit checked: 121534e4b0275203319f943ce0a5d460b3040637 (tip of `fix/126-behind-and-conflict-advice-agree`; the sandbox's `main` starts at it)
- date: 2026-12-23
- where: sandbox `T` in this folder; its only remote is the bare `T/origin.git` (checked before every push, `push-branch` and `deliver`)
- no screenshots or recordings: every step is a command. `<computer>` replaces the computer name in the outputs.

| step | tag | did | saw | result | files |
| --- | --- | --- | --- | --- | --- |
| setup | - | `setup126.sh <T>` | every command exit 0; `push-branch` 901 and 902 both `pushed` | done | setup.txt |
| 1 | agent | `npm run sessions -- --no-fetch`, `npm run inbox -- --no-fetch` | `Behind main (update <id>): §901 (-2)`; `Behind main, reviewed, conflicts (merge main into <id>, then /review: a new round): §902 (-1)`. Inbox: `say:   update 901`; `stop:  behind main by 1; conflict in docs/probe-902.md`, `say:   merge main into 902`. `rebase`: 0 matches in both. No line about a left mutant; the word "mutant" appears once in each output, in the title of the real intent §139 | pass | step-01-sessions.txt, step-01-inbox.txt, step-01-checks.txt |
| 2 | agent | `npm run deliver -- 902`, refs read before and after | exit 1; `STOPPED  merge         merging adjust/902-probe into main conflicts in docs/probe-902.md (changed on main since by §900). The merge was aborted; main is at aaa221d.`; then the five command lines and `then /review adjust/902-probe (a new round: the resolution is unreviewed), and deliver again.`, in the order asked. No `push-branch` step line. The three refs are the same before and after (also in the bare repository) | pass | step-02-deliver.txt, step-02-refs-before.txt, step-02-refs-after.txt |
| 3 | agent | in 902's worktree: `npm ci`, merge, one-line resolution, `git add`, `npm run verify` (once, VITEST_MAX_WORKERS=6), commit, `push-branch` | merge: `CONFLICT (add/add): Merge conflict in docs/probe-902.md`, exit 1. verify: exit 0 (187 files, 3021 tests passed, 2 skipped; 17 lint warnings, cap 17) with HEAD still 2170077 and MERGE_HEAD aaa221d. `git commit --no-edit`: exit 0, no editor (an editor that leaves a mark was set; no mark). Commit 64a5ac5 has parents 2170077 and aaa221d. `push-branch: pushed 2170077..64a5ac5 to origin/adjust/902-probe`, exit 0 | pass | step-03-merge.txt, step-03-verify.txt, step-03-npm-ci.txt, step-03-console.txt |
| 4 | agent | `npm run deliver -- 902 --dry-run` | `WOULD STOP preconditions unreviewed-changes: ... 64a5ac5 merge (not a clean merge of main: its parents conflict).` No `push-branch` note, no `WOULD STOP start`; exit 0 | pass | step-04-deliver-dry-run.txt |
| 5 | agent | `npm run spawn -- 903 --no-install`, read the brief | lines 24-26: `On the owner's merge notice (main moved), run git merge --no-commit main in this worktree, never a rebase ...`, `git add`, `npm run verify`, `git commit --no-edit`, `npm run push-branch -- 903`, in that order. Push list ends `and after the merge the owner asked for with merge main into 903).` No `git rebase`; "rebase" also appears in line 18, `do not rebase other branches` | pass | step-05-brief-903.txt, step-05-spawn.txt |
| 6 | agent, owner judges | put the skill beside step 1's output | table below | recorded; owner judges | step-06-skill-beside-output.txt |
| afterwards | - | looked at every `node_modules` in `T` | `repo` and `902-probe`: real folders; `901-probe`, `903-probe`: none. `T` left in place, as the coordinator asked | done | afterwards-links.txt |

## Step 6: printed lines beside the skill

| printed by step 1 | in the skill (`.claude/skills/sessions/SKILL.md`) | what the skill says to do |
| --- | --- | --- |
| `Behind main (update <id>): §901 (-2)` | line 36, same words: `Behind main (update <id>)` | "Send nothing for an `update <id>` row: `npm run update-branch -- <id>` merges it, or names why it cannot, at a run's next update point or on the owner's "update <id>"." |
| `Behind main, reviewed, conflicts (merge main into <id>, then /review: a new round): §902 (-1)` | line 39, same words | "For a `merge main into <id>` row draft no notice: no session holds that worktree." and "On the owner's `merge main into <id>`, the coordinator launches an implementer in the worktree, quoting those words in its brief, to merge `main`, resolve, `git add` the resolved files, verify, commit and push the branch; past a review this is a new round" |
| (no held row in this sandbox) | `Behind main, held by a session (send §<id> the merge notice)` | "For a `send §<id> the merge notice` row only, draft the merge notice"; "Send it only on the owner's word (`send §<id> the merge notice`), never by yourself." |
| (after a merge) | "After a merge" | "report the behind lines, draft the merge notice for each `send §<id> the merge notice` row only (sent only on the owner's word)" |

## Seen, not asked for by a step

- `npm run sessions` also prints `Ready for /review: §902 adjust/902-probe`, for the row whose behind line says to merge main first and then `/review`. The skill's item 2 says to suggest `/review <branch>` for `in-review` rows.
- The inbox shows 901 and 902 twice: `no run yet` with `say /drain or /auto 902`, and further down `behind main by 1; conflict in docs/probe-902.md` with `merge main into 902`.
