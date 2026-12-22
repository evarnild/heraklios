<!-- generated-by: heraklios/spec@0.2.0 -->
# §130 spec — Sampled changes are read after merge by a fresh agent, and a maintainer judges its account

Accepted intent: [intent.md](intent.md)

Written against `main` at `7a058903`. **§116** (autonomy levels, `in-review`) was read on
`feat/116-autonomy-levels` at `47b757cb`. It already adds an owed-read inbox item, a third run
kind and a push that waits for owed reads, so this spec builds on it (`blocked_by: 116`, see
Assumptions). §126 (`inbox-lib`, `inbox-io`, `REVIEW-POLICY.md`), §128 (`/auto`, `/review`,
`/drain`, pass 4) and §129 (the passes) overlap in text only. "A maintainer" is anyone in
`maintainers.yml`. The behaviours are written as if every recommendation below is taken; a line
that depends on one is marked *(Q<n>)*.

## Decisions

What you decide: Nothing open: Q1-Q5 are answered below.

### Open questions

**Q1. When does a sampled read run?** (B2, B11)
a) `/sample <id>` when a maintainer asks, and by itself at the end of a `/drain`, at most two per drain · b) only `/sample <id>` · c) by itself after every delivery that is sampled
Recommend a: b relies on somebody asking, which is how all 16 were missed; c adds a heavy step to a delivery you are waiting on. → taken: a

**Q2. Which of the 16 owed reads are still owed?** (B1)
a) the six reviewed since §104 made the report replace the diff read: §105, §108, §109, §117, §121, §122 · b) none of them, counting from §116's merge (what you settled for §116's inbox, its G5) · c) all 16
Recommend a: five of the six are under 170 changed lines, and they give a first answer on whether reviews miss defects. It replaces G5's cut-off; one combined inbox item avoids the flood G5 was about. → taken: a

**Q3. Does the rate change, now that a read costs tokens and not your time?** (B12)
a) no: every 3rd auto-run, every 5th manual, and §116's every 2nd auto-delivered change · b) every 2nd auto-run change · c) every change
Recommend a: nothing has been measured yet. Look again when ten results are recorded; the scan shows found out of read. → taken: a

**Q4. What does a confirmed CRITICAL or HIGH do, beyond the fix intent?** (B10)
a) the coordinator proposes one change to the checker (a pass, a rule, or the path to Reviewed) and you decide · b) the same, and the next change to those paths is sampled automatically · c) the path moves to Reviewed at once
Recommend a: one defect is one data point, and the policy says only an edit to it changes a tier. → taken: a

**Q5. Where is the account kept? The repo is public.** (B8, B9)
a) outside the repo until you judge it, then committed as `sample.md` with your result; a security defect is committed as one neutral line until its fix is delivered · b) a private page, as for the live check, and only the `sample-result` line in the repo · c) committed as soon as the agent finishes
Recommend a: nothing unjudged is published, and the other maintainer can still read the record. c would publish unchecked claims at the next push. → taken: a

### Weak points

- The reading copy holds no review file, but the agent has a shell and could open the main checkout by path. Only its brief forbids that.
- `intent.md` and `spec.md` can carry traces of the review: §109's `intent.md` records "Finding 3 (3a)" and "rework round 2", and a spec's amendments may cite `review r2 F3`. They are given as merged, because they are the contract.
- "Clean" cannot be verified. The coordinator can only check that the account covers every changed file.
- The reader is probably the same model as the reviewer, so it may share its blind spots.
- An account is visible only on the computer that ran the read, and a result only after `main` is pushed. Two computers can read the same change twice.
- Whether a test file runs in a copy without `.git` was not tried. B5's baseline rule covers a file that does not.

### Answers and amendments

- 2026-12-22T14:45Z eric@new-lenovo: "130 all recommended, spec accepted 130" — Q1 a, Q2 a (replaces §116's plan G5), Q3 a, Q4 a, Q5 a.
- A1 2026-12-22T14:54Z eric@new-lenovo: "130 G1 a G2 a" (plan G1) — B9: a withheld account is published once its fix is delivered, by `--publish`.
- A2 2026-12-22T14:54Z eric@new-lenovo: "130 G1 a G2 a" (plan G2) — B11: only a `/drain` that names no ids runs reads.

## Sources that apply

Kit tooling:

| Source | What it settles |
| --- | --- |
| `REVIEW-POLICY.md` → "Against rubber-stamping" | "gets a full diff read by you after merge"; "Anything you find that the checker missed is a defect in the checker: add a pass or a rule here, or move the path to Reviewed"; "A sampled read is not a gate." The first is replaced, the others stay |
| `REVIEW-POLICY.md` → "Live checks", Independence | "A fresh agent that sees only the spec and the steps is not someone else in the sense of a different mind, and this policy does not claim it is." |
| §104 spec B8, B9 | both tiers are sampled; the `sample-result:` forms; the commit `§<id>: sampled read recorded` |
| §113 spec B9 | delivery sets `sampled:` from the delivery order (`scripts/main-sync.mjs` `sharedCountEdits`) |
| §116 spec B12-B14, plan G5 (branch) | the `auto-delivered` kind; "Owed reads are listed and block the push"; the undo; inbox items only from §116's merge on |
| `scripts/scan-lib.mjs` | `SAMPLE_EVERY = { auto: 3, manual: 5 }`; `parseReviewFields` reads `sample-result:` and `diff-read:` from the header only; `sampledReads` counts results |
| `scripts/intent-check-lib.mjs` `checkReviewHeaderValues` | accepts only `clean` or `found — <what>` |
| `scripts/inbox-lib.mjs`, `inbox-io.mjs` | the inbox; on `main` nothing in it reads `sampled:` |
| `scripts/claim-lib.mjs` `recordOnly` | a claim pushes every unpushed commit that touches only `intents/`, so a recorded result goes public with the next claim or delivery |

State at `7a058903`: 16 delivered intents have `sampled: yes` in the current header (§36, 58, 62,
72, 76, 89, 92, 95, 100, 102, 105, 108, 109, 117, 121, 122). None has a `sample-result:`.

## Behaviour

**What is owed**

- **B1** *(Q2)* A sampled read is **owed** when, on `main`, the intent has `merged:` set and its current review header says `sampled: yes` and `diff-read: not-needed`, with no `sample-result:`. A review with no `diff-read:` line (before §104) is not owed. One with `diff-read: needed` is not owed either: a maintainer read that diff. An owed read is **due** until an account exists on this computer, then **waiting for judgement**.

**The read**

- **B2** *(Q1)* `/sample <id>` (new skill, coordinator only) runs B3 to B8 for one owed intent. With no id it lists what is owed. It refuses an intent that is not owed, saying why. It needs no gate and records none.
- **B3** `npm run sample -- <id> --prepare` creates `../heraklios-wt/samples/<id>/`, beside the worktrees and outside the repo:
  - `copy/`: the files of the merge commit named by `merged:`, exported without `.git`. Under `intents/` it holds only this intent's `intent.md` and `spec.md` (if any), `intents/README.md` and `_templates/`. This is an allow-list, so a new kind of review file is left out by default;
  - `change.diff`: first parent against merge commit, without `intents/`;
  - `files.txt`: the changed files with their line counts.

  It adds no worktree, branch or ref, and changes nothing in any checkout. It refuses if the folder exists or `merged:` is not a two-parent merge.
- **B4** A new agent, `heraklios-sampler` (Claude, with a Codex twin), does the read. Its brief holds only that folder's paths, the intent's id and title, and the safety rules. It is told not to open the main checkout, any worktree, or any `review.md`, `review-history.md`, `konmari.md`, `plan.md` or `metadata.yml`. It is not given the verdict, the findings or the list of passes.
- **B5** It reads every changed file against the intent and the spec, and looks for what is wrong or unproven. It may then run **at most three probes** inside `copy/`: a one-line mutant or a small script, run against the related test files only, never the full suite. It installs with `npm ci` there first, never a junction. A probe counts only if the same test files pass in the copy before the change.
- **B6** It writes `account.md` in the folder:
  - a first line: `Read by an agent (heraklios-sampler), not by a person.`;
  - `proposed: clean` or `proposed: found — <what>`;
  - `## Findings` (`S1 · HIGH file:line`, what is wrong, how to see it; severities as in the policy);
  - `## Probes`, `## What I read` and `## Not read`.

  It writes nowhere else, commits and pushes nothing, and records nothing.
- **B7** The coordinator then checks the account. It reproduces every CRITICAL and HIGH finding, and one other if there is one, inside `copy/`. Only then does it open `review.md` and `review-history.md`, and it marks each finding in `checked.md`:
  - `missed`, or `known (r<n> F<m>)` when the review already names it;
  - `confirmed`, `not confirmed` or `not re-run`;
  - `still on main` or `fixed since (§<n>)`.

  It also names any changed file missing from "What I read". It never edits `account.md`.
- **B8** *(Q5)* It reports the proposed result, the findings marked `missed` and `confirmed` first, the path of the account and the words to say. A read that fails or is interrupted records nothing and stays due; `npm run sample -- <id> --discard` removes its folder.

**The judgement**

- **B9** *(Q5)* On a maintainer's words naming the id ("sampled read §105 clean", or "sampled read §105 found — <what>"), the coordinator runs `npm run sample -- <id> --record "<result>" --words "<their words>"`. In one commit on `main`, `§<id>: sampled read recorded`, it:
  - adds the `sample-result:` line to the header of `review.md`, every other byte unchanged;
  - adds `sample.md`: the account, the coordinator's marks, and `judged: <stamp> by-agent <who>` with the words, local paths replaced as `/live-check` does.

  It does not push. It then deletes the folder, or names it for deletion by hand. It refuses a result `check:intent` would reject, an intent that is not owed, and a missing account. `--own-read` records a maintainer's own read without an account, and `sample.md` then says a person read it. With `--withhold`, for a defect that lets someone else read, write or run something on a maintainer's computer, `sample.md` and the result say only `found — security defect, details withheld until the fix is delivered`, and the folder is kept. Once the fix is delivered, `npm run sample -- <id> --publish --words "<their words>"` replaces the neutral `sample.md` with the full account in a second commit and removes the folder; the `sample-result:` line stays, and `npm run sample` lists withheld folders until then *(A1)*.
- **B10** *(Q4)* After `found`, the coordinator offers `/intent --fix` with `follows_up: <id>` for each defect still on `main`, and runs it only when asked. For a withheld defect the fix intent stays neutral too. For a confirmed CRITICAL or HIGH that the review missed, it also proposes one checker change, written in `sample.md` under `## What the review should have had`. Nothing changes a tier, a pass or the rate by itself.

**Where it shows**

- **B11** *(Q1)* `/drain`, when it names no ids *(A2)*: when no intent can move, it runs due reads one after another, at most two per drain, auto-delivered changes first and then the oldest merge. Each read is a heavy step (it installs and runs tests). A read never delays a run or a stop.
- **B12** *(Q3)* The rates, `--sample-due` and the slot set at delivery are unchanged.
- **B13** `npm run inbox` (and so `npm run sessions` and the orchestrator) shows:
  - one item per account waiting for judgement: the proposed result and the account's path, `say: sampled read §<id> clean` (or `found — <what>`);
  - one item for all due reads, naming the ids, `say: /sample <first id>`.

  Both rank last, except for an auto-delivered change not yet pushed, which keeps §116's rank before `push main`. This replaces §116's cut-off *(Q2)*, and its push refusal says `/sample <id>` when there is no account.
- **B14** `npm run sdlc:scan` prints `Sampled reads: <n> read · <c> clean · <f> found · <d> owed (§…) · <o> not owed (reviewed before §104)`, replacing §116's "unrecorded" count. `/grid` copies found out of read.
- **B15** A sampled read is not a gate, and this change adds no block. §116's own rule stands: "push main" waits for the result of an auto-delivered change. "undo §<id>" also works after a result is recorded: the undo reverts the `sampled read recorded` commit together with the delivery.
- **B16** The policy, `/review`, `/auto`, `/drain`, `sdlc.md`, `CLAUDE.md`, `intents/README.md` and `README.md` say that a fresh agent reads and a maintainer judges. None still promises a full diff read by you, and none calls the agent's read a person's.

## Interpretations

- "Reports what the review missed": an agent that has not seen the review cannot know that. It reports what is wrong; the coordinator works out what was missed (B7).
- "The merged diff" is the merge commit against its first parent: what `main` received, KonMari commits and conflict resolutions included.
- "The review rounds" include `plan.md`, whose Progress section records the reworks, and `metadata.yml`, which holds `auto_round`.
- `found` means a maintainer accepts at least one defect that the review does not name, at any severity. A finding the review already lists does not make a read `found`.

## Acceptance criteria

- **AC1 (B1)** — `scripts/sample-lib.test.mjs`: owed, due and waiting over a table of headers (each `diff-read:` form, no line, a result present, not merged). Over a fixture of the 16 headers it gives exactly the six ids.
- **AC2 (B3)** — `scripts/sample.test.mjs` (temp sandbox): the intent folder holds all six artefacts, a `live-check/` folder and an unknown file. The copy's `intents/` holds exactly the allowed files, `change.diff` names nothing under `intents/`, and a git command in the copy fails. `git worktree list`, the refs and `git status` are the same before and after. An existing folder and a non-merge commit are refused.
- **AC3 (B9)** — the same file: `--record` makes one commit touching only `review.md` and `sample.md`, with every other byte of `review.md` unchanged (LF and CRLF), and the bare origin is unchanged. Each refusal changes nothing. `--withhold` leaves no finding text in the commit and keeps the folder. `--own-read` says a person read it.
- **AC4 (B8, B9)** — the same file: `--discard` and `--record` remove only `samples/<id>/`, not `samples/1<id>/` or `live-checks/`.
- **AC5 (B13)** — `scripts/inbox-lib.test.mjs` and `inbox-io.test.mjs`: one judgement item per account, one combined due item, their words and ranks, and nothing once a result is recorded.
- **AC6 (B12, B14)** — `scripts/scan-lib.test.mjs`: the new counts; the existing `sampleDue` tests pass unedited.
- **AC7 (B15)** — `scripts/deliver-auto.test.mjs` (§116's): an auto-delivered change with a recorded result is undone without a conflict, and "push main" goes through once a result is recorded.
- **AC8 (B2, B4-B7, B10, B11, B16)** — `scripts/sample-docs.test.mjs` on the real files: both agent files carry the forbidden list, the first line of the account and the three-probe limit; `/sample` opens `review.md` only after the account; `/drain` names the read as a heavy step with its limit; no file in B16 matches `full (diff )?read`. `push-rules-docs.test.mjs` lists the new agents among those that never push.
- **AC9 (B4-B8)** — manual trial, by the coordinator before the merge: a general-purpose agent told to follow the new agent file reads §109 (agent types load from the main checkout, `docs/runbook.md` §7). `review.md` records that the account has B6's form, how many findings it has, and whether it names the gap that later became §121. Finding that gap is not required. The account waits for the maintainer's judgement like any other.
- **AC10** — `npm run verify` green with lint warnings at or under the cap; `npm run check:intent` PASS.

## Non-functional

Kit tooling:

- **Git safety:** `--prepare` and `--discard` write only under `samples/<id>/`. `--record` makes one commit on `main`, from the main checkout, and never pushes. Tests run in a temp directory.
- **Records others read:** `sampled:` and `sample-result:` keep their forms and meaning. New: `sample.md`, the `samples/` folder, two inbox kinds. Changed: the scan's "Sampled reads" line.
- **Size and lint:** new `scripts/sample-lib.mjs`, `sample-io.mjs` and `sample.mjs`, each under 500 lines, no new warnings. `inbox-lib.mjs` is 201 lines and `scan-lib.mjs` 235 on `main`.
- **Same words in several files:** the sampling sentence in `REVIEW-POLICY.md`, `sdlc.md` (twice), `/review` and `/auto` (steps 8 and 11), pinned by AC8. The `/drain` authorisation sentence, identical in four files, is not touched.
- **Skill versions:** new `sample` 0.1.0; `auto`, `review`, `drain` and `grid` take the next free version after §116, §128 and §129.

## Out of scope

- The review passes (§129), and any automatic change of tier or rate.
- Reading the ten sampled changes from before §104.
- Sharing an unjudged account between computers.
- Full-suite or e2e runs by the reader.
- Correcting `sampled: yes` where delivery sets it on a `diff-read: needed` review (B1 ignores it).

## Assumptions I made

- **`blocked_by: 116`.** B13 to B15 change code that exists only on its branch (`readOwed`, the owed-read item, the push refusal, the undo). Built first, §130 would add a second item for the same read, with another cut-off.
- **A new agent, not `heraklios-reviewer`** (open question 1). The reviewer's file tells it to read the whole intent folder first and to apply the ten passes, the opposite of this brief.
- **Reading plus three probes** (open question 2). Reading alone leaves "no test would catch this" unproven; a full mutant pass repeats the review.
- **You read the coordinator's short report first**, then the account (open question 4).
- **The probes do not need §128's `npm run mutant`.** It keeps its record in the git directory, which the copy does not have, and the copy is thrown away.
- **Live check owed under rule 3, commands only:** a real `--prepare` on §105, the inbox before and after an account exists, and `--discard`, with `git status` and `git worktree list` unchanged. `--record` is not run on the real `main`.
