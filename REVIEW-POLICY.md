# Review policy

How a change to heraklios gets reviewed before it merges into `main`. The
`/review` skill and the `heraklios-reviewer` agent both run exactly these
passes; changing this file is itself a **Reviewed**-tier change.

Merges are local (`git merge` on `main`, then push). There is no PR: the
review report lives in `intents/<id>-<slug>/review.md` and is updated in place
as the change evolves. Its verdict line is what you act on.

## Tiers

Effort matches what a mistake would cost. Three inputs decide the tier, in
order — **nothing lowers a tier automatically**; only editing this file does.

1. **Paths** (table below) set the default — the highest tier any touched path asks for.
2. **The intent** can raise it: `review_tier:` in `metadata.yml`, and any
   *feature* that implements a new rulebook rule starts at Reviewed.
3. **The report** can raise it: any CRITICAL/HIGH finding, or a "Not checked"
   item that bears on rule correctness, escalates to Reviewed.

You may escalate by hand at any time without a reason.

**The owner reads the report, not the diff, at every tier (§104).** The tiers
decide how much the agents do, not whether you read code at merge. A Reviewed
change gets more from the agents instead of a read from you: the report
quotes every risky hunk under `## Read before approving`, and a second,
fresh reader checks each one. The paths that ask for Reviewed (save format,
undo, rule tables, this file, the skills) are the ones where a mistake costs
most, so they get that extra care, not a lighter one. The one exception is a
report whose header says `diff-read: needed — <reason>`: see "What `escalate`
means" at the end of "The report".

| Tier | What happens | What you do | Paths / changes |
| --- | --- | --- | --- |
| **Automated** | `npm run verify` + `npm run check:intent` green → merge | nothing beyond merging | `intents/**` artefacts only; `docs/**` except `docs/research/**`; `README.md` wording that changes no documented rule |
| **Attested** | `/review` runs every pass and writes `review.md` | read the report, not the diff; if you agree with its scope, merge | `src/ui/**`, `src/scenes/**`, `src/map-editor/**`, `src/engine/**` not listed below, tests-only changes, `scripts/**` not listed below, build config |
| **Reviewed** | same report, plus `## Read before approving`: every risky hunk quoted, each with a second reading by a fresh reviewer | read the report, including `## Read before approving`, then merge; no diff read unless the header says `diff-read: needed` | save format (`src/engine/saveGame.ts`, `src/ui/saveStorage.ts`); undo (`src/engine/history.ts`); rule tables (`src/data/combatTable.ts`, `navalRamming.ts`, `navalBoarding.ts`, `units.ts`, `terrain.ts`); `src/data/map.ts`; `docs/research/**`; this file; lint guardrails — an `eslint.config.js` change that loosens a rule, a `package.json` `lint` script change that raises or removes `--max-warnings`, a new `eslint-disable` comment in `src/`; `.claude/agents/**`, `.codex/agents/**`, `.claude/skills/**`; `.claude/settings.json` (its hooks run on every session); the scripts that push, delete, merge or rebase (§129; their tests stay Attested): `scripts/deliver.mjs`, `scripts/deliver-lib.mjs`, `scripts/deliver-cleanup.mjs`, `scripts/deliver-evidence.mjs`, `scripts/main-sync.mjs`, `scripts/main-sync-lib.mjs`, `scripts/push-branch.mjs`, `scripts/push-branch-lib.mjs`, `scripts/update-branch.mjs`, `scripts/update-branch-io.mjs`, `scripts/update-branch-lib.mjs`, `scripts/claim.mjs`, `scripts/claim-lib.mjs`, `scripts/branch-copy-io.mjs`, `scripts/branch-commit-io.mjs`, `scripts/spawn-intent.mjs` |

**Approving means:** "I read the report and the hunks it quotes, I accept its
scope — including the Not-checked list — and I take responsibility for this
change." If in doubt, read the code; nothing stops you. The AI missing
something is not a defence.

### Prerequisites — why Attested is available here at all

- a context file the checker reads (`CLAUDE.md`);
- a meaningful test suite (engine/data, plus the fuzz harness) run by one
  command (`npm run verify`);
- this written policy.

If `npm run verify` stops running the tests, or a module loses its tests,
the Attested tier is suspended for those paths until it is restored.

`src/scenes/**`, `src/ui/**` and `src/map-editor/**` have no test suite.
They stay Attested because a **live check** (below) stands in for it: a
change there cannot merge until you have approved its live-check result. Reading the diff would not
show that it runs, so moving them to Reviewed would not close the gap.

### Against rubber-stamping

- **Sampling.** Every fifth approved manual change, and every third approved
  auto-run change (a review whose header says `run: auto`; the two kinds are
  counted separately, and a review with no `run:` line counts as manual),
  gets a full diff read by you after merge. "Approved" counts attested and
  reviewed changes together (`attest` and `escalate` verdicts, §104 B8); a
  change whose header says `diff-read: needed` already had its read and is
  not counted. Escalated reviews from before §104 carry no `diff-read:` line
  and count toward the counter from §104 on, which moves where the next sample
  falls, not the rate (1 in 5 — volume here is low, so
  1 in 20 would never fire; 1 in 3 for auto, which has no owner prompt
  between its steps). `npm run sdlc:scan -- --sample-due <auto|manual>
  --exclude <id>` says whether the change under review is the one (it counts
  the reviews on `origin/main` as last fetched too, so run `git fetch -q origin`
  first; the answer is a forecast). Mark it
  `sampled: yes` in its `review.md`. Delivery records the slot: it recounts on
  the merged `main` and sets `sampled:` in the bookkeeping commit (§113 B9),
  because two computers deliver in an order only `main` knows. Anything you find that the checker
  missed is a defect in the checker: add a pass or a rule here, or move the
  path to Reviewed.
- **A sampled read records what it found (§104 B9).** When you report a
  sampled read, the coordinator writes a header line `sample-result: clean`
  or `sample-result: found — <what>` in that intent's `review.md` on `main`
  (committed as `§<id>: sampled read recorded`; `npm run sdlc:scan` lists
  them). A defect found opens a fix intent with `follows_up: <id>`, as
  before. A sampled read is not a gate.
- **Quality per tier.** `npm run sdlc:scan` (and so `/grid`) counts, per
  tier and per run kind (`auto` | `manual`), follow-up fixes — fix intents whose `follows_up:` names the
  intent whose change caused the defect, which `/intent` sets when the cause
  is known — and
  reverts whose subject names the reverted `§`. If attested changes need
  follow-ups more often than reviewed ones, the boundary is wrong — move it.
- **Time-to-approve is not tracked.** Fast approval is not the goal.

## Live checks

Some behaviour only shows when the thing runs. A **live check** is a run of
the game in the browser, a hook in a real session, a command: done by a fresh
`heraklios-live-checker` agent, which records evidence, and **approved by
you** before the merge (§104).

- **When one is owed.** `/review` sets `live-check: owed` when any of:
  1. the diff touches `src/scenes/**`, `src/ui/**`, `src/map-editor/**`,
     `src/main.ts`, `index.html`, `map-editor.html` or `vite.config.ts`;
  2. the diff touches `.claude/settings.json` (hooks run in every session);
  3. a "Not checked" item is runtime behaviour only a live run can show —
     browser behaviour, hooks, a real `npm ci`, a dev-server path. The
     report names which item.

  Otherwise `live-check: not-needed`. A change to `src/engine/**` or
  `src/data/**` alone is never owed by rule 1, but can be by rule 3.
- **When the smoke suite stands in.** `npm run e2e` (the browser smoke
  suite, `e2e/`) may replace a live check only when all of these hold: it
  is owed by rule 1 alone; the changed behaviour is already covered by a
  named scenario; the change is neither new behaviour nor visual; and
  `/review` ran `npm run e2e` itself and it passed. Then `/review` sets
  `live-check: not-needed`, naming the scenario and the run, and no live
  check runs at all. Anything else stays `owed`. You can always set it back
  to `owed`; at the Attested tier that is part of reading the report.
- **`/review` runs the suite** whenever the diff touches `src/scenes/**`,
  `src/ui/**`, `src/main.ts` or `e2e/**`, and reports the result under
  "Verified myself". A failing scenario is a finding.
- **What the report says.** When owed, `## Live check` lists concrete
  steps: the command (`npm run dev`, or the worktree's port), the test-mode
  shortcut or seed to start from, what to do, what you should see. When not
  needed, one line saying why. Each step carries one tag:
  - `agent`: the agent does it and the evidence settles it (a text, a state,
    a refusal, a file, an exit code);
  - `agent, owner judges`: the agent does it and records it; you judge the
    evidence (how it looks or moves: "acceptably sharp", "as smooth as",
    "enough map visible");
  - `owner only`, with its reason (next bullet).
- **What only you can do.** A step is `owner only` when it needs: an
  interactive Claude Code session, its permission prompts or its hooks as
  they fire in that session; your own settings or machine state outside the
  repo and its worktrees (`~/.claude/settings.json`, other installed
  programs); launching a real Claude session (the orchestrator's
  Implementer, Review or Auto, any `/api/sessions` call), in any checkout; a
  judgement you, having seen the evidence, say the evidence cannot settle; or
  anything outside the agent's safety rules (below). Everything else is the
  agent's, including the orchestrator page and its gate buttons in a
  disposable clone whose push URL is disabled.
- **Who runs it.** `/live-check <id>` (coordinator only; `/auto` calls it)
  launches a fresh `heraklios-live-checker`. Its brief holds only: the
  intent's `spec.md` acceptance criteria (or, if the spec has none, `intent.md`'s
  outcome), `review.md`'s `## Live check` section, the worktree path and its
  dev port, the commit to check and the evidence folder. It is told not to
  read the diff, `plan.md`, `konmari.md` or the rest of `review.md`, and it
  never edits the worktree's tracked files. It starts the dev server itself
  and drives the page with a scratch Playwright script outside the repo; for
  a step that is a command, it runs the command. It runs after the KonMari
  step, so it checks the tidied code, and alone: heavy steps are staggered.
- **What it records.** Per step: the tag, what it did, what it saw, `pass`,
  `fail` or `not done (owner only)`, and the evidence: at least one
  screenshot per `agent` step that shows something on screen, and a
  recording for every step about motion or timing. The files live in
  `../heraklios-wt/live-checks/<id>-r<round>/`, outside the repo, with a
  short `result.md`. They are not committed as they are: the coordinator
  commits a copy (see below), so the other maintainer can read what they
  approve.
  `npm run deliver` deletes the folder when the intent is delivered; anything
  else worth keeping is copied into the repo first (as `docs/live-check-examples/`).
  The coordinator's fallback evidence page (no artifacts server) is not in
  that folder either: it is committed under `intents/<id>-<slug>/live-check/`.
- **Its safety rules.** Those of `/auto` step 10, plus: it never touches a
  real `saves/` folder; never pushes from any checkout, and sets a clone's
  push URL to `DISABLED` before anything else; never launches a Claude
  session; never edits `~/.claude/` or any settings outside the clone; never
  records a gate; stops only the processes it started.
- **The coordinator publishes the result.** It re-runs at least one `fail`
  step and one `pass` step itself, to check the agent's account (a mismatch
  is the `live check mismatch` stop). It then publishes a **private** page: the
  intent, the commit checked, one block per step (tag, who did it, what was
  done, what was seen, result, screenshots and recordings), and the
  owner-only steps with their instructions. It writes the summary into
  `review.md`'s `## Live check` (a `result:` line, one line per step with its
  tag and result, the page link) and commits it on the branch, on top of the
  reviewed commit. The same commit carries a **committed copy of the
  evidence** in the intent folder (§110 B13): `live-check/result.md` (the
  agent's account, local paths replaced by `<worktrees>` and `<home>`) and the
  fewest screenshots that show each judged step, scaled to at most 1280 px
  wide, as `live-check/step-<n>-<what>.png`, at most 3 MB in all. `## Live
  check` links them by relative path beside the private page's link.
  Recordings stay out. A private claude.ai page is private to the account that published it;
  the committed copy can be shared.
- **A failed step is a finding.** A step the agent marks `fail` and the
  coordinator's re-run confirms becomes a finding of the round: "Needs
  rework:" when an AC or the step's "you should see" says what is right,
  else "Needs decision:". A step the agent could not do for a reason outside
  "What only you can do" (the page would not load, a click could not be
  placed) is reported as `not done` with the reason and becomes an `owner
  only` step; it is not a defect.
- **Independence.** The old rule wanted a check by someone other than the
  model that wrote and reviewed the code. A fresh agent that sees only the
  spec and the steps is not someone else in the sense of a different mind,
  and this policy does not claim it is. It does not share the author's or the
  reviewer's reading of the diff, and you judge its evidence.
- **Who records it.** A maintainer approves the result, then `live_checked: <stamp>`
  goes in `metadata.yml`, like the other gates: written by that person or the
  orchestrator's button (`YYYY-MM-DDTHH:MMZ <handle>@<computer>`), or by an
  agent on their words in the conversation (`YYYY-MM-DDTHH:MMZ by-agent
  <handle>@<computer>`, with the page link). Any maintainer may approve it,
  including one who did not hold the intent; they read the committed copy. When another person holds the intent, say so and get a confirming yes before recording (`intents/README.md` → "Any maintainer, any gate"). **`live_checked:` means: "I
  read the live-check result, did the owner-only steps, and approve it."** An
  agent's run is the check's evidence; your approval is the gate. If the
  evidence for an `agent, owner judges` step is not enough, say so and that
  step becomes `owner only`, to run in the game. If you find a defect, leave
  the date empty and send the change back to rework (or open a fix intent if
  the defect is out of scope).
- **Enforced.** `npm run check:intent` fails while the current review says
  `owed` and `live_checked:` holds no date. A live check does not
  change the verdict.

## Merging

An agent merges into `main`, pushes, deletes a branch or removes a worktree
**only when a maintainer explicitly asks for that action in the current
conversation**, never on its own initiative. One exception (§112): "pushes"
does not cover the intent's own branch through `npm run push-branch -- <id>`
(never forced, never `main`, never another branch, never a raw `git push`),
which spawn, the coordinator and the implementer run as `CLAUDE.md` says. The
live checker still never pushes. A second exception (§123): merging `main` into an intent's own branch through `npm run update-branch -- <id>` is not a merge into `main`; the coordinator runs it at `/auto`'s update points on the maintainer's `/auto` or `/drain` message, and a maintainer's "update <id>" asks for it once. A request covers the change it
names and does not carry over to the next one. "Go ahead" in reply to a
summary that proposed the merge counts; a standing instruction from an
earlier session, a memory or a `CLAUDE.local.md` brief does not.

A second exception (§111), narrow: `/intent` claims its id: asking for `/intent` is the request to commit the new intent's folder on `main` and push `main` once, without force, under `npm run claim`'s checks (§111). A later `npm run claim` by an agent, a hold
or abandon push, needs a request that names it.

Before the merge check, `review.md` and any `live_checked:` date are
**committed to the branch**: the check reads the branch from git, so an
uncommitted report or date is invisible to it. (`check:intent <branch>`
run inside the branch's own checkout fails while either has uncommitted
changes.)

Asked to merge, it first checks, and refuses naming the one that failed:

1. the verdict in the branch's **committed** `review.md` (`git show
   <branch>:intents/<id>-<slug>/review.md`, never a copy on disk) is
   `attest` or `escalate`; its `reviewed-commit` is an ancestor of the
   branch (`git merge-base --is-ancestor`), so a rebase since the review
   means a new round; and every commit after it touches only that
   intent's `review.md`, `review-history.md`, `metadata.yml`, `konmari.md` or a file under its own
   `live-check/` folder (the committed evidence copy, §110 B14, and §109's fallback evidence page, which step 4 of `/live-check` commits there) (`git log
   <reviewed-commit>..<branch>` with each commit's files): recording the
   review and the live check happens on top of the reviewed commit, anything
   else is unreviewed. The one exception is the KonMari step (§61): a commit
   whose hash `konmari.md` lists under `## Tidied` or `## Reverted` (the
   `§<id> konmari:` tidy-up commits and, for a `discarded` outcome, their
   `git revert` commits) is also accepted, provided it touches nothing else
   inside the intent's folder than `konmari.md`. A second exception (§123): the commits are read along the branch's first-parent
   line (`git log --first-parent <reviewed-commit>..<branch>`), and a merge commit on it is accepted when it is a clean update from `main`: exactly two parents; its second parent is an ancestor of the `main` delivered to
   (or, for commits §113 rebased, `git merge-tree --write-tree main <p2>` exits 0 and prints `main`'s own tree: <p2> brings nothing `main` lacks); and `git merge-tree --write-tree <p1> <p2>` is clean with the merge's own tree.
   Any other merge commit, or any other commit, still blocks;
2. `npm run check:intent <branch>` reports PASS, or ROUTE with the reason
   already stated in `review.md`;
3. no live check is owed without `live_checked:` recorded (`check:intent`
   covers this);
4. no finding or surviving mutant of the current round is open
   (`open-findings`; "The report" → "Closing a finding", §129).

Then it merges with `--no-ff`, runs `npm run verify` on `main`, and does the
bookkeeping: `merged:`, `delivered: <stamp>` (the person who asked, on the next
line) and `status: done` in `metadata.yml`; the bookkeeping commit's subject
names the same person. There is no queue row to move:
`npm run queue` is generated.

**When `main` moves on the other computer (§113).** A delivery fetches
`origin` first (a failed fetch stops it at `start`), and then brings `main`
up to date before it merges anything:

- `main` behind `origin/main`: `git merge --ff-only origin/main`, reporting
  the deliveries it brought in. A dirty file in the way stops it, naming the
  file. A changed `package-lock.json` stops it too (`run npm ci, then
  re-run`; deliver never runs `npm ci`).
- `main` diverged: the never-pushed local commits (non-merge) are carried
  over `origin/main` with `git rebase origin/main`, the same helper
  `npm run claim` uses; a conflict aborts the rebase and stops with the files,
  and a changed `package-lock.json` stops it at `start` (`run npm ci`, then
  re-run).
  A local merge commit of another delivery stops with
  `npm run deliver -- <that id>`; this delivery's own unpushed merge resumes.
  Nothing on `origin/main` is ever rewritten.
- An intent branch that is behind `main` is merged **as reviewed**, never
  rebased: `reviewed-commit` stays an ancestor, so rule 1 holds, and verify
  runs on the merge result. A merge that conflicts is aborted (`main` stays
  as it was) and stops with the paths, the `§<id>`s that touched them and the
  commands to run in the worktree (`git fetch origin && git rebase
  origin/main`, resolve, `npm run verify`, then `/review <branch>`: a new
  round). The one conflict deliver settles itself is the shared counts:
  `package.json` differing only in `--max-warnings` and
  `scripts/size-baseline.json` take the higher number, recorded in the merge
  message (`Resolved the shared counts: ...`).
- After the merge, verify runs, then the size budget's rules 1 and 2 on the
  merged tree (a file two branches pushed past 500 stops at `verify`, nothing
  pushed). The bookkeeping commit then lowers (never raises) the lint cap to
  the warning count verify printed and each baseline entry to what its file
  measures, and sets the review's `sampled:` to the slot the delivery order
  gives it (see "Sampling"); a verify output it cannot read leaves the cap alone.
- A push that is rejected because `origin/main` moved is retried: fetch,
  `git merge --no-ff origin/main` (`Merge origin/main into main (§<id>
  delivery, <stamp>)`), verify and the same checks again, a
  `shared counts re-checked` commit only if something changed, then the push,
  at most three times; then it stops at `push` and a re-run resumes. A verify
  that is red after merging `origin/main` stops at `verify` (with the
  `npm ci` line when `package-lock.json` changed) and pushes nothing; a re-run
  of a bookkept, unpushed `main` re-checks (verify, the budget, the shared
  counts) before it pushes, so a red `main` is never pushed. Every
  push is `git push origin main`: never forced, and no commit already made is
  rewritten.

A delivery request covers these moves of `main` (fast-forward, carrying local
commits, merging `origin/main`) and nothing wider; `--dry-run` still fetches
nothing and says how stale `origin/main` is. `OVERVIEW.md` and
`docs/sdlc-grid.md` are edited on an up-to-date `main` only, never on an intent
branch; `check:intent` routes a branch that touches either, and fails a branch
that raises the lint cap.

## Passes

A pass that does not apply has no row. The report names it on one line above
the table, for example `Do not apply: 3 (no game path), 11 (no merge of
main).` (the first line `npm run review:checks -- <branch>` prints). Each row
says `pass`, `findings`, or `not run` (with why); `not run` is for a pass that
applies and was not run.

| # | Pass | Runs |
| --- | --- | --- |
| 1 | Intent and plan match; also gives the reason for a ROUTE | always |
| 3 | Game: rulebook fidelity, engine/presentation boundary, game footguns | a game path changed |
| 4 | Tests prove the rule, and their setup is real | always |
| 6 | Numbers and citations | always |
| 7 | Documentation, and the same rule in several files | always |
| 8 | Guardrails and hygiene | always |
| 9 | Kit footguns | `scripts/`, `tools/orchestrator/`, `.claude/` or `.codex/` changed |
| 10 | Architecture | always |
| 11 | Merges from `main` | the branch holds a merge of `main` |

**2 and 5 are retired** (§129), and their numbers are never used again, so old
reports and citations keep their meaning. The `check:intent` output stays
pasted under `## Type check` and the reason for a ROUTE goes in the row of pass
1; the boundary and conventions check is part of pass 3.

**A game path** is any changed path that is not on the kit list: `intents/`,
`scripts/` except `scripts/unity-*`, `tools/orchestrator/`, `.claude/`,
`.codex/`, `docs/` except `docs/research/`, Markdown files at the root,
`maintainers.yml`, and the package, lint and test configuration
(`package.json`, `package-lock.json`, `eslint.config.js`, `vitest.config.ts`,
`playwright.config.ts`). A path nobody listed therefore runs pass 3.

- **1. Intent and plan match; also gives the reason for a ROUTE.** The diff
  does what `intent.md`'s outcome and `plan.md`'s subtasks say, nothing more.
  Unplanned scope is a finding. Refactoring mixed into a feature is a finding
  (guidelines §1.5), except the commits listed in the intent's `konmari.md`
  (pass 10). When `npm run check:intent` reports `ROUTE`, its row says
  "ROUTE, reason: …" (`npm run deliver` reads it there), or the type is
  re-declared.
- **3. Game: rulebook fidelity, engine/presentation boundary, game footguns.**
  *Rulebook:* Every rule behaviour checked against
  `docs/research/`, quoting the passage. Re-read the source yourself; don't
  trust a citation. Compare the French original where the transcription may
  be OCR-damaged. A quote silently tidied while cited is a finding. A rule
  fitted to the one worked example rather than the general sentence is the
  failure §18 made twice — look for it.
  *Boundary and conventions* (`CLAUDE.md`): rule logic
  in `src/engine`/`src/data` with tests; `GameState` mutations push history
  first; die rolls and phase changes stay undo boundaries; `GameState` shape
  changes update `saveGame.ts` + `saveStorage.ts` + `SAVE_VERSION`; every
  ambiguous-rule interpretation has a code comment. The layer and import
  boundaries beyond these conventions are pass 10's.
  *Footguns:* Drift state machine: every frame
  transition *returns* rather than falling through (§21's recurring bug).
  AI tiers: headless and AI-vs-AI play stay byte-identical where the change
  is meant to be presentation-only. Map editor: generated `map.ts` was
  regenerated, not hand-edited.
- **4. Tests prove the rule, and their setup is real.** Enumerate mutations from the
  diff, one per changed behavioural line; run each with `MSYS_NO_PATHCONV=1
  npm run mutant -- --file <path> --find <text> --replace <text>` (§128: it
  runs the full suite, guards the harness by checking that the file changed,
  and restores by copy; never `git checkout --`), confirm something fails, and
  end with `git status --short` clean. Report killed/survived per line. Fixes
  must carry a test that failed before the fix.
  In Git Bash keep `MSYS_NO_PATHCONV=1` in front: without it a `--find` or
  `--replace` that starts with `/` can be changed on the way in. In
  PowerShell leave it out. `no result` (exit 1) means a red run that named no
  failing test, for example a crashed worker: run it again once; a second `no
  result` goes under Not checked. For every result, compare the `applied`
  line with the mutant you meant: a shell can change the text, so quote
  `--find` and `--replace` with single quotes. A mutant that does not parse
  proves nothing: fix the text and run it again. On a branch cut before §128
  there is no `mutant` script: run `MSYS_NO_PATHCONV=1 node <main
  checkout>/scripts/mutant.mjs` with the same options from the worktree, the
  main checkout written as `C:/…`.
  A mutant that only an e2e scenario can catch stays by hand: copy the file
  to your scratch folder first, apply the change, run the scenario, copy it
  back, and check that `git status --short` is clean.

  *Setup.* For each test that is the only proof of a changed behaviour, ask
  whether its setup reaches the code as real use does:
  - a game phase or state is reached through the engine's own step
    (`advancePhase`), not built by hand;
  - a branch has the upstream, worktree and origin that the real command
    gives it;
  - a refusal comes from the guard under test, not from something after it (a
    server hook, a later check);
  - the test does not itself do a step the code should do (a fetch, a save);
  - fixtures use different values where the code could mix them up.

  A gap is a finding of this pass, not a new kind. It is HIGH when that test is
  the only proof of a behaviour in the spec, or of a guard on a push or delete.
- **6. Numbers and citations.** Every measurement in the intent's `plan.md`, `plan-history.md`,
  `README.md`, intent artefacts and test comments is reproducible.
  `npm run review:checks` lists three kinds of citation: a commit hash in the
  intent's files that is on neither the branch nor `main`; a `path:line` in
  them whose file is missing or shorter; and, there and in the kit's text, an
  "until §N" or "once §N" whose §N is merged. Check each one; a wrong one is a
  finding. It cannot tell whether a line that still exists still says what was
  cited.
- **7. Documentation, and the same rule in several files.** `README.md` documents new behaviour in its existing
  style; an implemented "Known simplification" has moved out of that list;
  `CLAUDE.md` still describes the architecture accurately.
  *The same rule:* `npm run review:checks` lists the leftovers, two-word
  phrases the branch removed from the kit's text that still stand elsewhere.
  For each rule the branch changes, look up at least its command, heading,
  stop reason or field name with `--phrase "<text>"`. The report names the
  phrases used and says `agrees` or `differs` for each listed place outside the
  diff (identical answers may be grouped); a difference is a finding.
  *By reading:* for each name, path or text form that one side writes and
  another reads (a folder name, a commit subject, a header field), do both
  sides state the same form? The command does not check this.
- **8. Guardrails and hygiene.** `npm run lint` passes and the warning cap did
  not rise; no new dependency without a line in the intent's `plan.md` saying why; no
  save-file or user-supplied text reaches `innerHTML` or `eval`.
- **9. Kit footguns.** Look for each of these, with the case it comes from:
  - a push that is forced, or to another ref; unreviewed content reaching
    `main` (§123 F1);
  - git run outside a sandbox in a test, or with an undefined `cwd` (§111 F3);
  - a run stopped halfway and started again (§113 F1, §111 F10);
  - a failed command read as an empty answer (§123 F3);
  - a branch with no upstream, or whose upstream is behind (§127);
  - something changing between a fetch and the push or delete (§112 F12);
  - the user's own git settings (§113 F2, F8);
  - Windows: CRLF, encoding, locked files, signals, `shell` spawning;
  - a hook's time limit under load (§112 F3).
- **10. Architecture.** (`docs/architecture.md`). Judge the principles marked
  *Judged* there (5 to 12 and 15 to 17, and the judged half of 1: no
  browser APIs in `src/engine` or `src/data`) against the plan's "Where this
  goes" section and the diff. Don't restate the principles; cite them by
  number. Principle 14 (dependencies) stays in pass 8, and the *Enforced*
  ones (1 to 4, 13) are failures of `npm run lint` and `check:intent`, not
  of this pass. A plan without "Where this goes" (written before §61) is
  judged on the diff alone. Finding kinds: a wrong layer, a misplaced
  module, or duplication of existing code is **"Needs rework:"**; a real
  trade-off, a new exception or a new layer is **"Needs decision:"**, and
  belongs in `docs/architecture.md` (principle 17). When the intent has a
  `konmari.md`, check it too: its commits stay within the KonMari reach
  (the diff's lines and what they duplicate, and lowering the ceiling of a
  budgeted file it shrank), change no test assertion and
  add no dependency; its `outcome:` matches the commits; what it left is
  recorded. Report the pass as `not run` if `docs/architecture.md` is
  missing.
- **11. Merges from `main`.** For each merge of `main` on the branch's own
  line, `npm run review:checks` says `clean`, or lists the files settled by
  hand and, per file, the test names present on either side and missing from
  the result, and the lines either side added that are missing. Read `git show
  --remerge-diff <merge>` for each file settled by hand and explain each
  missing test or line; one nobody can explain is a finding, HIGH when it was
  the only proof of a behaviour. A merge of another branch is not one of
  `main`. The command names a file, not a wrong order inside it: read the hunk.

**Finding vs nit.** A finding is something that is wrong, unproven, or will
mislead the next person: a rule deviation, a surviving mutant, a stale
number, a missing interpretation comment. Style preferences, naming taste and
"could be shorter" are nits — leave them out, or one line at the end.

**Skip.** `src/data/map.ts` contents (generated), `docs/markers_cells/**`,
`public/markers/**`, `tools/map-extract/**` unless the change is about them.

Severities: **CRITICAL** (corrupts saves or games, crashes), **HIGH** (wrong
rule, unproven rule behaviour), **MEDIUM** (correct but fragile, misleading
docs), **LOW** (doc staleness, minor).

## The report — `intents/<id>-<slug>/review.md`

Structured so `/grid` can count verdicts without a separate store. The layout
is one file, `intents/_templates/review.md`: copy its headings, order and header
fields (§124). Read in that order, a report opens in three plain lines (what
changed, the verdict in words, what you do next), then the header fields, then
the findings, the change, what to read before approving, the live check, what
was not checked and the one line per earlier round; below a `---` line comes
the evidence (passes, type check, mutants, what was verified myself against
what was taken on trust, and last the KonMari check, which `/konmari` appends
and `/review` never writes).

`run:` says how the change was driven: `auto` when `/auto` called the
review, otherwise `manual`.

`## The change` is on every report (spec B3). `## Read before approving` is
required on the Reviewed tier (B4): it quotes, inline, every hunk that
touches a Reviewed path (for the generated `src/data/map.ts`, a summary of
which hexes changed instead) and the hunk that fixed each HIGH or CRITICAL
finding of the run, each as the diff has it, with one or two sentences on
what it does and why it is right, and the answer of the second reading (B5,
a fresh `heraklios-reviewer` that has not seen the first report: "second
reading: agrees" or its objection, which is a finding of the round).
`diff-read: needed — <reason>` is for the rare change the reviewer cannot
make reviewable through the report: the risk is spread over more hunks than
can usefully be quoted (more than about ten), or the change is a redesign
whose correctness is the whole shape. It is never set to hand an open
finding to you: an open finding is a finding.

A finding that needs rework says which kind (spec §50 B7). **"Needs rework:"**
is mechanical: the spec, the plan or a test determines the fix. **"Needs
decision:"** names the choice: the fix picks between behaviours, or changes
what the spec or plan says. Both give the verdict `rework`; an auto run
resumes the implementer on the first kind only and stops for the owner on the
second.

`verdict: attest` means "no findings needing rework — approve if you agree".
`rework` lists what must change; the implementer fixes it and `/review` runs
again (`round` increments). The words each verdict is written in on the
report's `**Verdict.**` line are in the template's table.

**Earlier rounds** (§124 B17). When `/review` writes round n+1, round n moves
to `review-history.md` in the same folder (stamped by `/review`), newest first,
under `# Round <n> (history)`, with its header fields turned into list items
(`- verdict: rework`) and its text verbatim; `review.md` keeps one line per
round under `## Earlier rounds` (`- r<n>: <verdict> — F1 fixed, F2 decided b (<who>)`).
So the scan, `check:intent` and the merge check read only the current round. A
report in the older layout (rounds below `# Round N (history)` in `review.md`)
is migrated the same way, verbatim, the first time a new round is written over
it; no committed report is rewritten otherwise. A finding keeps its
number in the round it was written in.

**Finding numbers** (§129). Numbers run on through the rounds of an intent: a
new finding takes the next number never used, and a finding still open from an
earlier round is repeated in the current `## Findings` with its number.

**Closing a finding** (§129). A known finding does not ship open, whatever its
severity, a "Worth a look" included. When a finding of the current round is
settled, one of these is the last line of its block:

- `Closed: fixed <hash>`: a commit in the reviewed code, or one `konmari.md`
  lists;
- `Closed: follow-up §<id>`: an intent on `main` that is not this one, not
  delivered and not abandoned, and whose `intent.md` names `§<this id> F<n>`.
  One follow-up intent may collect the leftovers of several reviews;
- `Closed: decided <letter> (<who>)`: only on a "Needs decision:" finding
  whose `Recommend` line ends in `→ taken: <the same letter>`.

In `## Mutants`, a survivor's row names its finding (`F<n>`) or says
`equivalent — <why>`. When a round needs rework anyway, every LOW finding with
a known fix is marked "Needs rework:" too, so it costs no extra round.

`npm run deliver`, and its dry run, stop at `preconditions` with
`open-findings` on a finding or survivor not settled so, and what they cannot
read counts as open. This applies to reports stamped `/review` 0.5.0 or later:
older ones deliver as before, and one with no readable stamp delivers with the
note "open findings not checked". A round is stamped with the `/review`
version its branch holds when its passes start. When only leftovers remain,
ask `/intent --fix the leftovers of §<id>: F2, F3`; once that intent is on
`main`, the coordinator writes the `Closed:` lines in `review.md` in one
commit, `§<id>: findings closed`, with no new round.

**What `escalate` means.** `escalate` means "Reviewed tier, no
finding needs rework: read `## Read before approving`"; with `diff-read:
needed` it also means "read the diff", and `/auto` stops for that read.
Otherwise there is no diff read at merge.
