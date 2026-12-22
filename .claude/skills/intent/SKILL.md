---
name: intent
description: Draft or sharpen a heraklios intent (intents/<id>-<slug>/intent.md + metadata.yml) for a fix, feature, refactor, adjustment or experiment. Use when starting any new piece of heraklios work, turning a bug found while playing or a review finding into work, or backfilling an intent for a plan that came first. Invoke as /intent --fix|--feature|--refactor|--adjust|--exp <what you have>.
metadata:
  owner: evarnild
  version: 0.1.8
  scope: repository
  status: experimental
  review-tier: reviewed
---

# /intent — draft and validate an intent

You are running the refinement interview asynchronously: turn whatever the
user has into an intent good enough to accept. Follow `intents/README.md` →
"Drafting an artefact" for what the drafting skills share; this file adds only
what is the intent's own.

Stamp: `<!-- generated-by: heraklios/intent@0.1.8 -->` as line 1 of
`intent.md`, and `# generated-by: heraklios/intent@0.1.8` as line 1 of
`metadata.yml`.

## 1. Settle the type

From the flag (`--fix`, `--feature`, `--refactor`, `--adjust`, `--exp`) or,
without one, from the material. If it is ambiguous, it is a **feature** —
say so and why. Rules for each type are in `intents/README.md`; read it.

## 2. Gather what already exists

Look, in this order:

- the user's message and anything pasted or linked (GitHub issue via `gh`, a
  `review.md` finding, a `plan-history.md` follow-up such as §19.5);
- `OVERVIEW.md` ("Carried over") and `npm run queue` (once an intent is
  committed it is listed under Queued) for an existing entry describing this work;
- `plan-history.md` for prior attempts or related decisions (grep the topic);
- `README.md` "Known simplifications" — features often remove one;
- `docs/research/` for the rule that binds it (start at `docs/research/README.md`);
- for a fix: the code path, so the reproduction and the test-that-will-fail
  are concrete, not guessed.

## 3. Ask only the missing questions, by type

Use the type's question set from `intents/_templates/intent.md`:

- **fix** — what broke, since when, impact (does it corrupt a game or a
  save?), reproduction, which test will fail first.
- **feature** — outcome, users (hotseat / AI seat / map-editor author),
  rulebook basis or "digital-only", the known simplification it removes, open
  design questions for the spec.
- **refactor** — what is restructured, how behaviour is held constant, what it
  unblocks.
- **adjustment** — exactly what changes; confirm it stays ≤5 files, ≤60
  lines, no rule code — otherwise propose fix or feature instead.
- **experiment** — the question, the containment, what happens to the result.

If the user says "just draft it", fill gaps with your best reading.

## 4. Write the artefacts

First run `npm run whoami`: if it fails, stop and report its message without
writing anything (§111 B5). Its result is this clone's `<handle>@<computer>`.

1. **Id:** the next `§` number, from `npm run queue -- --next-id` (it fetches
   `origin` first and counts `origin/main` and the remote intent branches as
   well as `plan-history.md`, `OVERVIEW.md` and the `intents/` folders on
   `main`, on every local branch and on disk here, so an id taken on another
   computer, on an unmerged branch or in an uncommitted draft is not taken
   twice). Slug: short kebab-case.
2. Create `intents/<id>-<slug>/intent.md` from the template with its headings
   `## Problem`, `## Outcome`, `## Constraints`, `## Type-specific questions`
   and `## Assumptions I made`, keeping only this type's question block.
3. Create `metadata.yml` from `intents/_templates/metadata.yml`: id, slug,
   type, `status: draft`, title, `review_tier` from `REVIEW-POLICY.md`'s path
   table for the files the work will likely touch (raise to `reviewed` for a
   feature implementing a new rulebook rule; otherwise leave it empty so the
   path table decides), links (related work only), `blocked_by:` for each
   hard prerequisite ("cannot be built correctly until that intent is
   merged"), one per line as `<id>    <reason>` (ask in the question round if
   the material hints at one; it is not a gate; say in your report what you
   recorded) — and for a fix, `follows_up: <id>` naming the
   intent whose change introduced the defect when you can tell (check
   `git log -S` / `git blame` on the faulty line). That key, not `links:`, is
   how the scan counts follow-ups per review tier, so only set it for a real
   cause. For a fix also write `found:`: the earliest time the material
   gives (a review's or report's date, the owner's words), else now; UTC to
   the minute (`YYYY-MM-DDTHH:MMZ`), or a date when only the day is known;
   never a person. It is a fact, not a gate, and is what the scan's time to
   restore starts from. **Leave every gate empty.** Set `holder:` to the `whoami` result.
   The holder is written on `main` with the drafting commit, never by a branch.
   The draft (`intent.md` and `metadata.yml`, with `holder:`) is committed on
   `main` by step 4's claim, so spawn never has to carry it into a branch;
   do not commit it yourself.
4. **Claim the id** before you write anything else that cites it (no other
   file, no branch, no worktree). Run `npm run claim -- <id>` in the main
   checkout: it commits the folder alone on `main` with the message
   `§<id>: intent drafted (by /intent; claimed by <handle>@<computer> <stamp>)`
   and pushes `main` once, without force. `/intent` claims its id: asking for `/intent` is the request to commit the new intent's folder on `main` and push `main` once, without force, under `npm run claim`'s checks (§111). With `--no-claim` in the
   request, run `npm run claim -- <id> --commit-only` instead: the folder is
   committed and not pushed. Do not run `git commit` yourself. If the claim
   call is rejected for a reason other than a race (a hook, a permission), report
   claim's own output as it printed it (git's message and the retry command)
   and stop. If the claim call itself is denied (it never ran), report the
   unclaimed sentence; if claim refuses or fails, report its own output, then
   the unclaimed sentence:
   `§<id> is unclaimed: the other computer may take
   the same id. Claim it with npm run claim -- <id> before you start its spec or
   plan.` and stop there: look for no other route (another tool, a script, a
   subagent). The claim may renumber the draft; use the id it reports from here on.
5. There is no queue row to add: `npm run queue` is generated from the
   `metadata.yml` you just wrote, and lists the intent under Queued once it is committed.
   Your report may propose an autonomy level (`intents/README.md` → "The
   autonomy level"); the proposal records nothing, and `autonomy:` stays empty.
6. If the material came from a GitHub issue, offer to post the sharpened
   problem statement back to it — don't post without a yes.

## 5. Validate against the template

Check the draft for:

- Problem states a problem, not a solution.
- Outcome is checkable by someone else.
- Constraints quote the rulebook where a rule is involved (path + passage).
- Fix: has a reproduction and names the failing-first test.
- Adjustment: blast radius really is small.
- Assumptions are listed, not buried.

Report first the claimed id, and `renumbered §<old> → §<new> (§<old> was claimed from <other holder> first)` when the claim renumbered (or the unclaimed sentence above). Then the folder path and the type and why. Next step (with the final id): a maintainer accepts by setting
`intent_accepted: <stamp>` in metadata.yml (`YYYY-MM-DDTHH:MMZ <handle>@<computer>`),
or says yes.
Next skill: `/spec <id>` for a feature, `/build-plan <id>` for a fix or refactor.
