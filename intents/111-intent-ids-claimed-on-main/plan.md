<!-- generated-by: heraklios/build-plan@0.2.0 -->
# §111 plan — Drafting an intent claims its id on main, so two computers never draft the same id

Intent: [intent.md](intent.md) · Spec: [spec.md](spec.md)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

Re-read on `main` at `2c7c4e5`. Built after §110 (`blocked_by: 110`), as if
§110 were merged as its plan says (`intents/110-two-people-two-computers/plan.md`,
approved at `2c7c4e5`).

## Spec gaps

**Settled 2026-12-19, owner: "111b".** B9 takes option (b) below; `spec.md` B9 is amended to say so. The plan's default already was (b), so no subtask changes.

One. It is a single behaviour choice. Every subtask can be built either way,
and only one branch of `claimLoop` (subtask 4) depends on it. `/build-plan`
step 3 does not decide it here.

- **B9: does a non-fast-forward rejection always renumber?** B9 reads "When
  the push is rejected as non-fast-forward, or the fetch in step 1 shows
  `origin/main` … already holds an `intents/<id>-*` folder that is not this
  one, `claim` renumbers the unclaimed draft to the new `nextId` (B2 sources,
  after a fresh fetch)". A push is also rejected when the other computer
  pushed something unrelated, such as a gate record or a different id. The
  intent's wording is "rejected because the other computer pushed first".
  - (a) Renumber on every non-fast-forward rejection, as written. The B2
    sources count this clone's own draft folder on disk, so the new id is
    always at least `<id>+1`, and an id is skipped even when nobody took it.
  - (b) On a non-fast-forward rejection, fetch again. Renumber only if
    `origin/main` or a remote intent branch now holds an `intents/<id>-*`
    folder. Otherwise rebase the record commits and push again with the same
    id. Both cases count as one of the 3 tries.

  Subtask 4 writes (b) as the default, because it matches the intent's
  "because the other computer pushed first". Without the owner's answer it is
  not decided.

## Goal

Two computers should never draft the same §N. `npm run queue -- --next-id`
fetches `origin` first and also counts `origin/main` and the remote intent
branches. `/intent` commits the new folder alone on `main`, with its §110
`holder:`. It then runs a new `npm run claim -- <id>`, which pushes `main`
once and never forces. Before pushing, `claim` checks that every unpushed
commit is an intents-only record and that the new folder is still a clean
draft. When the other computer took the id first, `claim` renumbers the draft
(folder, `id:`, in-folder `§N`, commit message) and pushes again, at most 3
times. Offline, with no remote, or with `--no-claim`, the folder stays
committed locally and the person is told how to claim it later. The
fetch/classify/rebase/push half is a shared lib pair, `scripts/main-sync-lib.mjs`
(pure) and `scripts/main-sync.mjs` (git). §113's delivery reuses it with a
wider commit filter.

## Risks

- **The lint cap (`package.json:12`, `eslint . --max-warnings 17`).** Never
  raise it. All new code is `.mjs` under `scripts/` (`no-console` off there,
  `eslint.config.js:150-155`). It must add no warning: file ≤500 lines,
  function ≤80 lines, complexity ≤20, ≤7 params, nesting ≤4
  (`eslint.config.js:78-80`). `claim.mjs`'s loop is split into named steps
  (fetch, check, renumber, rebase, push) so that no function passes 80 lines
  or complexity 20. If a subtask removes a warning, it lowers the cap in the
  same commit.
- **The size budget (`scripts/size-budget-lib.mjs`, 500 lines for any file
  not in `scripts/size-baseline.json`, which lists only five `src/` files).**
  No touched script is near 500. `queue.mjs` has 100 lines and shrinks (its
  id helpers move out). `session-io.mjs` has 113 lines and gains about 50.
  The new files are each planned under 250. **No budget line.**
- **Agent-safety wording (B7).** This is the first time an agent pushes `main`
  without a request that names the push. The exception must stay as narrow as
  the spec's sentence: one push of `main`, for the intent `/intent` just
  drafted, under `npm run claim`'s checks. It must not open a path around
  "What does not count" (`intents/README.md:99-105`):
  - a later `npm run claim` by an agent needs a request that names it;
  - a hold or abandon push (B13, B14) needs a request that names it;
  - a `CLAUDE.local.md` brief, memory, standing instruction or another
    session's `/intent` does not count;
  - a subagent never runs `claim`;
  - the implementer never pushes.

  The docs test (subtask 5) checks that the B7 sentence appears word for word
  in the three files, and that the existing "only when the owner explicitly
  asks" sentences in `CLAUDE.md:98-101` and `REVIEW-POLICY.md:197-202` are
  still there.
- **Auto-mode rules may block an agent's push.** The session's auto-mode check
  reviews tool calls. `npm run claim` runs `git push origin main` on a public
  repo whose `main` has no branch protection recorded, so the check may deny
  it even though B7 makes `/intent` the request. The intent skill handles a
  denied or failed claim call like B10/B12: the folder is committed locally,
  the id is unclaimed, and the person is told to run
  `npm run claim -- <id>` themselves (or to say so). The skill never looks for
  another route (another tool, a script, a subagent). The implementer and its
  tests never push anything but a temp-dir bare repo.
- **The public repo.** A claim publishes the draft `intent.md` and
  `metadata.yml` on GitHub at once. The owner accepted this ("public work in
  progress is fine"). The commit message and output name only
  `<handle>@<computer>` (spec Non-functional, Privacy), never an email, a
  hostname or a path. Tests use temp-dir bare repos only and never reach
  `github.com`. `GIT_TERMINAL_PROMPT=0` keeps a fetch or push from hanging on a
  credential prompt inside an agent's shell.
- **Local `main` carries non-record commits today.** `git log
  origin/main..main` at `2c7c4e5` lists 12 commits. `92c282a` touches
  `docs/live-check-examples/**` and `docs/runbook.md`. A claim made now would
  refuse (B6 step 2), which is the specified behaviour. §110's delivery pushes
  `main` (`scripts/deliver.mjs:293-300`), which clears this. The claim tests
  must not depend on this repository's state.
- **Rebasing record commits changes their hashes.** A spawned intent branch
  may already sit on a local `main` record commit. One example is §110 B10's
  first-take holder commit, made "on main first, then create the branch"
  (`110/plan.md:297-298`). After `claim` rebases that commit onto
  `origin/main`, the branch keeps the old copy. The later `--no-ff` merge sees
  the same change twice and merges it cleanly, because the content is
  identical. A `spawn-intent`-style throwaway-repo test proves this (Tests,
  B6 row). Nothing cites `main` record-commit hashes as data: `merged:` cites
  merge commits, and `claim` refuses those.
- **Renumbering must touch exactly one commit and one folder.** It goes wrong
  if another unpushed commit after the claim commit touches the folder, or if
  a spec, plan, branch or worktree already cites the id. `claim` refuses to
  renumber in each of those cases (spec "Interpretations", "Nothing else
  exists yet"). The rewrite uses plumbing (a temporary index, `commit-tree`,
  `rebase --onto`), so the working tree is never left half-renamed. A failed
  step leaves `main` where it was.
- **The `§<old>` replacement.** It must not touch `§1110` when `<old>` is
  `111`, or `§1111`. The pattern is `(?<!\d)§<old>(?!\d)`, and AC3's test
  includes both near-misses. `§111.2` is renamed (`§<new>.2`), because a
  sub-number of the draft's own id is part of the draft.
- **Tests that pass whatever the code does.**
  - The two-clone race (AC4) must prove that the push really was rejected. It
    asserts that the first push attempt's stderr was a non-fast-forward
    (logged by `claim` as `push rejected (non-fast-forward), try 2 of 3`), not
    merely that B ends at N+1.
  - The "no forced update" check sets `core.logAllRefUpdates=true` on the bare
    repo (bare repos keep no reflog by default) and asserts that the reflog
    has at least 2 entries. For each entry, the old value is an ancestor of
    the new one.
  - The docs test proves its own pattern on a planted bad sample.
- **Stale citations.** §110 moves lines in `intents/README.md`,
  `REVIEW-POLICY.md`, `CLAUDE.md` and `.claude/skills/intent/SKILL.md`
  (its subtask 6). The implementer re-reads every docs citation below on the
  rebased branch before editing.
- **§112 changes the queue listing next.** §111 B4 says the listing modes
  "never fetch". §112 B7 (accepted) makes `npm run queue` fetch with
  `--prune`. These do not conflict for §111's build: §111 leaves the listing
  alone. Its test is phrased as "§111 adds no fetch to the listing", and §112
  will replace that assertion. Flagged for the coordinator, "Before building"
  item 3.
- **Main moving under `deliver` before §113.** Once claims push records,
  `origin/main` moves with commits that the other computer's local `main`
  lacks. Today's `deliver` then stops with "origin/main has commits that main
  lacks" (`scripts/deliver.mjs:139-141`) until the person runs
  `git merge --ff-only origin/main` (or `claim`, which rebases record
  commits). §113 B2/B3 automates this with the helper designed here. Until
  then, the `/intent` report and `CLAUDE.md`'s new bullet say so.

## Verified against the codebase

Re-read on `main` at `2c7c4e5`.

**Counting ids**
- `scripts/queue-lib.mjs:162-174` — `nextId({ historyText = '', overviewText = '', ids = [] })`: `§(\d+)` over the two texts, so `§6.13` → 6, plus the max of `ids`, plus 1.
- `scripts/queue-lib.test.mjs:70-86` — the `nextId` cases: branch id, history only, overview only, `§6.13`, empty.
- `scripts/queue.mjs:1-12` — header: what `--next-id` counts. `:24-31` — `tryGit` (null on failure). `:33-37` — `intentDirs(ref)` via `ls-tree --name-only <ref>:intents`, filtered `/^\d+-/`. `:39-44` — `textOf(path)` = `main:<path>` + the working copy. `:79-90` — `allIntentIds()`: `main`, every `refs/heads` ref, and `intents/` on disk. **No remote ref, no fetch.** `:92-95` — the `--next-id` branch prints one bare number. `:96-100` — the listing modes.
- `scripts/queue.test.mjs:1-60` — a throwaway repo with no remote (`git init -q -b main`, `GIT_ENV` with no inherited `GIT_*`). `:81-83`, `:130-148` — the `--next-id` cases read `stdout` only.
- `scripts/session-io.mjs:12-14` — `git(cwd, ...args)` (`execFileSync`, trimmed stdout, throws). `:22-25` — `mainCheckout(cwd)` (first `worktree list` entry). `:54-60` — `readIntentMetadataFromBranch` lists `refs/heads` only.
- `scripts/intent-check-lib.mjs:28` — `BRANCH_RE = /^(?:codex\/)?(feat|fix|refactor|adjust|exp)\/(\d+)-([a-z0-9][a-z0-9-]*)$/`. `:34-38` — `parseBranch(name)` → `{prefix, type, id, slug}`. A remote ref name has `origin/` stripped before it is parsed.
- `scripts/session-lib.mjs:42-44` — `pathKey(p)` for comparing a checkout path with the main checkout's.

**Pushing today (the patterns to reuse, not to copy)**
- `scripts/deliver.mjs:76` — `errText(e)` = stderr, else stdout, else message.
- `scripts/deliver.mjs:129-141` — `checkStart`: main checkout only (`pathKey`), `main` checked out, `remote get-url origin`, `fetch -q origin` (result ignored), and the stop "origin/main has commits that main lacks".
- `scripts/deliver.mjs:293-300` — `push(root)`: `git push origin main`, and on failure "rejected: … (never forced; fetch, look at origin/main, then re-run)". **No classification of the rejection.**
- `scripts/deliver.test.mjs:101` — `git init -q --bare -b main <origin>`. `:272-279` — "another clone pushes a commit to origin": the two-clone pattern AC4 extends.
- `scripts/deliver.mjs:15,244` — the `HERAKLIOS_SHIP_VERIFY` test seam. §111 needs **no** seam: the race is forced with a real `pre-push` hook in clone B (Tests).

**Rules and docs the claim changes**
- `CLAUDE.md:98-101` — "Merges into `main` are local. An agent merges, pushes, deletes a branch or removes a worktree only when the owner explicitly asks for that action in the current conversation, never on its own initiative, and only after the preconditions in `REVIEW-POLICY.md` → "Merging"."
- `CLAUDE.md:17-40` — the command list (no `claim`).
- `REVIEW-POLICY.md:195-202` — "Merging": "A request covers the change it names and does not carry over to the next one. … a standing instruction from an earlier session, a memory or a `CLAUDE.local.md` brief does not."
- `intents/README.md:27-32` — "The id is the next `§` number … one more than the highest used in `plan-history.md`, `OVERVIEW.md` and the `intents/` folders on `main` and on every local branch."
- `intents/README.md:87-105` — "Who edits what": "Who records a gate" (`:91`) and "What does not count" (`:99-105`).
- `intents/README.md:230-234` — "Status values": `draft` → … `done` (or `abandoned` / `deferred`).
- `sdlc.md:12-13` — "The id is the next `§` number `npm run queue -- --next-id` prints."
- `.claude/skills/intent/SKILL.md:60-83` — "4. Write the artefacts": id from `--next-id` (`:62-66`), metadata (`:69-81`, "**Leave every gate empty.**"), no queue row (`:82-83`). It commits nothing today. `:98-100` — the report and next step.
- `.claude/skills/spec/SKILL.md:20` and `.claude/skills/build-plan/SKILL.md:21` — "## 1. Check the preconditions", where B12's warning goes.
- `package.json:6-26` — the scripts. There is no `claim`.
- `.claude/settings.json` — hooks only, no `permissions` block. A push is decided by the session's mode and the auto-mode check, not by a repo rule.
- `git status -sb` — `main...origin/main [ahead 12]`. `92c282a` touches `docs/` (Risks).

**§110, built on as if merged** (names from `intents/110-two-people-two-computers/plan.md`, approved at `2c7c4e5`)
- `110/plan.md:221` — `scripts/maintainers-lib.mjs`, pure: parses the list, resolves `{email, computer}` to `<handle>@<computer>` (`resolvePerson`, `:380`), and formats the stamp in UTC (`formatStamp`, `:382`, e.g. `2026-12-19T21:59Z`).
- `110/plan.md:222` — `scripts/maintainers-io.mjs`: reads `git config user.email`, `git config heraklios.computer` and `maintainers.yml` for one checkout. §111 calls its "who is this clone" reader, the one `whoami.mjs` calls, and never reads a handle from anywhere else (§110 B3).
- `110/plan.md:223` — `scripts/whoami.mjs` / `npm run whoami`: what `/intent` runs before writing the folder (B5).
- `110/plan.md:224` — `scripts/holder-lib.mjs` `holderVerdict` (mine / free / another's). `claim` uses it for B8 against the committed `holder:`.
- `110/plan.md:225,289-291` — `scripts/hold.mjs` commits `§<id>: held by <who>` on `main` and "never pushes". §111 B13 adds one output line pointing at `npm run claim -- <id>`.
- `110/plan.md:297-298` — spawn's first-take: "If it is empty, set it to this clone and commit on `main` first". §111 B13 adds the same pointer line there.
- `110/plan.md:300` — the template puts `holder:` after `slug:`. `/intent` (§110 subtask 6) fills it from `npm run whoami`.
- `110/plan.md:246` — `parseGate(value, people = null)` in `intent-check-lib.mjs` accepts the old forms and the B4 forms. `claim`'s B8 "a gate recorded" test is `parseGate(v).state === 'recorded'` for each of `GATE_FIELDS` (`intent-check-lib.mjs:90` today).
- `110/plan.md:328` — `scripts/gate-forms-docs.test.mjs`, the docs grep that §111's docs test sits beside (AC6).
- §110 owner answers (`110/plan.md:12-15`): handle `eric`, computers `old-lenovo` and `new-lenovo`. Tests use their own fixture `maintainers.yml`, never the real one.

**§113, which reuses the helper**
- `intents/113-delivery-with-a-moving-main/spec.md` B3 — "the way §111 B6 step 3 does for record commits (one shared helper, `git rebase origin/main` of commits that were never pushed), provided every commit in `origin/main..main` is a non-merge commit". AC1 names `scripts/main-sync-lib.test.mjs`: "the four classifications from ahead/behind counts; the plan for each (none, ff, rebase of local commits, stop on a local merge commit)". AC13 names `scripts/main-sync.mjs` and `scripts/main-sync-lib.mjs`. Its assumptions say: "If §111's helper lands first, deliver calls it with that wider filter."

## Where this goes

- **Modules touched:**
  - `scripts/queue-lib.mjs` (`nextId` takes the `origin/main` texts);
  - `scripts/queue.mjs` (fetch, flags, stderr; its id helpers move out);
  - `scripts/session-io.mjs` (the shared id sources);
  - `scripts/hold.mjs` and `scripts/spawn-intent.mjs` (§110's; one pointer line each, B13);
  - `package.json` (`"claim": "node scripts/claim.mjs"`);
  - `.claude/skills/intent/SKILL.md`, `.claude/skills/spec/SKILL.md`, `.claude/skills/build-plan/SKILL.md`;
  - `CLAUDE.md`, `REVIEW-POLICY.md`, `intents/README.md`, `sdlc.md`.
- **New modules:**
  - `scripts/main-sync-lib.mjs` — pure. It classifies local `main` against
    `origin/main` (`same`/`ahead`/`behind`/`diverged`). It also:
    - plans the sync for a list of unpushed commits with a caller's filter
      (`syncPlan`);
    - builds the only push argument list (`PUSH_ARGS`, `assertSafePush`);
    - tells a non-fast-forward rejection from any other (`pushRejection`);
    - holds the fetch timeout.

    Shared by `claim` now and by §113's `deliver`.
  - `scripts/main-sync.mjs` — the git half of that pair, for one checkout:
    `fetchOrigin`, `aheadBehind`, `unpushedCommits` (hash, parents, subject,
    files with status), `rebaseOntoOrigin` (aborts on conflict and returns the
    files), and `pushMain` (`PUSH_ARGS` only, returns the classified
    rejection). §113 adds `fastForward` and the merge-retry here.
  - `scripts/claim-lib.mjs` — pure. It holds:
    - the claim's push plan over the unpushed commits (intents-only, the one
      new folder, B6 step 2);
    - the draft check (B8);
    - "taken elsewhere" and "past claiming" (B9);
    - the renumbering of the folder's two texts and the commit message (AC3);
    - the B4, B10, B11 and B12 report texts.
  - `scripts/claim.mjs` — `npm run claim -- <id> [--commit-only] [--status]`.
    It commits the draft folder when it is not committed yet (B5's message),
    then runs the fetch → check → renumber → rebase → push loop, at most 3
    tries. `--commit-only` is `/intent --no-claim`. `--status` prints
    `claimed` / `unclaimed` from the last fetch, with no network, for B12's
    `/spec` and `/build-plan` warning.
  - `scripts/claim-lib.test.mjs`, `scripts/claim.test.mjs`,
    `scripts/main-sync-lib.test.mjs`, `scripts/claim-docs.test.mjs`.
- **Why there:** this is development-kit tooling, layer 4 of
  `docs/architecture.md` ("Tooling stays out of the game"). Logic sits in pure
  `*-lib.mjs` files with tests, and git and fs in thin `*.mjs` files
  (principle 15), like `deliver`/`deliver-lib` and `session-io`/`session-lib`.
  - The sync helper is its own pair, not part of `claim`. §113 needs the same
    classify/rebase/push with a different commit filter (principle 6: one home
    per rule), and `deliver.mjs` has no room (471 lines today, and §110 holds
    it at no growth).
  - The remote-ref and id-source listing moves into `session-io.mjs`, as the
    spec's Size note asks ("not a new copy in each script"). `queue.mjs` and
    `claim.mjs` both call it, and §112 reads remote branches from the same
    place.
- **Budget lines:** none.

## Subtasks

Each one is committed with `npm run verify` green. Tests come first in every
subtask: write the failing test, then the code that turns it green, in one
commit, or as a separate `§111: failing test for …` commit when that shows
the order better. The branch is rebased on `main` after §110's merge before
subtask 1 (`blocked_by: 110`).

1. **The shared sync helper (B6 steps 1, 3, 4; B10; AC2 push half).** Write
   `main-sync-lib.test.mjs` first, then `main-sync-lib.mjs`:
   - `classifyMain({ ahead, behind })` → `'same' | 'ahead' | 'behind' | 'diverged'`.
   - `syncPlan(kind, commits, accept)`. `commits` is
     `[{hash, parents, subject, files:[{status, path}]}]`, oldest first, and
     `accept(commit)` returns `null` or a refusal reason.
   - It returns `{ action: 'none' | 'push' | 'rebase-then-push', refused: [{hash, subject, reason}] }`.
     `none` is for `same`, and for `behind` when there are no local commits.
   - The caller's filter decides what is acceptable. §111 passes
     `claim-lib`'s intents-only filter. §113 will pass "non-merge" (its B3).
     §113 adds its `ff` action itself.
   - `PUSH_ARGS = Object.freeze(['push', 'origin', 'main'])`, and
     `assertSafePush(args)`, which throws on `--force`, `--force-with-lease`,
     `-f`, `--mirror`, `--delete`, a `+` refspec, or any ref other than `main`.
   - `pushRejection(stderr)` → `'non-fast-forward' | 'other'`. It reads git's
     `! [rejected] … (fetch first)`, `(non-fast-forward)` and "Updates were
     rejected because the remote contains work" forms. Anything else
     (authentication, `protected branch`, `Could not resolve host`, a hook
     declining) is `other`.
   - `FETCH_TIMEOUT_MS = 15000`, the same as §112's CLI fetch cap.

   Then `main-sync.mjs` (no unit test of its own; covered by subtask 4's
   two-clone test). It sets `GIT_TERMINAL_PROMPT=0` for fetch and push, and
   `rebaseOntoOrigin` runs `git rebase --abort` on any failure and reports the
   conflicted files. Its header says §113 reuses it. Commit:
   `§111: main-sync helper, shared with §113`.
2. **Counting both computers (B1-B4, B14's counting; AC1).**
   - Add the `nextId` cases to `queue-lib.test.mjs` first, then extend
     `nextId` with `originTexts = []`: `origin/main`'s `plan-history.md` and
     `OVERVIEW.md`, with the same `§(\d+)` rule.
   - Move `intentDirs`, `textOf` and `allIntentIds` from `queue.mjs` into
     `session-io.mjs` as `intentDirsAt(root, ref)` and
     `nextIdSources(root, { remote })`. With `remote`, they add `origin/main`
     and every `refs/remotes/origin/*` ref whose name, with `origin/`
     stripped, matches `parseBranch`.
   - `queue.mjs --next-id`:
     - runs `fetchOrigin` from `main-sync.mjs` (no `--prune`, no push) unless
       given `--no-fetch`;
     - prints one bare number on stdout;
     - with no `origin` remote, or a failed fetch, writes to stderr
       `not fetched (<reason>): §<n> is unclaimed until npm run claim -- <n> succeeds`
       and still prints the number.

     The listing modes keep their code path and never fetch.
   - `queue.test.mjs` gets a bare origin beside its repo in a separate
     `describe`, so the existing no-remote cases keep their sandbox. Its cases
     are in Tests (B1-B4 and B14 rows).

   Commit: `§111: --next-id fetches and counts origin`.
3. **The claim's checks and renumbering, pure (B6 step 2, B8, B9's rules,
   B11/B12 texts; AC2, AC3).** Write `claim-lib.test.mjs` first, then
   `claim-lib.mjs`:
   - `recordOnly(commit)` (the filter given to `syncPlan`): `null` when every
     file is under `intents/`. Otherwise it names the first other path.
   - `claimCommit(commits, id)`: the one unpushed commit that adds
     `intents/<id>-<slug>/metadata.yml`, or null. It is refused when that
     commit touches any path outside its one folder, or adds files in two
     folders.
   - `draftProblems(metadataText, me)`. It reports:
     - any gate field that `parseGate` (§110) reads as recorded;
     - a `holder:` that `holderVerdict` (§110) says is another's;
     - an empty `holder:` (§110 B9: `/intent` always sets it);
     - a `status:` other than `draft`.

     It is applied only when the folder is new to `origin/main`.
   - `takenElsewhere(id, dirsByRef, ownDir)`: the first `origin/main` or
     remote-intent-branch folder `intents/<id>-*` that is not ours, with its
     ref.
   - `pastClaiming({ files, branches, worktrees, laterCommitsTouching })`. It
     gives a reason when the folder holds anything but `intent.md` and
     `metadata.yml`, a local or remote branch or worktree carries the id, or
     a later unpushed commit touches the folder.
   - `renumber({ oldId, newId, dir, intentText, metadataText, message })` →
     `{ dir, intentText, metadataText, message }`. It replaces the folder
     prefix, the `id:` line, and `(?<!\d)§<old>(?!\d)` in both texts and the
     message, and changes nothing else.
   - The texts:
     - `unclaimedText(id)` (B12's sentence, word for word);
     - `renumberedText(old, new, otherHolder)` (B11; "holder unknown" when the
       other folder has no `holder:`);
     - `rejectedText(stderr, id)` (B10: quotes git, says the draft is
       committed locally, unclaimed, and gives the retry command);
     - `refusalText(refused)` (B6 step 2, naming each commit and pointing at
       §113 / `npm run deliver` for code on `main`).

   Commit: `§111: claim checks and renumbering`.
4. **`npm run claim` (B5, B6, B9, B10, B12, B13; AC4, AC5).** Write
   `claim.test.mjs` first (two clones of a bare origin in the OS temp dir, a
   fixture `maintainers.yml`, `git config heraklios.computer` per clone). Then
   write `claim.mjs` and `package.json` `"claim"`:
   - **Start.** Refuse unless run in the main checkout (`mainCheckout`,
     `pathKey`) with `main` checked out, no staged or unstaged change to a
     tracked file (untracked files are fine), and `whoami` resolving (§110
     `maintainers-io`). Each refusal comes with its fix.
   - **Commit the draft** when `intents/<id>-*` exists on disk and none of it
     is tracked:
     1. refuse if the index already holds anything staged;
     2. `git add -- intents/<dir>`;
     3. commit with `§<id>: intent drafted (by /intent; claimed by <who> <stamp>)`
        (`formatStamp` from §110).

     If the folder is tracked already, go on; if it does not exist, refuse.
     With `--commit-only`, stop here and print `unclaimedText`.
   - **No `origin`**: print `unclaimedText`, exit 0, push nothing.
   - **Loop, at most 3 tries:**
     1. `fetchOrigin` (a failure gives `unclaimedText` plus the reason,
        exit 1);
     2. `syncPlan` with `recordOnly` (any refusal stops before anything is
        rewritten);
     3. `claimCommit` plus `draftProblems` when the folder is new to
        `origin/main`;
     4. `takenElsewhere`: if taken, check `pastClaiming` (refuse, naming why).
        Otherwise renumber to `nextId(nextIdSources(root, { remote: true }))`,
        then rebuild the claim commit. The rebuild uses a temporary
        `GIT_INDEX_FILE` in the git dir: `read-tree <C>`, rewrite the two
        paths with `update-index --index-info` from `hash-object -w` blobs,
        then `write-tree`, `commit-tree -p <C>^`. Then
        `git rebase --onto <C'> <C> main` replays any later record commits;
     5. `rebaseOntoOrigin` when the plan says so (a conflict aborts and stops
        with the files);
     6. `pushMain`. On success, report the claimed id first (B11), the
        renumbering line if any, and the pushed commits (`hash subject`).
        `non-fast-forward` logs `push rejected (non-fast-forward), try <n> of 3`
        and loops. Under spec gap B9 default (b), the next fetch decides
        whether to renumber. `other` prints `rejectedText` and exits 1 with
        nothing rewritten.
   - After 3 tries, stop with the draft committed locally, unclaimed, and the
     retry command.
   - **An id whose folder is already on `origin/main`** (B13: a hold or
     abandon record) skips steps 3-4. It is never renumbered and only pushes
     the record commits. With nothing to push, print `§<id> is already claimed`.
   - `--status`: read-only, no fetch. Print
     `claimed (on origin/main as last fetched)` or `unclaimed`, and exit 0
     either way.

   Commit: `§111: npm run claim pushes the draft, renumbering on a race`.
5. **Skills, rules and the pointers (B5, B7, B11-B14; AC6).** Write
   `scripts/claim-docs.test.mjs` first. It sits beside §110's
   `gate-forms-docs.test.mjs` and fails on the docs as they are. It asserts:
   - the B7 sentence, word for word, in `CLAUDE.md`, `REVIEW-POLICY.md` and
     `intents/README.md`: "`/intent` claims its id: asking for `/intent` is
     the request to commit the new intent's folder on `main` and push `main`
     once, without force, under `npm run claim`'s checks (§111).";
   - `CLAUDE.md:98-101`'s "only when the owner explicitly asks" sentence
     still present, in §110's wording ("owner" → "maintainer" if §110 changed
     it);
   - `.claude/skills/intent/SKILL.md` names `npm run claim` and `--no-claim`;
   - `.claude/skills/spec/SKILL.md` and `.claude/skills/build-plan/SKILL.md`
     name `npm run claim -- <id> --status`;
   - `intents/README.md` "Status values" says that an abandoned claimed folder
     stays on `main` and its id is never reused;
   - the pattern finds a planted bad sample (no vacuous pass).

   Then edit:
   - `.claude/skills/intent/SKILL.md` §4:
     - step 1: `--next-id` now fetches and counts `origin`;
     - a new step after the files are written: run
       `npm run claim -- <id>` (or `--commit-only` for `--no-claim`) before
       writing anything else that cites the id;
     - if the call is denied, fails or is offline, report B12's sentence and
       stop there, with no other route;
     - the report starts with the claimed id and the renumbering line (B11),
       and the next step uses the final id;
     - bump the version to 0.1.6 and the stamps with it.
   - `.claude/skills/spec/SKILL.md` and `.claude/skills/build-plan/SKILL.md`
     step 1: run `npm run claim -- <id> --status`. On `unclaimed`, warn and
     go on (B12).
   - `CLAUDE.md`:
     - the B7 sentence after `:98-101`;
     - `npm run claim -- <id>` in the command list;
     - one line: until §113, a `deliver` that stops on "origin/main has
       commits that main lacks" after the other computer's claim needs
       `git merge --ff-only origin/main` first (Risks).
   - `REVIEW-POLICY.md` "Merging": the B7 sentence after `:197-202`.
   - `intents/README.md`:
     - `:27-32` (origin counted, the claim);
     - "Who edits what" (the B7 sentence; a later claim, hold or abandon push
       needs a request naming it, B13/B14);
     - "Status values" (B14).
   - `sdlc.md:12-13`.
   - `scripts/hold.mjs` and `scripts/spawn-intent.mjs`'s first-take: after
     the holder commit, print
     `on main, not pushed: npm run claim -- <id> pushes it (on your request)`.
     Add one assertion each to their §110 tests.

   Commit: `§111: /intent claims its id; the rules name the exception`.
6. **Close.**
   - Run `npm run verify`, `npm run check:intent` and `npm run lint` (warning
     count ≤17, or lower the cap if it fell).
   - Check by `wc -l` that every new file is under 500 lines and
     `session-io.mjs` under 200.
   - Write the Progress entry with those counts and the test counts.
   - Set `status: in-review`.

   Commit: `§111: in review`.

## Tests

Each line names the test that fails if the behaviour is mutated.

| Spec | Test (file → case) | Mutation it catches |
| --- | --- | --- |
| B2, B3, AC1 | `queue-lib.test.mjs` → `nextId` with `originTexts: ['§140']` is 141; a remote-branch id in `ids` counts; `§6.13` in an origin text still counts 6; the history and overview texts still count when the origin texts are empty | origin texts ignored; history dropped |
| B1, B2, AC1 | `queue.test.mjs` (bare origin) → after another clone pushes `intents/80-x/` to origin `main`, `--next-id` prints 81; after it pushes `feat/90-y` holding `intents/90-y/`, it prints 91 | no fetch; remote branches not listed |
| B1, AC1 | `queue.test.mjs` → `--next-id --no-fetch` after a new origin push still prints the old number, and `git rev-parse origin/main` is unchanged | `--no-fetch` ignored |
| B1 | `queue.test.mjs` → a remote branch deleted on origin is still counted after `--next-id` (its remote-tracking ref survives: no `--prune`) | `--prune` added |
| B4, AC1 | `queue.test.mjs` → origin URL pointed at a missing path: exit 0, stdout is exactly `/^\d+\n$/`, stderr has `not fetched (` and `npm run claim -- <n>`; the no-remote sandbox gives the same with reason `no origin remote` | warning on stdout; number missing on failure |
| B4 | `queue.test.mjs` → plain `npm run queue` and `--json` leave `origin/main` unchanged after an origin push (the listing does not fetch in §111) | a fetch added to the listing |
| B14 | `queue.test.mjs` → an `intents/85-gone/` folder with `status: abandoned` on main still makes `--next-id` 86 | status-filtered counting |
| B6, AC2 | `main-sync-lib.test.mjs` → `classifyMain` for (0,0), (2,0), (0,3), (2,3); `syncPlan` gives `none` / `push` / `rebase-then-push` and lists every refused commit, not only the first | wrong kind; refusal truncated |
| B6, AC2 | `main-sync-lib.test.mjs` → `PUSH_ARGS` deep-equals `['push','origin','main']`; `assertSafePush` throws for `--force`, `--force-with-lease`, `-f`, `+main`, `main:other`, `feat/1-x`, `--delete` | a force flag or other ref allowed |
| B9, B10, AC2 | `main-sync-lib.test.mjs` → `pushRejection` on recorded stderr samples: `(fetch first)` and `(non-fast-forward)` are non-fast-forward; `Authentication failed`, `protected branch hook declined`, `Could not resolve host` are other | rejection kinds swapped |
| B6, AC2 | `claim-lib.test.mjs` → `recordOnly` accepts `intents/a/b.md` and refuses `docs/x.md`, `package.json`, `intentsx/a`; `claimCommit` refuses a commit adding two folders or one folder plus `README.md` | prefix check too loose |
| B8, AC2 | `claim-lib.test.mjs` → `draftProblems` flags `plan_approved: 2026-12-19 by-agent`, a B4-form gate, `holder: eric@new-lenovo` when me is `eric@old-lenovo`, an empty holder and `status: accepted`; passes a clean draft | a gate or another's holder let through |
| B9, AC3 | `claim-lib.test.mjs` → `renumber(111→114)` rewrites the dir, `id: 114`, the title `§114`, an in-text `§111` and `§111.2`, and the message; it leaves `§1110`, `§1111`, `§11`, `slug:`, the stamp line and every other byte (CRLF kept) | over-matching; a field changed |
| B9 | `claim-lib.test.mjs` → `pastClaiming` is a refusal for a `spec.md` in the folder, a branch `feat/111-x` (local or `origin/`), a worktree, and a later commit touching the folder; `takenElsewhere` ignores our own dir | renumbering past the draft stage |
| B5, B6, AC4 | `claim.test.mjs` → clone A: `npm run claim -- 7` commits the untracked `intents/7-a/` alone with the B5 message (`claimed by eric@old-lenovo 20…Z`) and pushes; the bare repo's `main` has the folder | commit missing or other files staged |
| B9, B11, AC4 | `claim.test.mjs` race → A and B both draft id 7, with holders `eric@old-lenovo` and `eric@new-lenovo`. B fetches first. Its `pre-push` hook (fires once, marker file) pushes A's claim to origin. B's output then shows `push rejected (non-fast-forward), try 2 of 3`, then `§8` and `renumbered §7 → §8 (§7 was claimed from eric@old-lenovo first)`. Origin `main` holds `intents/7-a/` and `intents/8-b/`, and B's title line reads `§8`. In the bare repo's reflog (`core.logAllRefUpdates=true`, ≥2 entries), every old value is an ancestor of its new one | no renumber; renumber without a real rejection; a forced update |
| B9 | `claim.test.mjs` → B fetches after A's claim landed: the fetch path renumbers without any push attempt (no "push rejected" line) | taken-check skipped |
| B9 | `claim.test.mjs` → a pre-push hook that rejects three times (pushing a new unrelated record each time) ends with `unclaimed` after try 3, and `main` still has the committed draft | unbounded loop |
| B10 | `claim.test.mjs` → origin's `pre-receive` hook exits 1 ("declined"): claim exits 1 quoting git, prints the retry command, and the draft's commit hash and folder name are unchanged | renumbering on a non-race rejection |
| B6 | `claim.test.mjs` → an unpushed commit touching `docs/x.md` makes claim refuse, naming it, before any push. The origin ref and local `main` are unchanged | the filter skipped |
| B6 | `claim.test.mjs` → origin moved with a record commit while local `main` has a gate record and the draft: claim rebases both onto it and pushes; origin's earlier tip is an ancestor of the final tip | no rebase; history rewritten |
| B6 (Risks) | `claim.test.mjs` → a branch created from local `main` before the claim's rebase merges cleanly into `main` after it (the same record twice) | rebase breaking spawned branches |
| B6 | `claim.test.mjs` → run from a linked worktree, with `main` not checked out, or with a modified tracked file: refuses with nothing committed | wrong-place commit |
| B8 | `claim.test.mjs` → the committed draft's `metadata.yml` with `intent_accepted: 2026-12-19`: refused, nothing pushed | gate check skipped |
| B12, AC5 | `claim.test.mjs` → a clone with no origin: the folder is committed, nothing pushed, the B12 sentence is printed, exit 0. `--commit-only` in a clone with origin pushes nothing. A later claim after the other clone took the id renumbers | push on no-claim; no later renumber |
| B13 | `claim.test.mjs` → for an id already on origin, with a local `§7: held by eric@new-lenovo` commit: claim pushes it, does not renumber, and `--status` says `claimed`. `hold`'s output names `npm run claim -- 7` (§110 test, one added assertion) | renumbering a pushed intent |
| B12 | `claim.test.mjs` → `--status` makes no network call (origin URL pointed at a missing path still answers) and says `unclaimed` for a local-only folder | status fetching |
| B5, B7, B11-B14, AC6 | `claim-docs.test.mjs` → the B7 sentence in 3 files; the intent skill names `npm run claim` and `--no-claim`; spec and build-plan skills name `--status`; "Status values" names the kept abandoned folder; `CLAUDE.md`'s explicit-request sentence survives; a planted bad sample fails the pattern | docs not updated; a vacuous test |

AC7 (the owner on the second computer) is a manual step after the merge
("Before building" item 5). It is not a live check: no path in the live-check
rule changes (spec Non-functional).

## Validation

- `npm run verify` green after every subtask. `npm run lint` warning count
  ≤17.
- `npm run check:intent` PASS on the branch. The size budget is part of it.
  The branch's own gates use whatever form `main`'s `check:intent` accepts
  when they are written: the B4 forms once §110 is merged (it is the
  blocker).
- `npm run e2e`: not needed. No path under `src/`, `e2e/` or the live-check
  rule changes.
- Live check: not owed. Rules 1-2 do not apply, and rule 3 is covered:
  `claim.test.mjs` runs real git against a real bare repo, which is the
  behaviour a live run would show. A real `github.com` push is the first
  `/intent` after the merge, which the owner watches (AC7).

## Assumptions I made

- **`claim` itself makes B5's commit** when the folder is untracked, so the
  commit message, the "folder alone" rule and the no-origin path are tested
  in one place (AC5's "a clone with no origin commits and does not push").
  `/intent` runs `npm run claim -- <id>`, or `--commit-only` for
  `--no-claim`, and does not run `git commit` itself.
- **`--status`** (read-only, no fetch) is added so `/spec` and `/build-plan`
  can warn (B12) through a tested command, not skill prose over `git
  ls-tree`. It is not in the spec.
- **"Already claimed" = the folder is on `origin/main`** (as fetched). "Taken
  elsewhere" = an `intents/<id>-*` folder on `origin/main` or a remote intent
  branch that is not the one in our claim commit.
- **A dirty tracked file stops `claim`.** There is no `--autostash`, because
  the rebase must not mix in uncommitted work. Untracked files, such as
  today's `intents/78-drawn-map-with-counters/`, do not stop it.
- **Renumbering rebuilds the claim commit with plumbing** and replays later
  record commits with `rebase --onto`. It does not use `reset` or
  `commit --amend` on a non-tip commit, so the working tree is never
  half-renamed.
- **`§<old>.<n>` is renamed with the draft.** A bare `§<old>` followed by a
  digit is not.
- **Fetch and push run with `GIT_TERMINAL_PROMPT=0`** and the fetch with a
  15 s timeout (`FETCH_TIMEOUT_MS`, the same value as §112's), so an agent's
  shell never hangs on credentials. A timed-out fetch is B4's "not fetched".
- **`claim` uses `origin` only** (spec "Which remote"). A clone without it is
  "no remote".
- **The B13 pointer line** is printed by both `hold` and spawn's first-take
  holder commit. The spec names `hold`; spawn writes the same kind of record.
- **The helper's API** (`classifyMain`, `syncPlan` with a filter,
  `PUSH_ARGS`/`assertSafePush`, `pushRejection`, `rebaseOntoOrigin`) is what
  §113's plan should call. §113 adds the `ff` action, the merge-and-retry and
  its own "non-merge" filter to the same pair.

## Before building (for the coordinator)

1. **Answer the spec gap (B9 (a) or (b)) with the owner.** Record
   `plan_approved` only after that answer. `/auto` stops here with
   `plan found the spec incomplete`.
2. **§110 merged first** (`blocked_by: 110`, already recorded). Then spawn
   §111 from the new `main` and re-read the docs citations (§110 edits the
   same paragraphs).
3. **Cross-spec note for §112 (not a §111 gap).** §111 B4 leaves the queue
   listing without a fetch. §112 B7 adds `git fetch --prune` to it. Whichever
   of §111/§112 is built second adapts the "listing does not fetch"
   assertion. §112 can reuse `fetchOrigin` and `FETCH_TIMEOUT_MS` from
   `main-sync`.
4. **§113's plan** should read this plan's "Where this goes" and build on
   `scripts/main-sync-lib.mjs` / `scripts/main-sync.mjs` rather than create
   them. If §113 is planned before §111 is built, it should name the API
   above.
5. **After the merge (the owner's step):** the first real `/intent` on either
   computer is the first real claim push to GitHub. If auto mode denies
   the agent's `npm run claim`, the owner runs it in a terminal. Then do AC7:
   `npm run queue -- --next-id` on the other computer prints the following
   id. Local `main` must be pushed (by a delivery) before the first claim, or
   claim refuses on the non-record commits it finds (Risks).

## Amendments

- 2026-12-22, eric@new-lenovo: "111 F29 a, F30 by hand" (the review of the merge of main): §113 has landed and `deliver` fast-forwards a `main` that is behind (`syncMain`), so subtask 5's "Until §113 …" lines in `CLAUDE.md` (and the Risks entry's "Until then") no longer apply; the two lines are deleted. F30: the duplicate §52 orchestrator paragraph that rework round 1 (196803a) left in `README.md` is deleted.

- 2026-12-22, eric@new-lenovo: "111 F1 F2 F5, F3 a F4 a" (answered "yes"): spec B4 amended, the listing fetches through §112's fetch. The merge review's F1 (hold's B13 pointer line), F2 (a failed-fetch claim test), F3 (a: "A second exception (§111):" and "the one push an agent may make, besides `/intent`'s claim (§111)") and F5 (a Progress line for the merge's test changes) are fixed by hand.

- 2026-12-21, eric@new-lenovo: "111 fetch a, merge main into 111 and 113": spec B1 now uses §112's fetch (`branch-copy-io.mjs` `fetchOrigin`, with `--prune`); §111's own `fetchOrigin` in `main-sync.mjs` goes, and `main` is merged into the branch, conflicts resolved to §112's homes.

- Review round 2, F19 → taken: a (eric@new-lenovo, 2026-12-21: "111 F19 a"). "A local or remote branch" (subtask 3, the B9 Tests row) means this draft's own branch: an `origin/` intent branch counts as past claiming only when its id is the draft's current id and its slug is the draft's slug. The other computer's `origin/feat/<id>-<their slug>` never counts; it is what the renumber steps away from.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->

### 2026-12-21 — all subtasks (implementer)

Commits: `§111: main-sync helper, shared with §113`; `§111: --next-id fetches and counts origin`; `§111: claim checks and renumbering`; `§111: npm run claim pushes the draft, renumbering on a race`; `§111: /intent claims its id; the rules name the exception`; `§111: in review`.

- **1 (helper).** `scripts/main-sync-lib.mjs` (`classifyMain`, `syncPlan`, `PUSH_ARGS`, `assertSafePush`, `pushRejection`, `FETCH_TIMEOUT_MS`) and `scripts/main-sync.mjs` (`fetchOrigin`, `hasOrigin`, `aheadBehind`, `unpushedCommits`, `rebaseOntoOrigin`, `pushMain`). Tests: `main-sync-lib.test.mjs` (6 cases).
- **2 (counting).** `nextId` takes `originTexts`; `intentDirsAt`, `remoteIntentBranches`, `nextIdSources` live in `session-io.mjs`; `queue-io.mjs` gains `nextIdNow()` (the one place the id is computed), `queue.mjs` fetches unless `--no-fetch`. Tests: `queue-lib.test.mjs` (3 new `nextId` cases) and a `--next-id with an origin (§111)` describe in `queue.test.mjs` (7 cases: two-clone count, remote branch, no `--prune`, abandoned folder, listing does not fetch, failing fetch, no origin).
- **3 (pure checks).** `claim-lib.mjs` with `claim-lib.test.mjs` (14 cases).
- **4 (`npm run claim`).** `claim.mjs`, `package.json` `claim`; `claim.test.mjs` (12 cases, real git, bare origin, two clones; the race uses a real `pre-push` hook and asserts the reflog only moved forward).
- **5 (docs).** `claim-docs.test.mjs` (8 cases), the B7 sentence in `CLAUDE.md`, `REVIEW-POLICY.md`, `intents/README.md`; skills (`intent` 0.1.6, `spec`, `build-plan`); `sdlc.md`; `README.md`; pointer line in `hold.mjs` and spawn's first take (one assertion each in `holder.test.mjs`).
- **Divergences.**
  - `pushRejection` also counts the server's `cannot lock ref ... is at X but expected Y` (`failed to update ref`) as a non-fast-forward race: that is what git reports when the other push lands between the ref advertisement and the update, which is exactly what a `pre-push` hook can force. A lock held by another process is still `other`.
  - `pastClaiming` in `claim.mjs` counts local branches and worktrees that carry the id, and the draft folder's files and later commits; it does not count remote branches (the other computer's `feat/<id>-…` would otherwise block every renumber once §112 pushes branches).
  - `claim.test.mjs` is 12 cases (some of the plan's table rows share a case); the 3-try test uses a hook that pushes a new record from the other clone each time.
  - `scripts/intent-check-named.test.mjs` (§110's) failed on `main` itself: its "existing metadata" case checked every recorded gate against a fixture list (`desk,laptop`), and `/drain` recorded `auto_authorized` for `eric@new-lenovo`. It now reads the real `maintainers.yml`. Not part of the plan; needed for a green `verify`.
  - The docs test was written after the doc edits, not first (it passed at once).
- **Not run:** `npm run e2e` and a live check (not owed, see Validation); no real `github.com` push (AC7 is the owner's step).

### 2026-12-21 — rework after review round 1 (implementer)

Commits: `§111: rework round 1 - second renumber uses the current id, status checks own folder, ...` (code, tests, docs) and the commit adding this entry.

- **F10.** `pastClaimingFor` takes the current id and `renumberCommit(claim, oldId, newId)` takes the id the draft holds now; new race test 7 to 8 to 9 (a second renumber) asserts folder, `id:`, title, and the pushed commit subject all end at 9.
- **F1.** `--status` compares this clone's own folder (tracked on main, else on disk) with origin/main's; new "other computer took `7-a`, this clone holds `7-b`" case expects `unclaimed`; the claimed case is pinned with `toBe`.
- **F2.** Five cases (tracked extra file, untracked `spec.md`, local `feat/7-b`, worktree `.../7-b`, later unpushed commit) each expect exit 1, "cannot be renumbered", and origin, local folder and log unchanged.
- **F3.** `claim.test.mjs` and `queue.test.mjs` helpers (git, CLI, `isAncestor`) throw unless the cwd resolves under `os.tmpdir()`.
- **F4, F12 (skill).** `intent` skill: `whoami` runs before the folder is written and a failure stops; step 4's claim makes the commit; a non-race rejection is reported as claim printed it. The `intent` skill version was left at 0.1.6.
- **F5.** Race where origin holds `7-a` and `9-x`; expects `10-b`.
- **F6.** Queue origin test pushes a `plan-history.md` with `§120`; `--next-id` prints 121.
- **F7.** One commit adding `intents/7-a/` and `intents/1-seed/x.md`; expects "committed alone", origin unchanged.
- **F8.** A failed `rebase --onto` is aborted and fails with "main is where it was" plus the unclaimed sentence; tested with a `pre-rebase` hook that declines, then the same claim succeeds once the hook is removed (the test cannot show the abort itself, since the hook stops git before a rebase starts).
- **F9.** README: the §110 and §111 paragraphs moved after the orchestrator text, before "Drain and the inbox".
- **F11.** First rejection logs `try 2 of 3`; the third logs `no tries left` (not "try 4 of 3").
- **F12 (code).** Untracked files of the draft folder count as past claiming.
- **Last LOW (empty origin):** left, as the spec does not cover it.
- **Tests.** Suite: 154 files, 2387 passed, 2 skipped (was 2376 passed); `claim.test.mjs` 22 cases (was 12); lint unchanged at 17.
- **Mutants** (each on the full suite, restored by copy, `git status --short` clean): M26 killed (`an id already on origin is never renumbered ... --status says claimed`); M7 killed (past-claiming case "a local branch carrying the id"); M8 killed ("a worktree carrying the id"); M10 killed ("a later unpushed commit touching the folder"); M11 killed (5 past-claiming cases); M18 killed (queue test "counts origin's plan-history.md"); M29 killed ("refuses a claim commit that also adds a file in another intents/ folder"); M33 killed ("the renumber target is the next free id", F5); F10b (`renumberCommit(claim, id, ...)`) killed by the 7-8-9 race test; F10a (`pastClaimingFor(..., id)`) survives the full suite and is near-equivalent (after a renumber `cid` is the id `nextIdNow` picked, which already skips any id on a local branch; review F15, F16).
- **Diverged.** None from the plan; `check:intent` still FAILs only on the owed live check (the owner's gate).

### 2026-12-21 — rework after review round 2 (implementer)

Commits: `c04b434` (code, tests, skill) and the commit adding this entry.

- **F19 (a).** `pastClaimingFor` also counts an `origin/` intent branch whose id is the current id and whose slug is this draft's slug (`remoteIntentBranches` filtered by both); the other computer's `origin/feat/<id>-<their slug>` never counts. Tests: case "this draft's own branch on origin" in the past-claiming table (refused, nothing rewritten), and "another slug on origin with the id, or this slug with another id" (`feat/7-other`, `feat/3-b`: still renumbered to 8).
- **F14.** The F8 test uses a `reference-transaction` hook declining once the `prepared` transaction on `refs/heads/main`; asserts `.git/rebase-merge` absent; the hook is removed before the second claim. (The old Progress sentence, that the test cannot show the abort, no longer holds.)
- **F17.** "stops after 3 rejected tries" expects `no tries left` and not `try 4 of 3`.
- **F18.** The F8 test expects the unclaimed sentence in stderr and no stack frame.
- **F13, F20.** `/intent` SKILL §4 opens with `npm run whoami`; step 3 says "Set `holder:` to the `whoami` result"; step 4: "If claim refuses or fails, report its own output, then the unclaimed sentence." Skill version unchanged (already bumped on this branch).
- **F21.** `rejectedText` says "This rejection renumbered or rewrote nothing."; tests in `claim-lib.test.mjs` and the non-race e2e case.
- **F16.** The round-2 "Mutants" bullet corrected above (F10a survives).
- **Mutants** (full suite, restored by copy, `git status --short` clean after each): N2 killed by "a renumber whose replay fails leaves main where it was (F8)"; N4 killed by "stops after 3 rejected tries"; N5 killed by the F8 test; F19a (drop the slug filter) killed by "another slug on origin with the id ... is renumbered"; F19b (drop remote branches) killed by "this draft's own branch on origin (F19)"; F19c (drop the id filter) killed by the "another slug ... another id" test; F21 (old text) killed by the claim-lib text test and "a rejection that is not a race stops".
- **Tests:** `npm run verify`: 154 files, 2390 passed, 2 skipped (2392); round 2 had 2387 passed, so +3 tests (F19 own-branch case, F19 near miss, F21 text).
- **Divergences:** none.

- 2026-12-22, merge of `main` (cafe1b4) and its review fixes (F1, F2, F3, F5). The merge changed tests: pruning expects 81, not 91; "the listing fetches, and `--no-fetch` skips it"; the failing-fetch test expects "is unclaimed until"; the holder test dropped `npm run claim -- 60`. Fixed after review: F1 restored `hold.mjs`'s B13 pointer line (`on main, not pushed: npm run claim -- <id> pushes it (on your request)`) and the holder test's `npm run claim -- 60` assertion; F2 added "an origin that cannot be fetched stops the claim ..." to `claim.test.mjs`, and mutant M3 (`if (!fetched.ok)` made `if (false)`, restored by copy) is killed by exactly that test (1 failed, 2524 passed); F3 (a) the claim is worded as a second exception (§111) in `CLAUDE.md`, `REVIEW-POLICY.md` and, for "the one push an agent may make", `CLAUDE.md` and `README.md`. `npm run verify`: 167 files, 2525 passed, 2 skipped (2527); lint warnings 17.

- 2026-12-22, merge of `main` (§113, §125), merge commit 6f59274. Conflicts: `.claude/skills/intent/SKILL.md` (kept both: §125's `found:` sentence in step 4 item 3 and §111's whoami, holder and claim text; `metadata.version` and both stamps 0.1.7 -> 0.1.8, one above both sides' 0.1.7); `scripts/main-sync-lib.mjs`, `scripts/main-sync-lib.test.mjs`, `scripts/main-sync.mjs` (add/add: main's file already held §111's part as a prefix, so main's version taken whole, with §111's `hasOrigin` export, which `claim.mjs` imports, put back in `main-sync.mjs`; no duplicate function or import). No test changed by the merge; none pins the intent skill's version. `npm run verify`: 170 files, 2638 passed, 2 skipped (2640); lint 17 warnings (cap 17).

- 2026-12-22, correction of the merge entry above (merge review F27, F28). That entry is wrong for the test file: `scripts/main-sync-lib.test.mjs` taken whole from `main` did not hold all of §111's cases, so the merge did change the tests (it dropped some). It also omits that `rebaseOntoOrigin` now runs `git rebase --no-autostash --no-update-refs origin/main` (harmless for the claim). F27 restored, beside §113's cases and with none of §113's removed or changed: in `syncPlan (shared with §111)`, "a behind main has nothing local to send (§111)" and "lists every refused commit, not only the first (§111)"; in `push`, "refuses every force, delete or other ref (§111)" (`-f`, `main:other`, `feat/1-x`, `--delete`, `--mirror`); in `push`, "reads the other git messages (§111)" (`(non-fast-forward)`, "Updates were rejected ...", `cannot lock ref ... but expected`, the held lock `Unable to create 'main.lock'` -> `other`, `protected branch hook declined`, `Could not resolve host`, `pre-receive hook declined`). Mutants, each applied to `scripts/main-sync-lib.mjs`, run with `npx vitest run scripts/main-sync-lib.test.mjs` and restored by copy: N3 (`kind === 'same' || kind === 'behind'` -> `kind === 'same'`) killed by "a behind main has nothing local to send (§111)"; N4 (`break` after the first refusal) killed by "lists every refused commit, not only the first (§111)"; N6 (the exact-`PUSH_ARGS` check -> `if (false)`) killed by "refuses every force, delete or other ref (§111)" (`push origin feat/1-x` did not throw). The test file now has 36 tests, all passing; the line numbers in the brief were two lines off in the merged file (38 and 40 held N4 and N3), the mutants were the ones described. `npm run lint`: 17 warnings.
