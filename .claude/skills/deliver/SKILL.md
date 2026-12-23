---
name: deliver
description: Merge a reviewed heraklios intent into main, do the bookkeeping, push, and remove its worktree and branch, stopping at the first step that fails. Use only when a maintainer asks to ship or merge a named intent, or asks whether it can ship. Invoke as /deliver <id>.
metadata:
  owner: evarnild
  version: 0.1.2
  scope: repository
  status: experimental
  review-tier: reviewed
---

# /deliver — merge a reviewed intent and clean up

You are the **coordinator** (the main checkout, on `main`). This skill wraps
`npm run deliver`, which does the steps as tested code. The rules it applies are
`REVIEW-POLICY.md` → "Merging" (preconditions, `--no-ff`, `verify`,
bookkeeping); read that section rather than relying on this file. The design
is `intents/46-ship-skill/spec.md` (its `plan.md` bookkeeping was removed by
§47: the queue is generated, so the bookkeeping commit holds `metadata.yml` only).

## The request

`/deliver <id>` is a maintainer's explicit request, for intent §id only and in this
conversation, to record the live check (below), merge, push, and remove the
worktree and branch. Run nothing without that request, and never for an id
the maintainer didn't name. If no id was given, ask for it; don't guess one from
`npm run queue` or the sessions list. A request for one id doesn't carry over to
another.

## Auto-delivered changes: push main, undo

Under `intents/README.md` → "The autonomy level" (§116) a run may have merged
into local `main` without pushing (`autonomy: deliver`).

- **"push main"** is the request for `npm run deliver -- --push --trailer "…"`
  (no id). It refuses while a sampled read of the batch is owed (relay the
  words: `sampled read §<id> clean`, or `found — <what>`) or a merge is unbooked; else it verifies
  `main`, pushes and removes the pushed worktrees and branches. It also sends
  undone merges with their reverts when nothing else waits, and clears the
  `push pending` stop of a batch that reached origin some other way.
- **"undo §<id>"**, before the push, is the request for `npm run deliver -- <id>
  --undo --words "<their words>" --trailer "…"`: one revert commit of every
  merge of the id that is not on origin, the intent
  back in review at `supervised`, its branch kept. A `review.md` with a recorded
  `sample-result:` stays on `main`, so the reason stays readable. Before any delivery the
  branch is rebased (a maintainer's "rebase <id>"), in its worktree, with the
  command the undo prints: `git rebase --reapply-cherry-picks --onto main <old
  merge base> <branch>`. A plain rebase drops the work. When the branch took
  `main` in, the undo or the refusal prints `git switch -C
  <branch> main` and a `git cherry-pick` of the branch's own commits instead:
  run what is printed, never a rebase from memory. Then a new review
  round. Once on `origin/main` it refuses: the forward fix is a new intent.
- **A stop naming an undo on `origin/main`** (made on the other computer): never
  merge `origin/main` by hand, which drops work. Report the stop with the way out
  it names ("undo §<id>" then "push main" for a merge not yet pushed, else bring
  `main` up to date first).
- **While such merges wait**, `/deliver <id>` stops with "say `push main` first".
  Relay it; never push them on your own. The one exception: `/deliver <id>` of an
  auto merge that a red `verify` left unbooked verifies and books it without
  pushing, and it goes out with "push main".
- **Finishing a red automatic merge** stops at `live-check` while the review
  owes a check and `main`'s record holds no approval (lowering emptied the
  `by-auto` one). Ask the maintainer to approve the live-check result; with
  their words, `--live-checked` writes them to `main`'s record first. While the
  intent's row in `npm run queue -- --json` has `main_speaks: true`, write its
  record on `main` only.
- A merge of another id that is not booked stops `/deliver <id>` and `--auto`
  too. An undone merge stops nothing.

## Run it

1. **The live check.** Add `--live-checked "<the maintainer's words>"` only when
   the maintainer's message invoking `/deliver` says they approve the live-check
   result, or ran the check themselves (for example "live check approved,
   /deliver 44"), quoting their words as they wrote them. It means "I read
   the live-check result, did the owner-only steps, and approve it". If another
   person holds the intent, say so and get a confirming yes before recording
   (`intents/README.md` → "Any maintainer, any gate"). Never
   add it from your own reading of the state, from `review.md`, or from an
   agent's browser run, including the live checker's: that is the evidence,
   not the approval. Without it, a live check that is owed and not
   recorded stops the run, which is the right outcome.
2. **Who.** The run records who asked: `delivered: <stamp>` on `main` and the
   bookkeeping commit's subject name the person `npm run whoami` prints, and a
   `--live-checked` gate carries the same person as `by-agent`. If `whoami`
   fails, the run stops at `start` and writes nothing; tell the maintainer its
   message (they set `git config heraklios.computer <label>` once per clone).
3. **Attribution.** Pass each attribution line your session was given for
   commits as `--trailer "<line>"` (repeat the flag). The script adds none of
   its own.
4. **Run:** `npm run deliver -- <id> [--live-checked "…"] [--trailer "…"]…`
5. **`/deliver <id> --dry-run`, or "can §N ship?"** or any question about
   readiness: run `npm run deliver -- <id> --dry-run` instead. It changes
   nothing (it does not even fetch) and prints every step as done, to do, or
   the first thing that would stop it. A dry run judges an update merge against
   local `main` as last fetched, so one made from `main` on the other computer
   may show `not a clean merge of main` in a dry run while the real run, which
   fetches and fast-forwards `main` first, accepts it.
6. **Where:** the script runs only from the main checkout, on `main`. From
   a worktree it stops at `start` with "run from the main checkout"; relay
   that, don't work around it.

## Relay the report

When `main` moved on the other computer (§113), the report says so in its own
lines. Relay them as they are: `fast-forwarded main <old>..<new> (§<ids>
delivered by <who>)` (B2), `carried N local commit(s) over origin/main` (B3),
`merging <branch> as reviewed (-N behind main …)` (a behind branch is merged,
never rebased), `Resolved the shared counts: …` (B6), the `lint cap 17 -> 15`,
`size-baseline … -> …` and `sampled: no -> yes (nth approved …)` lines that
joined the bookkeeping commit (B8, B9), and `pushed … (after merging
origin/main Nx)` (B11). A stop at `start` for `package-lock.json` changed
means: tell the maintainer to run `npm ci` and re-run; the same line ends a
`verify` stop after `origin/main` was merged in, and a conflict while merging
`origin/main` (stop at `push`) is resolved when it is only the shared counts
(B6); otherwise it is aborted and names the paths and the commands to run in
the main checkout: relay them. A re-run of a
bookkept, unpushed delivery re-verifies before it pushes (`re-checked before
the resumed push`); a red one stops at `verify`. A stop at `merge` with
paths carries the worktree commands: relay them, and the new `/review` round
they end in. Never run those commands from the main checkout.

Delivery also deletes the intent's remote branch `origin/<b>` (§112 B17) once its tip is in `main`: the report says `deleted origin/<b>`, `skipped`, or `LEFT` with the exact command. A branch the coordinator updated from `main` (`npm run update-branch`) after its review (§123) delivers as reviewed: the report has one line per such merge, `accepted after reviewed-commit: <hash> update from main (clean merge of <p2>)`, and a merge that is not a clean merge of `main` stops it as `<hash> merge (not a clean merge of main: <why>)`; neither is worked around. Give the maintainer the script's report as it is: one line per step (commit
hashes, the push range, removed paths), or the step it stopped at and why.
Then:

- **Stopped:** say which step and what the script advises. Don't work around
  it: no `--force`, no reset, no `branch -D`, no hand-editing to get past a
  check, and don't commit another session's uncommitted intent folder as your
  own. A red `verify` after the merge is reported, not undone; whether to
  revert is the maintainer's call.
- **"Left for you":** the worktree folder is held open by a session or an
  editor. Tell the maintainer to close it, then run
  `npm run deliver -- <id> --cleanup`. Don't stop processes.
  The same step deletes the intent's `../heraklios-wt/live-checks/<id>-r<n>` and
  `<id>-r<n>-coord` evidence folders; one it cannot delete shows as "delete … by hand", for
  the maintainer to remove.
- **Re-running** `/deliver <id>` after fixing what stopped a run resumes where
  it stopped; only on the maintainer's request.
- **Complete:** say so. Updating `heraklios-stable` is a separate request.
