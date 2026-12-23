---
name: review
description: Run heraklios's review policy against a branch and write the review report (intents/<id>-<slug>/review.md) with passes, findings, a Not-checked section and an attest/escalate/rework verdict. Use before merging any heraklios branch into main, or to re-review after rework. Invoke as /review [branch].
metadata:
  owner: evarnild
  version: 0.5.0
  scope: repository
  status: experimental
  review-tier: reviewed
---

# /review — the agentic review before you merge

`REVIEW-POLICY.md` is the policy; this skill is how to run it. Read the
policy first, every time — it changes, and the version you remember may not
be current.

Stamp: `<!-- generated-by: heraklios/review@0.5.0 -->` as the first line of
`review.md`.

## 0. Orient

- Branch: the argument, else the current branch. `git rev-parse HEAD`,
  `git branch --show-current`, `git worktree list`.
- If the branch is checked out in another worktree, review it there (or
  `git checkout --detach <branch>` in a scratch worktree). **Read-only:** no
  commits, resets, stashes, merges, or edits to code. The only files you write
  are `review.md` and `review-history.md`.
- Find the intent: `intents/<id>-*/` from the branch id. Read `intent.md`,
  `spec.md` (if any), `plan.md` including `## Progress`, `metadata.yml`, and
  any previous `review.md` (this run is round n+1: round n moves to
  `review-history.md`, newest first, under `# Round <n> (history)` with its
  header fields as list items (`- verdict: rework`) and its text verbatim, and
  `review.md` keeps one line per round under `## Earlier rounds`; `review-history.md` starts with this skill's stamp line. A previous
  `review.md` in the old layout, with rounds below `# Round N (history)`, is
  migrated the same way, verbatim; per the policy's "Earlier rounds").

For a substantial branch, delegate the passes to the `heraklios-reviewer`
agent with this skill's instructions and the policy, then assemble its
output into the report. Do not trust an implementer's self-report — and do
not trust a sub-agent's either: re-run the commands whose results you quote.
(One exception, for the coordinator of an `/auto` run only: it re-runs `npm run
verify` only when its record does not already cover the reviewed commit,
`/auto` step 6, §128 B4. The reviewer always runs it.)

## 1. Mechanical checks first

```bash
npm run verify          # build + lint + test; must be green
npm run check:intent    # PASS / ROUTE / FAIL — paste the output
npm run review:checks -- <branch>   # facts for passes 3, 6, 7, 9 and 11; runs no test
npm run e2e             # only when the diff touches src/scenes, src/ui, src/main.ts or e2e/

```

`review:checks` reads the committed tip of the branch. When the branch does not
have the script, run it from the main checkout with the branch as argument. Its
first line is the report's `Do not apply:` line.

If `node_modules` is missing in a worktree, `npm install` there (see
`docs/runbook.md` §4 — never junction into a worktree you'll delete, never trust bare
`npx tsc`). A red `verify` or a FAIL type check is an immediate `rework`
verdict; still run the remaining passes you can, so one round catches as
much as possible. **One exception:** a FAIL whose only error is "A live
check is owed and not recorded" (an earlier round set `live-check: owed`)
is the owner's to clear, not rework. Note it and carry on.

## 2. Decide the tier

Apply the three inputs from the policy in order: path table → `review_tier`
and type in metadata → this run's findings. Write down which input set it.
Never lower a tier.

## 3. Run the passes

Run every pass of `REVIEW-POLICY.md` → "Passes" that applies, in order. For
each, record `pass`, `findings (n)`, or `not run — <why>`; one that does not
apply has no row. The setup check of pass 4 and the lists of the other passes
stand in the policy only: read them there. For the same rule in several files
(pass 7), look up each changed rule with `npm run review:checks -- <branch>
--phrase "<text>"`, name the phrases used and say `agrees` or `differs` for each
place listed outside the diff. Pass 4 (mutations) is the
expensive one and the one that has mattered most here: one mutation per
changed behavioural line, full suite each time, run with
`MSYS_NO_PATHCONV=1 npm run mutant -- --file <path> --find <text> --replace
<text> --name <M-id>` (§128: it restores by copy; never `git checkout --`), one
at a time, after `npm run mutant -- --status` says `no mutant` (on `Missing
script`, ask the main checkout's script, below); end with `git status --short`
clean.
In Git Bash keep `MSYS_NO_PATHCONV=1` in front: without it a `--find` or
`--replace` that starts with `/` can be changed on the way in. In PowerShell
leave it out. `no result` (exit 1) means a red run that named no failing test,
for example a crashed worker: run it again once; a second `no result` goes
under Not checked. For every result, compare the `applied` line with the
mutant you meant: a shell can change the text, so quote `--find` and
`--replace` with single quotes. A mutant that does not parse proves nothing:
fix the text and run it again. On a branch cut before §128 there is no
`mutant` script: run `MSYS_NO_PATHCONV=1 node <main
checkout>/scripts/mutant.mjs` with the same options from the worktree, the
main checkout written as `C:/…`.
A mutant that only an e2e scenario can catch stays by hand: copy the file to
your scratch folder first, apply the change, run the scenario, copy it back,
and check that `git status --short` is clean.

## 4. Write `review.md`

Exactly the layout of `intents/_templates/review.md` (`REVIEW-POLICY.md` →
"The report" points to it), in this order: the stamp, the title, the three
plain lines (`**What changed.**`, `**Verdict.**` in the template's words,
`**You.**`, each one line starting with `**`), the header fields, then
`## Findings`, `## The change`, `## Read before approving`, `## Live check`,
`## Not checked`, `## Earlier rounds` (round 2 on), a blank line, a `---`
line and `Evidence: what the verdict rests on.`, then `## Passes`,
`## Type check`, `## Mutants` (one row per mutant, survivors first) and
`## Verified myself vs. taken on trust`. `## KonMari check` comes after that
last one, appended by `/konmari`; `/review` never writes that heading. Rules:

- **Findings** (``**F<n> · <SEVERITY>** `file:line` — <what is wrong>.``) carry
  severity, `file:line`, what is wrong, and either
  "Needs rework: <minimal fix>" (mechanical: the spec, the plan or a test
  determines the fix), "Needs decision:" with options `a) …`, `b) …` and a
  one-line `Recommend <letter>: <reason>` (the fix picks between
  behaviours, or changes what the spec or plan says) or "Worth a look". When
  unsure, write "Needs decision:": a wrong "Needs rework:" lets an auto run
  decide for the owner (spec B7).
- **Closing and numbers** (the policy's "Closing a finding", §129). A finding
  that is settled ends with `Closed: fixed <hash>`, `Closed: follow-up §<id>`
  or, on a "Needs decision:" finding only, `Closed: decided <letter> (<who>)`
  when its `Recommend` line ends in `→ taken: <that letter>`. A surviving
  mutant's row names its finding or says `equivalent — <why>`. Numbers run on
  through the rounds: repeat a finding still open with its number, and give a
  new one the next number never used. In a round that needs rework anyway, mark
  every LOW finding with a known fix "Needs rework:".
- **Not checked** is honest and specific — untested paths, a rule passage
  you couldn't resolve, manual browser behaviour you couldn't see, mutants
  you didn't run and why. An empty Not-checked section is almost always wrong.
- **Verified myself vs. taken on trust** lists the commands you actually ran
  with their results.
- **`## The change`** (every report, after `## Findings`, spec B3): per changed
  file or group, what it does now that it did not before, in plain words,
  with the spec B or AC (or plan step) it serves. A file you cannot tie to
  one is a pass-1 finding.
- **`## Read before approving`** (required on the Reviewed tier, optional on
  Attested; B4): quote, inline and as the diff has them (file and line range,
  no tidying), every hunk touching a Reviewed path (for the generated
  `src/data/map.ts`, a summary of which hexes changed) and the hunk that
  fixed each HIGH or CRITICAL finding of the run, each followed by one or two
  sentences: what it does and why it is right (the test, or the rule or
  policy text it implements). **The second reading (B5):** on the Reviewed
  tier, **the coordinator launches it** (the `heraklios-reviewer` agent has no
  tool to launch an agent, so a reviewer agent writing this report leaves the
  answers to the coordinator, who adds them when it writes `review.md`, in a
  manual `/review` and in `/auto` step 5.4 alike): a fresh `heraklios-reviewer`
  that has not seen the first report, given only those hunks, the spec and the
  plan; ask it only whether each hunk is correct and complete. Record each
  answer under its hunk
  ("second reading: agrees" or its objection). An objection is a finding of
  the round, "Needs rework:" or "Needs decision:" like any other.
- **`diff-read:`** (header line, B6): `not-needed`, or `needed — <reason>`
  for the rare change you cannot make reviewable through the report: the risk
  is spread over more hunks than can usefully be quoted (more than about
  ten), or it is a redesign whose correctness is the whole shape. Never set
  it to pass an open finding on to the owner.
- **Verdict:** `rework` if any finding needs rework; else `escalate` if the
  tier is Reviewed (meaning: read `## Read before approving`; with
  `diff-read: needed`, also read the diff); else `attest`.
- **`live-check:`** — decide it after the passes, by the three rules in
  `REVIEW-POLICY.md` → "Live checks" (paths; `.claude/settings.json`; a
  runtime-only Not-checked item). When `owed`, the `## Live check` section
  gives steps a fresh agent can follow without asking: the exact command and
  port, the `src/ui/testMode.ts` shortcut or seed, the clicks, and what they
  should see. Tag each step (B11): `agent` (the evidence settles it),
  `agent, owner judges` (how it looks or moves) or `owner only — <reason>`
  (only for the reasons in the policy's "What only you can do"). When
  `not-needed`, one line saying why. `/live-check` runs the steps later; if
  you drove the browser yourself, list what you saw under "Verified myself".
  That is evidence, not the gate: you never write `live_checked:` unless the
  owner asks you to, after approving the live-check result.
  **The smoke suite** is the one exception the policy allows: if the check
  is owed by the path rule alone, a named `e2e/` scenario already covers
  the changed behaviour, the change is neither new nor visual, and your own
  `npm run e2e` passed, set `not-needed` and name the scenario and the run.
  A failing scenario is a finding.
- `run:` — `auto` when `/auto` called this review (its brief says so),
  otherwise `manual` (spec B14).
- `sampled:` — run `git fetch -q origin` (a fetch only, never a push), then
  `npm run sdlc:scan -- --sample-due <run> --exclude <id>`
  (this review's run kind and intent id; the answer is a forecast, because
  delivery recounts on the merged `main`, §113 B9). It counts the approved reviews
  (`attest` and `escalate`, both tiers) of that run kind in
  `intents/*/review.md`, leaving this intent out and skipping any with
  `diff-read: needed`: every 5th manual change and every 3rd auto-run change
  is due (B8). When it prints `sampled: yes` (and only if the verdict is
  `attest` or `escalate` and `diff-read:` is `not-needed`), set `sampled: yes`
  and tell the user a post-merge full read is due. When they report that
  read, the coordinator records `sample-result: clean` or `sample-result:
  found — <what>` in that intent's `review.md` on `main`, committed as
  `§<id>: sampled read recorded` (B9).

Write nothing but `review.md` and `review-history.md`. Whoever commits `review.md` (`/auto` step 5, or the coordinator) then runs `npm run push-branch -- <id>`; this skill itself never pushes. The implementer sets `status: in-review`; if
it is still something else, say so in the report rather than fixing it.

## 5. Tell the user

One short block: verdict, tier and why, counts of findings by severity, the
top finding if any, the Not-checked headline, "live check owed: <one-line
summary>" when it is, and what they do next — "read the report and merge",
"read `## Read before approving`, then merge" (Reviewed), "read the diff"
(only with `diff-read: needed`), or "rework, then /review again". A live
check owed comes before the merge: "run `/live-check <id>`, approve its
result, record `live_checked:`, then merge". When the only findings or
survivors left open are leftovers that need no rework, list them and give the
words to say: `/intent --fix the leftovers of §<id>: F2, F3`. Once that intent
is on `main`, write the `Closed:` lines; `npm run deliver` refuses until then. If they ask you to merge, apply
`REVIEW-POLICY.md` → "Merging" (its preconditions, then `verify` on `main`
and the bookkeeping).
