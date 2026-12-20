<!-- generated-by: heraklios/spec@0.1.0 -->
# §112 spec — Intent branches are pushed while in progress, and queue, sessions and the orchestrator show the other computer's work

Accepted intent: [intent.md](intent.md)

Written against `main` at `69c04b1`.

**Decided with the owner (2026-12-19, "all recommended, public work in progress is fine"):** 4. The implementer pushes its own branch after each phase through `npm run push-branch` (B1, B3). 5. `hold` writes `holder:` on the branch and pushes the branch; `main` follows at its next push (B9, B10). 6. The orchestrator disables every button, gate buttons included, for an intent held elsewhere (B16). Public work in progress on the public repository is accepted (owner: "public work in progress is fine").

**Bound by §110's accepted spec** ([../110-two-people-two-computers/spec.md](../110-two-people-two-computers/spec.md)):
the first use is one person on two computers; a person on a computer is
`<handle>@<computer>` (`npm run whoami`, §110 B2); records carry a UTC stamp
(§110 B4); `holder:` lives in `metadata.yml` on `main` (§110 B9); `/spawn`,
`/auto` and the orchestrator refuse an intent held by another
`<handle>@<computer>` (§110 B10); `npm run hold -- <id>` hands over (§110 B11);
§110 pushes nothing. This spec adds the pushes and the reading of what was pushed.
§111 (ids claimed by pushing new intent folders to `main`) and §113 (delivery
with a moving `main`) are left alone.

## Sources that apply

| Source | What it settles |
| --- | --- |
| intent §112 "Outcome", "Constraints" | "pushed to GitHub when it is spawned and after each coordinator write (round start, review, stop, live-check result) and each implementer phase, never forced"; "`main` is still pushed only by `npm run deliver` (and §111's claim)"; "a rejected branch push stops and reports"; "The session log stays local and never committed" |
| `CLAUDE.md` → "How work flows" | "An agent merges, pushes, deletes a branch or removes a worktree only when the owner explicitly asks for that action in the current conversation" (the rule this spec narrows for one push) |
| `.claude/skills/auto/SKILL.md` §8, §10 | "Never run `/deliver`, `npm run deliver` without `--dry-run`, or any merge, push, branch deletion or worktree removal"; brief rule "never merge, push, rebase or delete a branch or worktree" |
| `.claude/agents/heraklios-implementer.md` item 6 | "Do NOT push, do NOT merge, do NOT touch `main`" |
| `.claude/agents/heraklios-reviewer.md` item 6 | "**Nothing touched `main` and nothing was pushed**" |
| `.claude/agents/heraklios-konmari.md`, `heraklios-live-checker.md` | "never merge, push, rebase or delete a branch or worktree" |
| `tools/orchestrator/orchestrator-lib.mjs:215` (`roleLaunch`) | the implementer brief line "Never push, merge, rebase or record a gate." |
| auto-mode rule (owner's settings) | "Bash(git push --force*) in evarnild/product-advice-agent — repo is public … force-push would be destructive and unrecoverable" |
| `scripts/session-io.mjs:54` `readIntentMetadataFromBranch` | reads `refs/heads` only: "`for-each-ref --format=%(refname:short) refs/heads`" |
| `scripts/queue-lib.mjs` `pickSource` | "while that branch exists and is not merged, the branch wins"; "when `main` holds a terminal status the branch is ignored" |
| `scripts/sessions.mjs` | one row per `git worktree list` entry; session state from `.git/heraklios-sessions.jsonl` |
| `scripts/spawn-intent.mjs` `spawn()` | "`if (branchExists(root, branch)) git(root, 'worktree', 'add', path, branch); else git(root, 'worktree', 'add', '-b', branch, path, option('--base', 'main'))`" (local branches only) |
| `scripts/deliver.mjs` `checkStart`, `cleanup` | deliver already fetches (`if (!dryRun) gitOk(root, 'fetch', '-q', 'origin')`); cleanup ends with "`git branch -d ${loc.branch}`" and never touches the remote branch |
| `tools/orchestrator/state.mjs` `sourceOf` | locations `worktree`, `main`, `branch` ("a branch without a worktree: read through git, never written") |
| `tools/orchestrator/public/app.js:5` | "`const POLL_MS = 3000;`" (the page reloads the state every 3 s) |
| `.claude/settings.json` | hooks only (`session-event.mjs` on SessionStart, UserPromptSubmit, Stop, Notification, SessionEnd); no permissions |

## Behaviour

**Pushing**

- **B1 — One push command.** `npm run push-branch -- <id>`
  (`scripts/push-branch.mjs`, its pure half in `push-branch-lib.mjs`) is the
  only way an agent pushes an intent branch. It pushes exactly the intent's own
  branch (`branchFor(metadata)`, `feat/<id>-…` / `fix/<id>-…`) to `origin` under
  the same name, as `git push origin refs/heads/<b>:refs/heads/<b>` (plus
  `--set-upstream` the first time), from any checkout of the clone. It never
  passes `--force`, `--force-with-lease`, `--mirror`, `--all`, `--tags`,
  `--delete` or a `+` refspec. It refuses, before running git: `main`,
  `stable` or any name that is not the intent's branch; an intent whose holder
  (B9) is another `<handle>@<computer>`; a clone with no `origin`; a clone where
  `npm run whoami` fails (§110 B2).
- **B2 — What a push can end in.** `pushed <old>..<new>`, `up to date`
  (exit 0); `rejected` (exit 1: origin's branch has commits this one lacks; it
  prints the commands to look, `git fetch origin` and
  `git log <b>..origin/<b>`, and says it is never forced); `refused` (exit 1,
  B1's checks); `origin not reached` (exit 3: offline or no credentials; it
  says the next push will carry these commits).
- **B3 — Who pushes, and when.** Three callers, nobody else:
  - `npm run spawn` pushes the branch once its worktree exists (B15);
  - the coordinator runs `push-branch` after every commit it makes on an intent
    branch: `/auto` step 1 (run started or resumed), step 5's round start, each
    round's `review.md`, each stop (step 9), the ship stop (step 8); `/review`'s
    `review.md`; `/live-check`'s commit (with §110 B13's `live-check/` copy);
    the end of `/konmari` (pushing the konmari agent's commits, which that agent
    never pushes itself);
  - the implementer runs `push-branch` after each phase's `## Progress` entry is
    committed and after the `status: in-review` commit.
  The reviewer, live-checker and KonMari agents never push. A commit on `main`
  before the branch exists (an unspawned intent's spec, plan or gate) is not
  pushed by this spec: it travels when the branch is created from `main` and
  pushed (B15), or with §111's claim and §113's delivery.
- **B4 — A failed push in a run.** `rejected` or `refused` stops the caller: the
  implementer stops work and reports it; `/auto` stops with
  `auto_stopped: branch push rejected` (or `branch push refused`), recorded in a
  local commit, and reports B2's text; the resume clears the cause first (the
  person says it is cleared), then pushes again. `origin not reached` does not
  stop anything: the work goes on locally and `npm run sessions` shows the
  branch as unpushed (B13).
- **B5 — The safety rules say so.** Every "never push" rule becomes "never push,
  except the intent's own branch through `npm run push-branch -- <id>`: never
  forced, never `main`, never another branch", in: `CLAUDE.md` ("How work flows"
  and "Parallel sessions"), `.claude/skills/auto/SKILL.md` §8 and §10, the
  implementer, reviewer ("nothing was pushed except the intent's branch by
  `push-branch`"), KonMari and live-checker agent files (KonMari and
  live-checker keep "never push" outright: they are not callers in B3), the
  `/spawn`, `/review`, `/live-check` and `/konmari` skills where they push, the
  orchestrator's implementer brief (`roleLaunch`) and spawn's `CLAUDE.local.md`
  brief (`sessionBrief`), the `.codex/agents/*.toml` copies of the agent files, and
  `REVIEW-POLICY.md` → "Merging" (the rule that an agent pushes only on the
  owner's request gets the same exception; its live-checker rule stays "never
  push"; amended, G1 (a), owner: "accept all recommendations from 110 112 and 113", 2026-12-20). A raw
  `git push` stays forbidden to every agent; `npm run deliver` keeps its own
  push of `main`.
- **B6 — The auto-mode rules are checked.** The push B1 runs never matches the
  rule `git push --force*`. The plan quotes the auto-mode rules in force when it
  is written and checks that `npm run push-branch -- <id>` is approved in an
  auto-mode session (AC10). If it is denied, the work stops there and the
  person decides; it is never done another way. `.claude/settings.json` is not
  changed by this spec.

**Reading the other computer**

- **B7 — A fetch first.** `npm run queue` and `npm run sessions` run
  `git fetch --prune --quiet origin` before reading (at most 15 s; `--no-fetch`
  skips it). When it fails they print one line, `origin not reached (<why>);
  remote branches as last fetched <YYYY-MM-DDTHH:MMZ>` (the time of the last
  successful fetch), and go on with the remote-tracking refs they have. The
  orchestrator calls both with `--no-fetch` and fetches by itself at most once
  every 60 s (the time kept in memory only), and its page shows the last fetch
  time.
- **B8 — Which copy of a branch speaks.** For each intent the scripts look at its
  local branch `refs/heads/<b>` and its remote one `refs/remotes/origin/<b>`:
  equal, or only one exists: that one; local ahead: the local one,
  `unpushed <n>`; origin ahead: origin's, `behind origin <n>` (the other
  computer moved it); diverged: origin's metadata, plus a Problems line
  `§<id>: <b> and origin/<b> have diverged; nothing is forced, decide which to
  keep`. `pickSource`'s rules hold for the chosen copy (a terminal status on
  `main` wins; a branch merged into `main` is ignored). Two different branch
  names for one id, across local and remote, stay a `branch conflict`.
- **B9 — The holder as this computer sees it.** §110's `holder:` on `main` is
  copied onto the intent's branch (the branch is created from `main` after
  §110's first-spawn holder commit, and `hold` writes both, B10). The holder an
  intent has here is the `holder:` of the copy that speaks (B8), else of
  `main`, or of `origin/main` where local `main` is behind it. "Worked on here"
  means that holder is this clone's `npm run whoami`; "elsewhere" means another
  `<handle>@<computer>`; an empty holder is neither (§110 B10: held by nobody).
- **B10 — Handover with a branch** (adds to §110 B11). `npm run hold -- <id>`
  fetches; if `origin/<b>` exists it brings the local branch to it (creates it
  from `origin/<b>`, or fast-forwards it; diverged: refuses with the commands,
  rewrites nothing); it commits `holder: <me>` on `main` (§110) and the same
  one-line change on the branch, `§<id>: held by <me>`, and pushes the branch
  (B1). From then on the other computer reads the new holder from `origin/<b>`
  (B9) and refuses the intent (B14), and its own pushes of the branch are
  rejected (B2) until it fetches. With no branch anywhere, `hold` does only
  §110's `main` commit and says the other computer sees it once `main` is pushed
  (§111, §113).
- **B11 — A stale branch.** An intent branch on `origin` is **stale** when its
  holder (B9) is elsewhere, its status is not terminal, and its tip's committer
  date is more than 7 days old. Queue, sessions and the orchestrator show
  `stale <n>d`. Stale changes only what `hold` says: on a stale branch it goes
  ahead on the person's request; on a branch held elsewhere that is not stale it
  first says `last pushed <age> ago from <holder>; work there may be unpushed`,
  and an agent asks for a confirming "yes" (as §110 B12) before running it.
  Any maintainer may take over either kind (co-owners). Nothing is taken over
  or deleted automatically; an abandoned intent is ended with `status:
  abandoned` as today, and its remote branch is deleted only on the person's
  explicit request.
- **B12 — The queue shows the holder and where.** Each `npm run queue` line adds
  `held <handle>@<computer>` (or `held by nobody`), `here` or `elsewhere`, and
  any of `unpushed <n>`, `behind origin <n>`, `stale <n>d`. The source column
  can now also say `origin`. `--json` adds `holder`, `where`
  (`here`|`elsewhere`|null), `remote` (`{ ahead, behind }` or null) and
  `staleDays` (or null). `--next-id` is §111's and unchanged here.
- **B13 — Sessions shows the other computer without its sessions.** Worktree rows
  gain a `pushed` column (`=`, `↑<n>`, `↓<n>`, `diverged`, `none` when origin has
  no such branch) and the holder. One extra row per remote intent branch whose
  holder is elsewhere and that has no worktree here: id, `origin/<b>`, status,
  gates and `auto_*` from that branch, ahead/behind `main`, holder, `stale`, and
  the session column `elsewhere (<holder>)`, with no port, no dirty count and no
  session detail. Nothing from the session log is pushed or read from the other
  computer; `.git/heraklios-sessions.jsonl` stays local and uncommitted.
- **B14 — Refusing an intent held elsewhere.** §110 B10's refusal reads the
  holder through B9, so it sees a handover made on the other computer. Its text
  names the holder, when `origin/<b>` was last pushed, and the way over:
  `§<id> is held by <holder> (origin/<b> pushed <age> ago). To take it over:
  npm run hold -- <id> (push from <holder> first if it has unpushed work).`
  It applies to `npm run spawn`, `/auto`, B1, and the orchestrator (B16).
- **B15 — Spawn adopts and pushes the branch.** `npm run spawn -- <id>` fetches
  the intent's branch, then: no local branch but `origin/<b>` exists: creates
  the local branch tracking it and the worktree on it; local behind origin:
  fast-forwards it first; diverged: refuses before creating anything, with the
  commands; neither: creates it from `--base` (default `main`) as today. Once
  the worktree exists it runs B1. A `rejected` or `refused` push is reported and
  the worktree is kept; `origin not reached` is a warning.
- **B16 — The orchestrator for an intent held elsewhere.** Such an intent's
  location is `{ kind: 'elsewhere', holder, branch: 'origin/<b>' }`, read through
  git and never written. Its next step is `Held by <holder>: work there, or hand
  it over (npm run hold -- <id>)`, owner `none`. Every button for it is disabled
  with that reason: Spawn, Remove, Auto, the implementer and reviewer launches,
  every gate button and Ship. The server refuses the same routes with 409 and
  the same text, so a POST cannot skip it. A gate of such an intent is recorded
  on the holder's computer, or here after `hold` (§110 B12 still lets any
  maintainer record it; this only says where the file is written).
- **B17 — Delivery deletes the remote branch too.** `npm run deliver`'s start
  (after the fetch it already does) stops when `origin/<b>` has commits the local
  branch lacks: `the other computer pushed to <b>; bring it here first:
  git merge --ff-only origin/<b> in the worktree`. Its remove step, after
  `git branch -d`, fetches `origin/<b>` once more and runs
  `git push origin --delete <b>` only if that tip is contained in `main`: done
  as `deleted origin/<b>`; `skipped` when origin has no such branch; `LEFT`
  with the exact command when the tip is not in `main` or the push fails. Never
  forced. `--dry-run` says `would delete origin/<b>`; `--cleanup` retries it.

## Interpretations

- **"Each implementer phase."** Read as each `## Progress` entry the implementer
  commits (one per plan phase, implementer item 6) and its `in-review` commit,
  not every commit: the implementer commits early and often, and a push per
  commit adds nothing the other computer can act on.
- **"Each coordinator write (round start, review, stop, live-check result)."**
  Read as every commit the coordinator makes on the branch, which is that list
  plus the run start and the ship stop (`/auto` §1, §8): the same rule for
  every write is simpler to keep than a list.
- **"Never forced."** Read as no option or refspec that can move a remote branch
  backwards or sideways: `--force`, `--force-with-lease`, `--mirror` and `+`.
  `--delete` is allowed in `deliver`'s remove step only, and only for a tip
  already in `main` (B17), so nothing is lost.
- **"Worked on here or on the other computer."** Read from the holder (B9), not
  from a worktree's existence: the other computer's worktrees are not visible,
  and the holder is the record the two computers share.
- **"Stale."** The intent leaves it open; 7 days of no pushed commit is chosen
  because a run pushes at every round and phase (B3), so a live intent is never
  that quiet. It only colours the handover message; holding stays a person's act.

## Acceptance criteria

- **AC1 (B1, B2)** — `scripts/push-branch-lib.test.mjs`: the git argument array
  is exactly `['push', 'origin', 'refs/heads/<b>:refs/heads/<b>']` (plus
  `--set-upstream` when there is no upstream), with no `--force*`, `--mirror`,
  `--all`, `--tags`, `--delete` or `+`; `main`, `stable`, another intent's
  branch, a holder elsewhere, no `origin` and a failing `whoami` are each refused
  with their own message; git's stderr is classified into `rejected` and
  `origin not reached` with exit codes 1 and 3.
- **AC2 (B1, B2)** — `scripts/push-branch.test.mjs`, two clones of a bare origin
  in a temp dir (as `deliver.test.mjs`): a push lands; a second is `up to date`;
  after the other clone pushes, a push is `rejected` and origin's tip is
  unchanged; with origin's URL unreachable the exit code is 3.
- **AC3 (B7, B8, B9, B12)** — `scripts/queue-lib.test.mjs`: the copy picked for
  equal, local-ahead, origin-ahead and diverged branches; `holder`, `where`,
  `remote` and `staleDays` in `--json`; the diverged Problems line.
  `scripts/queue.test.mjs` with two clones: an intent spawned and pushed in clone
  A shows in clone B with source `origin`, `elsewhere` and A's holder; `--no-fetch`
  does not fetch; an unreachable origin prints the B7 line and still lists.
- **AC4 (B13)** — `scripts/session-lib.test.mjs`: the `pushed` column values;
  an `elsewhere` row has no port, dirty or session fields; `sessionsData` carries
  the holder; no `elsewhere` field comes from the event log.
- **AC5 (B14, B15)** — `scripts/spawn-intent.test.mjs`: spawn adopts
  `origin/<b>` when there is no local branch; fast-forwards a local branch behind
  it; refuses a diverged one before creating anything; refuses an intent whose
  holder on `origin/<b>` is elsewhere after a handover made in the other clone,
  with B14's text; after a spawn, origin has the branch.
- **AC6 (B10, B11)** — a test of `hold` with two clones: it brings the branch to
  origin's tip, commits `holder:` on `main` and on the branch, pushes the branch;
  the first clone's spawn and push are then refused and rejected; diverged is
  refused; the not-stale warning and the stale case each give their text.
- **AC7 (B7, B16)** — `tools/orchestrator/orchestrator-lib.test.mjs` and
  `state.test.mjs`: an `elsewhere` location, its next step, every button's
  `allowed: false` with the reason; the fetch runs at most once per 60 s with an
  injected clock; `server.test.mjs`: Spawn, Remove, Auto, launch, gate and ship
  routes answer 409 for such an intent.
- **AC8 (B17)** — `scripts/deliver.test.mjs`: a delivery deletes `origin/<b>`;
  the start stops when origin's branch is ahead of the local one; the remove step
  is `LEFT` when origin's tip is not in `main`; `skipped` when origin has no such
  branch; `--dry-run` prints `would delete origin/<b>` and changes nothing.
- **AC9 (B5)** — a docs test (beside §110 AC7's): every file B5 lists names
  `npm run push-branch` wherever it allows a push, none still says a bare "never
  push" where B3 makes it a caller, none allows a raw `git push`; and a test that
  `scripts/push-branch*.mjs` contains no `--force` and no `+refs`.
- **AC10 (B6)** — manual check, recorded in `review.md`: in an auto-mode session
  in an intent worktree, `npm run push-branch -- <id>` runs without a denial, and
  the auto-mode rules quoted in the plan are the ones in force.
- **AC11 (B3, B4, B12–B16)** — live check (two clones on one machine stand in for
  the two computers): `/spawn` in clone A; clone B's `npm run queue`, `npm run
  sessions` and orchestrator page show the intent `elsewhere` with A's holder and
  no session detail; B's Spawn and Auto are refused; `npm run hold` in B; A's
  spawn is then refused and A's next `push-branch` rejected. The steps that push
  (spawn, `hold`, `push-branch`) are `owner only`: the owner runs them in two
  disposable clones of a local bare repository in a temp folder, never GitHub;
  the agent runs the read-only steps (queue, sessions, the page's disabled
  buttons). The live-checker's "never push" is unchanged (amended, G2 (a),
  owner: "accept all recommendations from 110 112 and 113", 2026-12-20).

## Non-functional

- **Engine/presentation split, save format, undo, AI/harness:** not touched; this
  is the development kit (`scripts/`, `tools/orchestrator/`, `.claude/`,
  `.codex/`, docs).
- **Public repository.** The auto-mode rule records that the repository is
  public, so every pushed intent branch (its spec, plan, `review.md`, §110 B13's
  committed live-check screenshots) is public while in progress, not only once
  merged. Nothing from the session log, `CLAUDE.local.md` or `saves/` is ever in
  a pushed commit (all already ignored or outside the repo).
- **Speed:** the 3 s page poll never fetches; a CLI fetch is capped at 15 s.
- **Size:** `scripts/deliver.mjs` is at 471 lines today and §110 adds to it; B17's
  logic goes into `deliver-lib.mjs` or a new module, not into `deliver.mjs`.
  `queue.mjs`, `sessions.mjs` and `spawn-intent.mjs` keep their git half thin,
  with the rules in their libs.

## Out of scope

- Pushing `main` (§111's claim, §113's delivery); the visibility of commits made
  on `main` before an intent has a branch.
- Fetching and fast-forwarding `main`, rebasing a branch behind a moved `main`,
  and showing that `origin/main` moved (§113).
- Claiming ids (§111).
- Any session detail from the other computer, and any shared session log.
- Deleting stale or abandoned remote branches automatically.
- Changing `.claude/settings.json` (permissions or hooks).

## Assumptions I made

- Both computers' clones use the remote name `origin` for the GitHub repository
  and have push access (intent assumption).
- `npm run hold` and `npm run whoami` exist from §110 (this intent is
  `blocked_by: 110`); B10 extends `hold` rather than adding a second command.
- An offline push is a warning, not a stop (B4): the intent's constraint "a
  rejected branch push stops and reports" names rejection, and stopping a run
  for a lost network would block one person working on a train.
- The implementer pushes for itself (B3) through `push-branch`, because the
  coordinator cannot see a background implementer's phases as they happen;
  KonMari, reviewer and live-checker do not (question 1).
- Handover is made visible through the branch (B9, B10), because `main` is not
  pushed in progress; an intent with no branch is handed over on `main` only
  (question 2).
- The orchestrator disables gate buttons, not just Spawn and Auto, for an
  intent held elsewhere, because writing that gate here means committing to a
  copy of the branch the other computer is moving (question 3).
- 7 days for stale, 60 s between the orchestrator's fetches and 15 s for a CLI
  fetch are constants in their libs, not settings.
