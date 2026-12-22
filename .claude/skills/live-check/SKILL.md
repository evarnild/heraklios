---
name: live-check
description: Run the owed live check of a heraklios intent with a fresh heraklios-live-checker agent, re-check two of its steps, publish a private evidence page and write the result into review.md's ## Live check. Coordinator only. Invoke as /live-check <id>; /auto calls it.
metadata:
  owner: evarnild
  version: 0.1.1
  scope: repository
  status: experimental
  review-tier: reviewed
---

# /live-check — the agent runs the owed live check, the maintainer approves it

You are the **coordinator** (the main checkout). The policy is
`REVIEW-POLICY.md` → "Live checks"; read it first, every time. The design is
`intents/104-report-first-review-agent-live-check/spec.md` (B10 to B21).
`live_checked:` is **not** yours to record: it is the maintainer's approval of the
page this skill publishes (policy → "Who records it"), and you write it only
on their words, as `/deliver` and `intents/README.md` say. The one exception is
`intents/README.md` → "The autonomy level" (step 6).

## 0. Preconditions (stop and say which failed)

- You are the coordinator; the argument is an intent id.
- The intent's **current** `review.md` (on its branch) says `live-check:
  owed`, and it has run after the KonMari step (`konmari.md` exists, or the
  run recorded that the step was skipped), so the code checked is the tidied
  code. `not-needed` means there is nothing to run: say so and stop.
- The worktree exists and is clean (`npm run sessions`); its commit is the
  reviewed commit or, after KonMari, a commit whose only later changes are
  `review.md`, `review-history.md`, `metadata.yml`, `konmari.md`, files under the intent's
  `live-check/` folder, or the tidy-up commits.
- Nothing heavy is running (an e2e or mutation run in any worktree): this
  skill runs alone (`CLAUDE.md`: heavy steps are staggered).
- On a branch cut before §110, rebase it first, or write the old gate form
  (`YYYY-MM-DD by-agent`), before recording a stamp-form gate (a rebase since the review means a new review round, `REVIEW-POLICY.md` → "Merging" rule 1; past a review, writing the old form avoids that).
- Chromium is installed (`npx playwright install chromium`, once per
  machine); if not, say so, do not install it silently on the owner's behalf
  beyond that one documented command.

## 1. Brief and launch

Evidence folder: `../heraklios-wt/live-checks/<id>-r<round>/` relative to the main checkout
(create it; it is outside every repo, and its files are not committed as they are: step 5 commits a copy. Your own re-run in step 2 goes to its sibling `<id>-r<round>-coord/`, created then). Launch one
`heraklios-live-checker` (Claude agent; `.codex/agents/` twin for Codex)
with a brief holding only (it can point the agent to `docs/runbook.md` section 7: what the agent can and cannot do when driving the game):

- the intent's `spec.md` acceptance criteria, or otherwise `intent.md`'s
  outcome (a fix, refactor, adjustment or experiment has no spec), pasted;
- `review.md`'s `## Live check` section, pasted (steps with their tags);
- the worktree path, its dev port (`CLAUDE.local.md`), the commit to check;
- the evidence folder (`npm run deliver` deletes it, and the `-coord` sibling, on delivery: copy
  anything worth keeping into the repo first, as `docs/live-check-examples/`;
  the fallback page of step 4 is the exception, it lives in the repo);
- the safety rules of `/auto` step 10, plus those of the agent's own file
  (never touch a real `saves/`, never push, set a clone's push URL to
  `DISABLED` first, never launch a Claude session, never edit `~/.claude/`,
  never record a gate);
- the reading restriction: not the diff, not `plan.md`, not `konmari.md`, not
  the rest of `review.md`.

Do not paste the findings, the verdict or anything else from the review.

## 2. Check its account

Read `result.md` and the evidence. Then **re-run, yourself, at least one
`fail` step and one `pass` step** (all of them when there are only a few).
Re-run with the agent's setup: its script. Everything the re-run writes
(screenshots, script output, its `HERAKLIOS_SAVES_DIR`) goes under
`../heraklios-wt/live-checks/<id>-r<round>-coord/` (create it); where the
checker's script takes an output folder argument, pass the `-coord` folder;
still never the worktree's `saves/`
(`/auto` step 10). A step's re-run that disagrees with the agent's account is
a **live check mismatch**: stop (`/auto` reason `live check mismatch`, which
is not the review's `re-check mismatch`), name the step, and do not publish. With no `fail` step, re-run two `pass` steps.

## 3. A failed step is a finding (B18)

A step the agent marked `fail` and your re-run confirms becomes a finding of
the round: "Needs rework:" when an AC or the step's "you should see" says
what is right, else "Needs decision:". Add it to `review.md` under
`## Findings` (severity by the policy) and set the verdict `rework`. Under
`/auto` it then goes to rework and a new round against the cap, or a stop,
like any review finding. A step the agent could not do for a reason outside
the policy's "What only you can do" is `not done`, with its reason: make it
an `owner only` step in the summary; it is not a defect.

## 4. Publish the private page

Publish a **private** page through the artifacts server's `publish_files`
(`claude-artifacts`): HTML with the intent and title, the commit checked,
one block per step (tag, who did it, what was done, what was seen, result,
the screenshots inline, the recordings as files), and the owner-only steps
with their instructions, so a maintainer can run them. Keep it to the steps and
the game's screenshots: no prompt text, no personal data. If that server is
unavailable, write the page as a local HTML file in the repo, under
`intents/<id>-<slug>/live-check/`, with the screenshots it shows (reduced, at
most 1280 px wide and about 3 MB in all); commit it on the intent's branch and
link it from `review.md`. It never goes in `../heraklios-wt/live-checks/`
(delivery deletes that); publish nowhere else. Never change who can see the page.

## 5. Write `## Live check` and commit

In `review.md`'s `## Live check` (keep the steps), add:

- `result: pass`, `fail`, or `pass pending owner` (the agent's steps pass
  and an owner-only step or an `agent, owner judges` step is open);
- one line per step, under the `result:` line, in exactly this form (§116 B10;
  `npm run autonomy` reads it, and any other form never qualifies):
  `- step <n> [<tag>]: <pass|fail|not done>`, then optionally ` — <text>`, where
  `<tag>` is `agent`, `agent, owner judges` or `owner only` (no reason inside
  the brackets) and `<n>` is the step's number in the list above. Every
  top-level numbered item in the section counts as a step, so one without an
  exact tag never qualifies;
- the page link.

Also commit a **copy of the evidence** in the intent folder, so a maintainer on
another computer can read what they approve (§110 B13):

- `live-check/result.md`: the agent's `result.md` with local paths replaced,
  the worktrees folder by `<worktrees>` first, then `C:/Users/<name>/...` by `<home>`;
- the fewest screenshots that show each judged step, scaled to at most 1280 px
  wide, as `live-check/step-<n>-<what>.png`, at most 3 MB in all (drop the
  rest; keep only game or orchestrator pages, nothing private on screen);
- no recordings.

Link them from `## Live check` by relative path (`live-check/result.md`,
`live-check/step-1-board.png`) beside the page's link. Commit `review.md`, these
`live-check/` files and, when step 4 wrote the fallback page, that page, in one
commit on the branch, on top of the reviewed commit
(`REVIEW-POLICY.md` → "Merging", rule 1):
`§<id>: live check result`, then the coordinator runs `npm run push-branch -- <id>` (the checker
never pushes). Do not touch `metadata.yml`.

## 6. Tell the maintainer

Under `autonomy: deliver` in a `/auto` or `/drain` run (`intents/README.md` →
"The autonomy level"), first run `/auto` step 7's `npm run autonomy -- check <id>
live-check --recheck <n,m>` and, on exit 0, its `record-live-check` (`check`
records nothing); when the record is made, report that instead of asking.

One block: the `result:` line, the page link, the owner-only steps (and the
`agent, owner judges` steps whose evidence they must judge), and "approve it
or tell me what is wrong". If the evidence for a judged step is not enough,
the maintainer says so and that step becomes `owner only`. Do not record
`live_checked:` until the maintainer approves in the conversation (`by-agent`,
as `YYYY-MM-DDTHH:MMZ by-agent <handle>@<computer>`, with their words and the
page link; the person is `npm run whoami`'s, never taken from a message), or
they click the orchestrator's gate button (`YYYY-MM-DDTHH:MMZ
<handle>@<computer>`). Any maintainer may approve it, reading the committed copy. When another person holds the intent, say so and get a confirming yes before recording (`intents/README.md` → "Any maintainer, any gate").
