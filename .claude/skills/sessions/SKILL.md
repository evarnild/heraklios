---
name: sessions
description: The coordinator's read of all parallel heraklios work — every worktree's intent status, gates, ahead/behind main, uncommitted files and what its Claude Code session is doing — turned into what needs the owner now, what can be reviewed, and in what order to merge. Use when the owner asks "where are we", "what's waiting on me", "what can I merge", or after a merge into main. Invoke as /sessions [--log N].
metadata:
  owner: evarnild
  version: 0.1.1
  scope: repository
  status: experimental
  review-tier: reviewed
---

# /sessions — what is everyone doing

Run from the main checkout. This skill reads; it changes nothing.

## 1. Gather

- `npm run queue` — every intent by status (In flight, Queued, Shipped,
  Stopped), read from `metadata.yml` and the intents' branches. It is
  generated; there is nothing to keep in step with it.
- `npm run sessions` — the table (needs-you first), the rows behind `main`
  and the rows ready for review.
- `npm run sessions -- --log 30` (or the N the owner gave) when the table
  alone does not explain a row, e.g. a session that went `idle` hours ago.

## 2. Report, in this order

1. **Waiting on you.** Every `needs you` row, with its message. These
   sessions are blocked until the owner switches to them.
2. **Ready for review.** `status: in-review` rows. Suggest `/review <branch>`
   for each. When several are ready, suggest merging in this order: fewest
   files touched first, then the lower review tier. Each merge makes the
   others need an update, so the cheap ones go first.
3. **Behind main.** One line per action and review state (§126; reviewed means
   a committed attest or escalate review), printed as `npm run sessions` has them:
   - `Behind main (update <id>)`
   - `Behind main, reviewed (update <id>: keeps the review; deliver also merges it as is)`
   - `Behind main, conflicts (merge main into <id>)`
   - `Behind main, reviewed, conflicts (merge main into <id>, then /review: a new round)`
   - `Behind main, held by a session (send §<id> the merge notice)`
   - `Behind main, reviewed, held by a session (send §<id> the merge notice)`
   - `Behind main, by hand (update §<id> by hand: <reason>)`
   - `Behind main, reviewed, by hand (update §<id> by hand: <reason>)`

   Send nothing for an `update <id>` row: `npm run update-branch -- <id>`
   merges it, or names why it cannot, at a run's next update point or on the
   owner's "update <id>". A worktree with uncommitted changes is skipped until
   it is clean, even when a session holds it. For a `by hand` row send nothing:
   report the reason it names, which the owner clears. For a `merge main into <id>`
   row draft no notice: no session holds that worktree.
   For a `send §<id> the merge notice` row only, draft the merge notice:

   > main moved (§<merged id> delivered by <who>). Merge `main` into `<branch>`
   > (`git merge --no-commit main`, never a rebase), resolve any conflict and
   > `git add` the resolved files, `npm run verify`, `git commit --no-edit`,
   > then `npm run push-branch -- <id>`.

   Send it only on the owner's word (`send §<id> the merge notice`), never by
   yourself.
   On the owner's `merge main into <id>`, the coordinator launches an
   implementer in the worktree, quoting those words in its brief, to merge
   `main`, resolve, `git add` the resolved files, verify, commit and push
   the branch; past a review this is a new round (that launch is the
   coordinator's act on the request; this skill only reads).
   If a session holds the worktree when those words arrive, the coordinator launches nothing and answers with `send §<id> the merge notice`.
   `merge main into <id>` launches nothing while an agent the coordinator launched still works in that worktree: it waits until that agent ends.
   The commands it runs are
   (`git merge --no-commit main`, resolve, `git add <resolved files>`, `npm run verify`, `git commit --no-edit`, `npm run push-branch -- <id>`).
   On a red `npm run verify` the implementer commits and pushes nothing, leaves the merge in place and reports.
   `merge main into <id>` only starts the merge: once the merge is pushed, the coordinator clears `auto_stopped` when it is `update from main conflict`, or when the merge makes the `attest` or `escalate` review of round `auto_round` past as `/auto` step 1 says (its own commit on the branch, then `npm run push-branch -- <id>`), and any other stop stays; the run then goes on with `/auto <id>` or `/drain` as its stop allows.
   While a merge is open in the intent's worktree (`git -C <worktree> rev-parse -q --verify MERGE_HEAD` prints a commit), `/auto` and `/drain` write and commit nothing there, not even a resume commit or a stop reason: they stop and say so, until the merge is finished on a green `npm run verify` or aborted on the owner's word.
   (`<who>` is in the
   `origin/main moved:` line above the table when the other computer delivered;
   leave it out when unknown.) If your harness can message other local sessions
   (ListAgents / SendMessage), send it to that session then. Otherwise give the
   owner the text to paste. `npm run sessions` fetches `origin` first (§112;
   `--no-fetch` skips it).
4. **Stale.** Sessions idle or closed for more than a day with work not
   `in-review`, and worktrees whose branch is merged (suggest
   `/spawn <id> --remove`).

Keep it short: one line per session unless something is wrong.

## After a merge

When the owner says they merged §N: run step 1, report the behind lines,
draft the merge notice for each `send §<id> the merge notice` row only (sent
only on the owner's word), and suggest
`/spawn N --remove`.
