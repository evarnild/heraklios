<!-- generated-by: heraklios/build-plan@0.2.0 -->
# §112 plan — Intent branches are pushed while in progress, and queue, sessions and the orchestrator show the other computer's work

Intent: [intent.md](intent.md) · Spec: [spec.md](spec.md)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

Re-read on `main` at `2c7c4e5`. That commit changed only
`intents/110-two-people-two-computers/` since the spec's `2d27af7`
(`git diff --stat 2d27af7 2c7c4e5`), so every code line below holds at both.

**Built on §110 as if merged** (`blocked_by: 110`). §110 is plan-approved
but unbuilt. Every §110 name below comes from its accepted spec and approved
plan, not from code. The implementer re-reads them on `main` after §110's
merge, before subtask 1 ("Before building" item 1):

- `scripts/maintainers-lib.mjs`: the list, `hashEmail`, `resolvePerson`,
  `formatStamp`.
- `scripts/maintainers-io.mjs`: this clone's `user.email`,
  `heraklios.computer` and `maintainers.yml`.
- `scripts/whoami.mjs`: `npm run whoami`.
- `scripts/holder-lib.mjs`: `holderVerdict` (mine, free, or held by another,
  with the handover command) and `setHolder` (replaces or inserts the
  `holder:` line after `slug:`).
- `scripts/hold.mjs`: `npm run hold -- <id> [--check]`, a commit on `main`
  `§<id>: held by <who>`.
- §110's holder check in `spawn-intent.mjs`, placed after `refuseIfBlocked`,
  which commits an empty holder on `main` before it creates the branch.
- `autoLaunch(autoStopped, id, holding)` in
  `tools/orchestrator/orchestrator-lib.mjs`.
- `holder` on each `queue.mjs` row, taken from `mainMeta`.

The owner's labels are `eric@old-lenovo` and `eric@new-lenovo`, with one
email (§110 plan, "Owner's answers"). Tests use those labels.

## Spec gaps

Two. Neither changes the design. Both need the owner's answer before
`plan_approved`, because `/build-plan` step 3 does not decide them. The
defaults are written into the subtasks, marked "(gap G1/G2 default)".

- **G1 — B5's file list leaves out `REVIEW-POLICY.md`.** B5 says that
  "Every 'never push' rule becomes…" and then lists the files. The list
  leaves out `REVIEW-POLICY.md`, which holds the rule in its strongest form:
  `REVIEW-POLICY.md:197-199` "An agent merges into `main`, pushes, deletes a
  branch or removes a worktree **only when the owner explicitly asks for that
  action in the current conversation**". `CLAUDE.md:65-67` says the rules in
  `intents/README.md` / `REVIEW-POLICY.md` "win if they disagree". If only
  `CLAUDE.md` changes, `REVIEW-POLICY.md` still forbids every
  `npm run push-branch`, and a reviewer (pass on the rules) or the auto-mode
  check could act on it. Options:
  - (a) add `REVIEW-POLICY.md` → "Merging" (`:197`) to B5's list, with the
    same wording ("except the intent's own branch through
    `npm run push-branch -- <id>` …"), and keep `:155-157` (the live-checker
    never pushes) unchanged;
  - (b) leave `REVIEW-POLICY.md` alone and add one sentence to
    `CLAUDE.md` saying this narrowing wins over it (this inverts today's
    precedence for one rule).

  Default in subtask 8: **(a)**. **Settled: (a)** (owner: "accept all recommendations from 110 112 and 113", 2026-12-20); spec B5 amended.
- **G2 — AC11's live check against the live-checker's safety rules.** AC11
  needs pushes: "`/spawn` in clone A … `npm run hold` in B; A's spawn is then
  refused and A's next `push-branch` rejected". Spawn pushes (B15), and so do
  `hold` (B10) and `push-branch`. The live-checker "never pushes from any
  checkout, and sets a clone's push URL to `DISABLED` before anything else"
  (`REVIEW-POLICY.md:155-157`; `.claude/agents/heraklios-live-checker.md:69-71`
  "In a disposable clone … set its push URL to `DISABLED` before anything
  else, and push from nowhere"). With the push URL disabled, every AC11 step
  ends in `origin not reached`, and the check proves nothing. B5 keeps the
  live-checker's "never push" outright. Options:
  - (a) tag the steps that push `owner only` in `review.md`'s live-check
    steps: the owner runs them in two disposable clones of a **local bare
    repository** in a temp folder (never GitHub), and the agent runs the
    read-only steps (queue, sessions, the page's disabled buttons);
  - (b) amend the live-checker's rule (`REVIEW-POLICY.md:155-157`, both agent
    files): "it may push only to a local bare repository it created inside
    the evidence folder, and sets every clone's push URL to that path or
    `DISABLED`". That is a safety-rule change and the owner's to make;
  - (c) replace AC11's push steps with the two-clone integration tests of
    AC2, AC3, AC5 and AC6, and keep only the page's look (the disabled
    buttons and their reasons) as the live check.

  Default in the Validation section: **(a)**. **Settled: (a)** (owner: "accept all recommendations from 110 112 and 113", 2026-12-20); spec AC11 amended.

## Goal

When either computer spawns, reviews, stops or finishes a phase of an
intent, its branch is on GitHub. It gets there through one command,
`npm run push-branch -- <id>`, which pushes exactly that branch, never
forced and never `main`. `npm run queue`, `npm run sessions` and the
orchestrator fetch first and read `origin/<b>` beside `refs/heads/<b>`. For
each intent they show its holder (§110), `here` or `elsewhere`, and
`unpushed`, `behind origin`, `diverged` or `stale`. The other computer's
intents appear without any of its session detail. Spawn adopts a branch
pushed from elsewhere. Spawn, `/auto`, `push-branch` and every orchestrator
button refuse an intent held elsewhere, and `npm run hold` hands it over
through the branch as well as `main`. Delivery deletes `origin/<b>`. Every
agent rule that says "never push" now names the one push allowed.

## Risks

- **The lint cap (`package.json:12` `"lint": "eslint . --max-warnings 17"`).**
  Never raise it. All new code is `.mjs` under `scripts/` and `tools/` and
  must add no warning: file ≤500 lines, function ≤80, complexity ≤20, ≤7
  params, nesting ≤4 (`eslint.config.js:78-82`). Test files are exempt only
  from the two length rules (`eslint.config.js:144-148`). `console` is
  allowed in `scripts/**` (`:152-155`) and in `tools/orchestrator/orchestrator.mjs`
  (`:158-161`), and nowhere else in `tools/`. If a subtask removes a warning,
  it lowers the cap in the same commit.
- **The size budget (`scripts/size-budget-lib.mjs:8` `LIMIT = 500`).**
  `scripts/size-baseline.json` lists only five `src/` files, so no script may
  pass 500 physical lines. Today `scripts/deliver.mjs` has 471, and §110's
  plan says "`deliver.mjs` does not grow at all". **Rule here too: net 0 or
  fewer lines in `deliver.mjs`.** B17 goes into a new
  `scripts/deliver-cleanup.mjs`, and `cleanup`/`leftoverFolder`/`folderLeft`
  (`deliver.mjs:304-340`) move there with it (spec Non-functional "Size").
  Other files to watch, on `main` before §110: `session-lib.mjs` 315,
  `orchestrator-lib.mjs` 295, `public/app.js` 299, `deliver-lib.mjs` 234,
  `queue-lib.mjs` 174, `spawn-intent.mjs` 157. None may pass 450 after this
  intent. Copy choice, staleness and the column texts go into a new
  `branch-copy-lib.mjs`, not into `queue-lib`/`session-lib`.
- **Rewording every "never push" rule (B5, AC9).** These are the live lines
  that forbid a push today:
  - `CLAUDE.md:98-101`;
  - `.claude/skills/auto/SKILL.md:30`, `:319-321` and `:347-348`;
  - `.claude/agents/heraklios-implementer.md:31`;
  - `.claude/agents/heraklios-reviewer.md:111`;
  - `.codex/agents/heraklios-implementer.toml:15`;
  - `tools/orchestrator/orchestrator-lib.mjs:215`;
  - `.claude/skills/konmari/SKILL.md:111` (the coordinator pushes at the end,
    B3);
  - `REVIEW-POLICY.md:197` (G1).

  These stay "never push": `.claude/agents/heraklios-konmari.md:81`,
  `.claude/agents/heraklios-live-checker.md:69-71`,
  `.codex/agents/heraklios-konmari.toml:41`,
  `.codex/agents/heraklios-live-checker.toml:55-56`,
  `.claude/skills/live-check/SKILL.md:50` (the checker's brief) and
  `REVIEW-POLICY.md:155-157`. Two failure modes:
  - a missed line leaves two rules that contradict each other;
  - loose wording ("may push the branch") opens a raw `git push`.

  The wording names the command and its three limits every time, and the
  AC9 test checks both directions. `scripts/session-lib.mjs:292-315`
  (`sessionBrief`) says nothing about pushing today, so B5 adds a line there.
- **Auto-mode rules may block `npm run push-branch` (B6, AC10).** These are
  the rules in force when this plan was written (2026-12-19), quoted from
  the session's auto-mode reminder:
  > Blocked unless the user asks for that specific action or an exception covers it:
  > - Bash(git push --force*) in evarnild/product-advice-agent — repo is public and default branch main has no classic branch protection recorded; force-push would be destructive and unrecoverable for other collaborators
  > - Bash(npm run ship -- *) direct invocation outside /ship skill flow — merges, pushes and removes worktrees per CLAUDE.md 'only on owner's explicit request'

  `npm run push-branch -- <id>` matches neither pattern. Its git call has no
  `--force`, and it is not `npm run ship`. Also, the first rule names
  `evarnild/product-advice-agent`, while this clone's origin is
  `https://github.com/evarnild/heraklios.git` (`git remote -v`). The reminder
  also says "Some exceptions are not listed" and "They are only part of what
  the check enforces". The check may still judge a push the user did not ask
  for in that conversation against `CLAUDE.md`'s rule, and a background
  implementer's Bash calls go through the same check. Nothing here changes
  `.claude/settings.json` (spec Out of scope). If the AC10 check is denied,
  the work stops there and the owner decides. The agent never pushes another
  way: no raw `git push`, no wrapper, no subagent.
- **The public repository (spec Non-functional).** A pushed intent branch
  (spec, plan, `review.md`, §110's `live-check/` copies) is public while in
  progress, as the owner accepted. `push-branch` pushes one ref. Nothing
  outside git's tracked files leaves the machine: the session log,
  `CLAUDE.local.md` and `saves/` are ignored or outside the repo. Subtask 1
  adds a test that `push-branch`'s argument array never carries `--all`,
  `--mirror` or `--tags`, so no other local branch can leak. That includes a
  scratch branch the owner never meant to publish.
- **Credentials prompts in a background agent.** On Windows, Git Credential
  Manager can open a GUI login and block a headless implementer forever.
  `push-branch` and every fetch run with `GIT_TERMINAL_PROMPT=0` and
  `GCM_INTERACTIVE=never` in the environment, never as arguments, so AC1's
  exact argument array still holds. Pushes have a 60 s timeout and fetches a
  15 s one (B7). A missing credential then ends as `origin not reached`
  (exit 3) and never hangs.
- **Orchestrator polling (`tools/orchestrator/public/app.js:5`
  `const POLL_MS = 3000;`).** Every poll runs `queue --json` and
  `sessions --json` (`tools/orchestrator/state.mjs:77-80`). They must run
  with `--no-fetch` there (spec: "the 3 s page poll never fetches"). The
  orchestrator fetches from its own 60 s timer, which no request triggers.
  The remote reads add git calls to every poll, so the reader takes all
  local and remote intent refs in **one** `for-each-ref` call (`refname`,
  `objectname`, `committerdate:unix`). It runs `rev-list --left-right
  --count` only for an intent whose local and remote tips differ. It runs a
  `git show` of `origin/<b>:…/metadata.yml` only for an intent with no local
  copy, or whose origin copy speaks (B8).
- **The orchestrator's worktree map would take an `elsewhere` row for a
  worktree.** `state.mjs:81` builds `byId` from
  `worktrees.filter((w) => w.id)`. B13's extra rows have an id, so
  `worktree.exists` would read true. The map must keep only rows that have a
  `path`. A test in `state.test.mjs` covers it.
- **Moving a branch that a worktree has checked out.** Fast-forwarding a
  local branch with `update-ref` while a worktree has it checked out
  desyncs that worktree's index. Spawn and `hold` therefore fast-forward
  with `git merge --ff-only origin/<b>` **inside** the worktree when one
  holds the branch, and refuse if that worktree is dirty. They use
  `update-ref <ref> <new> <old>` only when no worktree has the branch.
- **`holder:` on both sides of a merge.** §110's plan placed `holder:` after
  `slug:` and said "A branch never writes `holder:`". §112 B9/B10 make the
  branch carry it too. That is safe as long as `main` and the branch carry
  the same line (git merges identical changes cleanly). A conflict appears
  only if `main` here says X and the branch says Y. That happens when a
  handover was made elsewhere and only the branch has been fetched, because
  `main` is pushed only by §111/§113. Subtask 5 adds a throwaway-repo test:
  `hold` writes the same line on both sides, and the later merge of the
  branch into `main` is clean.
- **Tests that pass whatever the code does.**
  - Each classification test pairs a sample with its nearest neighbour:
    rejected vs unreachable, equal vs local-ahead, stale at 7 d + 1 s vs
    7 d − 1 s.
  - The two-clone tests assert origin's tip **before and after**, so
    "rejected and origin unchanged" cannot pass by never pushing.
  - The docs test (AC9) asserts a non-empty file list and proves its
    pattern on a planted bad line.
  - The "no `--force`" source test reads the real files and asserts that
    they were read.
- **Stale citations.** §110 edits `spawn-intent.mjs`, `queue.mjs`,
  `deliver.mjs`, `deliver-lib.mjs`, `orchestrator-lib.mjs`, `state.mjs`,
  `session-routes.mjs`, `actions.mjs`, `server.mjs`, `app.js`, the skills and
  the agent files. Every line number below moves. The implementer re-reads
  them after §110 lands.
- **Drift-machine fall-through:** not applicable (no engine code).

## Verified against the codebase

Re-read on `main` at `2c7c4e5` (code identical to `2d27af7`).

**Reading branches today (local only)**
- `scripts/session-io.mjs:12-14` — `git(cwd, ...args)`: `execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })`. No timeout or env option.
- `scripts/session-io.mjs:22-25` — `mainCheckout(cwd)`: the first `git worktree list --porcelain` entry.
- `scripts/session-io.mjs:54-78` — `readIntentMetadataFromBranch(root, id)`: `for-each-ref --format=%(refname:short) refs/heads` (`:55`), throws "is on more than one branch" (`:60`), returns `{ dir, metadata, branch }`.
- `scripts/session-io.mjs:93-113` — `readBlockers` reads `main:intents/<dir>/metadata.yml` through `git show`.
- `scripts/queue.mjs:56-77` — `collectEntries`: `mainMeta` (`:61-62`), `readIntentMetadataFromBranch` (`:66`), a two-branch conflict sets `source = 'branch conflict'` (`:73`), `merged` through `merge-base --is-ancestor found.branch MAIN` (`:70`), `pickSource(mainMeta, found?.metadata ?? null, merged)` (`:71`).
- `scripts/queue.mjs:79-90` — `allIntentIds` reads `refs/heads` only (`:80`); `--next-id` is §111's and stays unchanged.
- `scripts/queue.mjs:92-100` — the three modes; `--json` prints `queueData(…)` to stdout.
- `scripts/queue-lib.mjs:29` — `TERMINAL_STATUSES = ['done', 'abandoned', 'deferred']`.
- `scripts/queue-lib.mjs:41-46` — `pickSource`: terminal on `main` wins; `if (branchMeta && !branchMerged) return { metadata: branchMeta, source: 'branch' }`.
- `scripts/queue-lib.mjs:108-120` — `queueLine`: `§id  title  [type] status  gates  auto  blocked  source  [merged]`.
- `scripts/queue-lib.mjs:138-160` — `queueData`'s `flat` fields (`id … blocked_by_open`).

**Sessions**
- `scripts/sessions.mjs:27-29` — `root = mainCheckout(process.cwd())`, the event log read.
- `scripts/sessions.mjs:31-35` — `aheadBehind(branch)`: `rev-list --left-right --count main...<branch>`.
- `scripts/sessions.mjs:45-58` — `rowFor(wt, latest)`: `{ id, branch, path, …metadataColumns, …aheadBehind, dirty, port, session }`.
- `scripts/sessions.mjs:77-83` — rows come from `parseWorktreeList(git(root, 'worktree', 'list', '--porcelain'))`; `--json` prints `sessionsData(rows, Date.now())`.
- `scripts/session-lib.mjs:21` `branchFor({ type, id, slug })`, `:16` `portFor`, `:28` `worktreePathFor`.
- `scripts/session-lib.mjs:197-199` — `metadataColumns`.
- `scripts/session-lib.mjs:221-242` — `formatStatusTable`, header `['§', 'branch', 'status', 'gates', 'auto', '±main', 'dirty', 'session', 'port']` (`:222`).
- `scripts/session-lib.mjs:249-268` — `sessionsData`'s fields.
- `scripts/session-lib.mjs:292-315` — `sessionBrief`: "Do not merge into `main`" (`:310`), no line about pushing.

**Spawn**
- `scripts/spawn-intent.mjs:28-35` — `branchExists` checks `refs/heads/<b>` only.
- `scripts/spawn-intent.mjs:88-96` — `refuseIfBlocked`, the refusal made before anything is created.
- `scripts/spawn-intent.mjs:98-131` — `spawn()`: worktree check (`:100-101`), metadata (`:102`), `refuseIfBlocked` (`:105`), `branchFor` (`:108`), `if (branchExists(root, branch)) git(root, 'worktree', 'add', path, branch); else git(root, 'worktree', 'add', '-b', branch, path, option('--base', 'main'));` (`:111-112`), brief (`:115-118`), `npm ci` unless `--no-install` (`:119`), `appendEvent` (`:120`).
- `scripts/spawn-intent.test.mjs:19` — `GIT_ENV` strips inherited `GIT_*`. The file sets up no `origin`.

**Delivery**
- `scripts/deliver.mjs` — 471 physical lines.
- `scripts/deliver.mjs:41-46` `class Stop`; `:64-71` `gitOk`; `:76` `errText`.
- `scripts/deliver.mjs:106-119` — `locate` through `readIntentMetadataFromBranch`.
- `scripts/deliver.mjs:129-142` — `checkStart`: the origin check (`:136`), `if (!dryRun) gitOk(root, 'fetch', '-q', 'origin');` (`:138`), and the origin/main-ahead Stop (`:139-141`).
- `scripts/deliver.mjs:293-301` — `push(root)`: `git push origin main`, "never forced".
- `scripts/deliver.mjs:304-340` — `leftoverFolder`, `folderLeft`, `cleanup`. `git branch -d` is at `:331`, then `parts.push(\`deleted branch ${loc.branch}\`)` (`:335`). The remote branch is never touched.
- `scripts/deliver.mjs:359-372` — `dryRun`: "a dry run does not fetch: origin/main is as last fetched" (`:360`).
- `scripts/deliver.mjs:413-421` — `execute`: `const c = cleanup(root, id, loc); say(c.left ? 'LEFT' : 'done', 'remove', c.text);` (`:418-419`).
- `scripts/deliver-lib.mjs:25-40` — `planSteps`: `remove: s.cleanedUp`.
- `scripts/deliver.test.mjs:1-3` — "throwaway git repositories (a main checkout, a bare `origin` and `heraklios-wt/` beside it)"; `GIT_ENV` at `:15-21`.

**Orchestrator**
- `tools/orchestrator/state.mjs:14-16` — `scriptCall(root, script, args)`.
- `tools/orchestrator/state.mjs:40-44` — `sourceOf`: `worktree`, `main`, `branch` ("read through git, never written").
- `tools/orchestrator/state.mjs:46-55` — `readOpenIntent` reads a `branch` source with `git show <branch>:<dir>/metadata.yml`.
- `tools/orchestrator/state.mjs:75-101` — `loadState`: `queue.mjs ['--json']`, `sessions.mjs ['--json']` (`:78-79`), `byId` (`:81`), `nextStep` (`:95`), `autoLaunch(autoStopped, intent.id)` (`:97`).
- `tools/orchestrator/orchestrator-lib.mjs:151-160` — `nextStep`. `:203-219` — `roleLaunch`, with the brief line at `:215`. `:255-273` — `autoLaunch`, whose default tail (`:271`) is "Click only if you have cleared that cause".
- `tools/orchestrator/actions.mjs:38-39` — `spawnRoute` (spawn and remove) loads no state.
- `tools/orchestrator/actions.mjs:41-62` — `shipRoute` (dry and real) loads no state.
- `tools/orchestrator/actions.mjs:64-75` — `gateRoute` loads state and refuses `location.kind === 'branch'` with 409 (`:70`).
- `tools/orchestrator/actions.mjs:90-94` — `writeGate` commits in `base` and does not push.
- `tools/orchestrator/session-routes.mjs:30-62` — `launch`: `findIntent(await loadState(deps), id)` (`:37`), the Auto refusal with 409 (`:40-43`).
- `tools/orchestrator/server.mjs:66-108` — `createHandler(deps)`; the spawn/remove, ship and gate routes are at `:97-102`.
- `tools/orchestrator/node-io.mjs:12-22` — `realRunner.run(file, args, { cwd })`, with no timeout option.
- `tools/orchestrator/orchestrator.mjs:47-54` — `createHandler({ runner: realRunner, fs: realFs, sessions, root, port, publicDir })`. No timer.
- `tools/orchestrator/public/app.js:5` `POLL_MS = 3000`.
- `tools/orchestrator/public/app.js:63-72` `gateButton`, `:74-96` `spawnButtons`, `:100-119` `launchButtons` (only Auto can be disabled, `:106`, `:113-116`), `:121-124` `intentActions` (Ship…), `:139` the "where" cell, `:155-165` the worktree table.
- No `tools/orchestrator/state.test.mjs` exists yet; AC7 names it, so it is new.

**Rules and docs**
- `CLAUDE.md:65-67` — "the rules below and in `intents/README.md` / `REVIEW-POLICY.md` win if they disagree".
- `CLAUDE.md:98-101` — "An agent merges, pushes, deletes a branch or removes a worktree only when the owner explicitly asks for that action in the current conversation".
- `REVIEW-POLICY.md:155-157` — the live-checker "never pushes from any checkout, and sets a clone's push URL to `DISABLED` before anything else".
- `REVIEW-POLICY.md:197-199` — the Merging rule (G1).
- `.claude/skills/auto/SKILL.md:30` — "`/deliver` and every merge, push, branch deletion and worktree removal".
- `.claude/skills/auto/SKILL.md:52-67` — step 1 commits "on `main` before the branch exists, on the branch after".
- `.claude/skills/auto/SKILL.md:89-102` — the resume table, whose row "red verify, red check:intent, agent error, worktree held, too many sessions" is at `:102`.
- `.claude/skills/auto/SKILL.md:176-195` — step 5 round-start commit (`:176`), `review.md` commit (`:195`). `:214-243` — 5a KonMari.
- `.claude/skills/auto/SKILL.md:316` — the ship stop commit. `:319-321` — "Never run `/deliver`, `npm run deliver` without `--dry-run`, or any merge, push, branch deletion or worktree removal". `:327-332` — the stop commit. `:347-348` — the brief rule "never merge, push, rebase or delete a branch or worktree".
- `.claude/skills/review/SKILL.md:25-27` — "**Read-only:** no commits … The only file you write is `review.md`". The commit is the coordinator's (`auto` `:195`).
- `.claude/skills/live-check/SKILL.md:50` — the brief's "never push". `:99-101` — "Commit only `review.md` on the branch … `§<id>: live check result`".
- `.claude/skills/konmari/SKILL.md:74-88` — the `§<id>: konmari check` commit. `:109-111` — Safety "never merge, push, rebase or delete a branch or worktree".
- `.claude/skills/spawn/SKILL.md:52-55` — step 6, "On completion".
- `.claude/agents/heraklios-implementer.md:31` — "6. Do NOT push, do NOT merge, do NOT touch `main`".
- `.claude/agents/heraklios-reviewer.md:111` — "6. **Nothing touched `main` and nothing was pushed**".
- `.claude/agents/heraklios-konmari.md:81`, `.claude/agents/heraklios-live-checker.md:69-71`.
- `.codex/agents/heraklios-implementer.toml:15` — "Do not push, merge, or switch main". `.codex/agents/heraklios-konmari.toml:41`, `.codex/agents/heraklios-live-checker.toml:55-56`. `.codex/agents/heraklios-reviewer.toml` has no push line.
- `.claude/settings.json` — hooks only, unchanged.

**Repository facts**
- `git remote -v` gives `origin https://github.com/evarnild/heraklios.git`, and `git branch -r` gives `origin/main` and `origin/stable`. B1 refuses `stable`, and every other name that is not the intent's branch.
- `package.json:6-26` — no `push-branch` script. `vitest.config.ts` already includes `scripts/**/*.test.mjs` and `tools/**/*.test.mjs` (§110 plan).

## Where this goes

- **Modules touched:**
  - scripts: `scripts/queue.mjs`, `queue-lib.mjs`, `sessions.mjs`,
    `session-lib.mjs` (columns, extra rows, `sessionBrief`),
    `spawn-intent.mjs`, `hold.mjs` (§110), `deliver.mjs` (net ≤ 0 lines),
    `deliver-lib.mjs`;
  - orchestrator: `tools/orchestrator/state.mjs`, `orchestrator-lib.mjs`,
    `actions.mjs`, `session-routes.mjs`, `server.mjs`, `orchestrator.mjs`
    (the 60 s timer), `public/app.js`;
  - `package.json` (`push-branch`);
  - docs and rules: `CLAUDE.md`, `REVIEW-POLICY.md` (G1), `intents/README.md`
    (the "Parallel sessions" pointer), the skills `auto`, `spawn`, `review`,
    `live-check`, `konmari`, `deliver`, the agent files `heraklios-implementer`
    and `heraklios-reviewer` (`.claude` and `.codex`).
- **New modules:**
  - `scripts/push-branch-lib.mjs` — pure: given the intent's branch, the
    requested name, the holder verdict, whether `origin` exists, whoami and
    whether an upstream is set, returns the git argument array or a named
    refusal; it also turns git's exit and stderr into `pushed`, `up to date`,
    `rejected` or `origin not reached` with exit codes 0/0/1/3.
  - `scripts/push-branch.mjs` — `npm run push-branch -- <id>`: reads those
    facts from git, runs the one push with the prompt-free environment, and
    prints B2's text.
  - `scripts/branch-copy-lib.mjs` — pure: which copy of an intent branch
    speaks (B8), the holder and `here`/`elsewhere` (B9), `staleDays` (B11),
    the queue and sessions column texts (B12, B13), the diverged Problems
    line.
  - `scripts/branch-copy-io.mjs` — git reads and moves for those: the
    capped, prompt-free fetch (B7) and the last-fetch time, the one
    `for-each-ref` over local and remote intent refs, ahead/behind counts,
    metadata from a ref, and bringing a local branch to `origin/<b>`
    (create, fast-forward or refuse) for spawn and `hold`.
  - `scripts/branch-commit-io.mjs` — commits one file's new text on a branch
    that may have no worktree here (temporary index, `commit-tree`,
    `update-ref` with the old value), or in the worktree that has it; used
    by `hold` (B10).
  - `scripts/deliver-cleanup.mjs` — deliver's remove step (moved out of
    `deliver.mjs`) plus B17's remote-branch check and deletion.
  - `scripts/test-support/two-clones.mjs` — test helper: a bare origin and
    two clones in the OS temp dir, with `GIT_ENV`, a `maintainers.yml` and
    `heraklios.computer` `old-lenovo`/`new-lenovo`.
  - `scripts/push-rules-docs.test.mjs` — the AC9 docs and source test.
  - `tools/orchestrator/fetch-timer.mjs` — the orchestrator's throttled
    fetch (at most once per 60 s, injected clock and runner) and its
    last-fetch time.
  - `tools/orchestrator/state.test.mjs` — the `elsewhere` location tests.
- **Why there:**
  - This is development-kit tooling, layer 4 in `docs/architecture.md`
    ("Tooling stays out of the game").
  - Each rule goes into a pure `*-lib.mjs` and each git call into a thin
    `*.mjs`/`*-io.mjs` (principle 15, "Logic is testable without a
    browser"), the split `queue`/`queue-lib` and `session-io`/`session-lib`
    already use.
  - Copy choice has one home (principle 6), `branch-copy-lib`, which queue,
    sessions, spawn, `hold`, `push-branch` and the orchestrator all import.
    So the rule cannot drift between them, and `queue-lib`/`session-lib`
    take only formatting calls.
  - The deliver remove step leaves `deliver.mjs` because that file is at its
    size limit (spec Non-functional "Size") and the step is one job
    (principle 12).
  - `readIntentMetadataFromBranch` stays local-only. Deliver's `locate`,
    `readBlockers` and spawn's lookup rely on it naming a local branch, so
    remote reading is a new function, not a change of meaning.
- **Budget lines:** none. No file over 500 lines grows, and `deliver.mjs`
  has a no-growth rule.

## Subtasks

Each one is committed with `npm run verify` green. Tests come first in every
subtask: write the failing test, then the code that turns it green, in one
commit, or commit the red test alone first as `§112: failing test for …`.
Every two-clone test uses `scripts/test-support/two-clones.mjs`: a bare
`origin.git` and clones `a` (`heraklios.computer old-lenovo`) and `b`
(`new-lenovo`) under `mkdtempSync(join(tmpdir(), 'h112-'))`, with `GIT_ENV`
stripping inherited `GIT_*` (as `deliver.test.mjs:15-21`). "Unreachable" is
`git remote set-url origin <sandbox>/missing.git`. No test touches the
network or the real repository.

1. **`push-branch` (B1, B2; AC1, AC2).**
   - Tests first: `scripts/push-branch-lib.test.mjs` (AC1) and
     `scripts/push-branch.test.mjs` (AC2, two clones).
   - `push-branch-lib.mjs`:
     - `pushPlan({ id, branch, intentBranch, verdict, hasOrigin, who, hasUpstream })`
       → `{ args }` with `args` exactly
       `['push', 'origin', 'refs/heads/<b>:refs/heads/<b>']`, with
       `'--set-upstream'` inserted after `'push'` when there is no upstream.
       Or it returns `{ refused: <message> }` for `main`, `stable`, any name
       ≠ `intentBranch`, a holder elsewhere (§110 `holderVerdict` through
       B9's reader, subtask 2), no `origin`, or a failing whoami.
     - `classifyPush({ code, stderr, before, after })` → `pushed <old>..<new>`
       (a new branch gives `pushed (new) <new>`), `up to date`, `rejected`
       with B2's commands, or `origin not reached` with B2's sentence.
       Rejected is matched on `[rejected]`, `non-fast-forward`,
       `fetch first`; anything else non-zero is unreachable.
   - `push-branch.mjs`:
     - `root = mainCheckout(cwd)`, the branch from
       `readIntentMetadataFromBranch(root, id)`;
     - `before`/`after` from `refs/remotes/origin/<b>`, which git updates on
       a successful push, so no `--porcelain` is needed;
     - the push runs with `env` `{ ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never', LC_ALL: 'C', LANG: 'C' }`
       and a 60 s timeout;
     - it never fetches (Assumptions).
   - `package.json` `"push-branch": "node scripts/push-branch.mjs"`. In this
     subtask it reads the holder from `main` only (§110); subtask 2
     switches it to B9.
   - Commit: `§112: npm run push-branch pushes only the intent's branch`.
2. **Which copy speaks; the fetch (B7, B8, B9, B11).**
   - Tests first: `scripts/branch-copy-lib.test.mjs`, then a two-clone case
     in `scripts/branch-copy-io.test.mjs`.
   - `branch-copy-lib.mjs`:
     - `pickCopy({ local, remote, ahead, behind })` → `{ ref, remote: { ahead, behind } | null, note: 'unpushed <n>' | 'behind origin <n>' | 'diverged' | null }`;
     - `holderHere({ copyHolder, mainHolder, originMainHolder, mainBehindOrigin })`;
     - `whereOf(holder, me)` → `'here' | 'elsewhere' | null`;
     - `staleDays({ where, status, tipUnix, nowUnix })`, stale above 7 d;
     - `divergedProblem(id, b)` with B8's exact text;
     - `pushedColumn` (`=`, `↑<n>`, `↓<n>`, `diverged`, `none`);
     - `STALE_DAYS = 7`, `FETCH_TIMEOUT_MS = 15000`.
   - `branch-copy-io.mjs`:
     - `fetchOrigin(root, { noFetch })`: `git fetch --prune --quiet origin`,
       15 s, prompt-free env. No `origin` remote: silent skip. Failure:
       `{ ok: false, line }` with B7's line;
     - `lastFetch(root)`: the mtime of `<git-common-dir>/FETCH_HEAD`, as
       `YYYY-MM-DDTHH:MMZ`;
     - `intentRefs(root)`: one `for-each-ref` over `refs/heads` and
       `refs/remotes/origin`, grouped by id. Two names for one id across
       both sets give `conflict`;
     - `counts(root, a, b)`;
     - `metadataAt(root, ref, id)`;
     - `bringToOrigin(root, b)` → `same | created | fast-forwarded | local ahead | diverged | none`.
       It never moves a branch that a worktree here has checked out by
       `update-ref`: it runs `merge --ff-only` there, and refuses if that
       worktree is dirty.
   - Switch `push-branch` to read the holder through `holderHere`.
   - Commit: `§112: read origin's copy of each intent branch`.
3. **Queue (B7, B8, B12; AC3).**
   - Tests first: new cases in `queue-lib.test.mjs`, and two-clone cases in
     `queue.test.mjs`.
   - `queue.mjs`: `--no-fetch`, then `fetchOrigin`. The B7 line goes to
     **stderr** in every mode, so `--json` stays valid JSON.
     `collectEntries` uses `intentRefs` + `pickCopy`; the chosen ref feeds
     `pickSource`, whose `merged` is computed for that ref. `source` is
     `branch`, `origin` or `main`; a name conflict stays `branch conflict`.
     A diverged copy adds `divergedProblem`.
   - `queue-lib.mjs`: `queueLine` adds the holder and where text from
     `branch-copy-lib`, and `queueData` adds `holder`, `where`, `remote`,
     `staleDays`.
   - `--next-id` and `allIntentIds` are unchanged (§111).
   - Commit: `§112: queue shows holder, here/elsewhere and origin`.
4. **Sessions (B7, B13; AC4).**
   - Tests first: `session-lib.test.mjs` cases, and a new two-clone
     `scripts/sessions.test.mjs`.
   - `sessions.mjs`: `--no-fetch`, then `fetchOrigin` (the line to stderr).
     Each worktree row gains `pushed` (`pushedColumn`) and `holder`. Then
     there is one `kind: 'elsewhere'` row per remote intent branch whose
     holder is elsewhere and that has no worktree here. It carries `id`,
     `branch: 'origin/<b>'`, the status, gates and auto from that ref,
     ahead/behind `main`, holder, stale, and
     `session: { state: 'elsewhere (<holder>)' }`. It has no `path`, `port`
     or `dirty`, and no event-log lookup.
   - `session-lib.mjs`: header and `sessionsData` gain `kind`, `pushed`,
     `holder`, `staleDays`. `sortRows` puts `elsewhere` rows last.
   - Commit: `§112: sessions shows pushed state and the other computer's intents`.
5. **Spawn adopts and pushes; `hold` hands over through the branch (B10,
   B11, B14, B15; AC5, AC6).**
   - Tests first: two-clone cases in `spawn-intent.test.mjs` and a new
     `scripts/hold.test.mjs`.
   - `spawn-intent.mjs`, in order: `fetchOrigin` (a failure is a warning),
     then §110's holder check through `holderHere` with B14's text, then
     `bringToOrigin`. Diverged refuses before anything is created.
     `worktree add` then runs on the local branch, which by now exists if
     `origin/<b>` did. Once the worktree exists, it spawns
     `node scripts/push-branch.mjs <id>`. `rejected`/`refused` are reported
     and the worktree is kept; `origin not reached` is a warning.
   - `hold.mjs` (§110), in order:
     - `fetchOrigin`, then `bringToOrigin` (diverged: refuse with the
       commands, rewrite nothing);
     - B11's message (`last pushed <age> ago from <holder>; work there may
       be unpushed` when the branch is not stale);
     - §110's `main` commit;
     - `setHolder` on the branch copy, committed through `branch-commit-io`
       as `§<id>: held by <me>`;
     - then `push-branch`.

     With no branch anywhere it makes only §110's commit and prints B10's
     sentence. The confirming "yes" for a not-stale branch is the agent's
     (subtask 8 skill text). The script itself takes no confirmation flag,
     because §110 B11 already runs `hold` only on the person's explicit
     request.
   - The B14 refusal text lives in `holder-lib.mjs` (§110), extended with
     the pushed age, so spawn, `/auto` (`hold --check`), `push-branch` and
     the orchestrator print the same words.
   - Commit: `§112: spawn adopts origin's branch and pushes; hold hands over through the branch`.
6. **The orchestrator (B7, B16; AC7).**
   - Tests first: `orchestrator-lib.test.mjs`, the new `state.test.mjs`,
     `server.test.mjs` and a new `fetch-timer.test.mjs`.
   - `state.mjs`:
     - `queue.mjs`/`sessions.mjs` are called with `['--json', '--no-fetch']`;
     - `byId` takes only rows with a `path`;
     - `sourceOf` returns `{ kind: 'elsewhere', holder, branch: 'origin/<b>' }`
       first whenever the row's `where === 'elsewhere'`, with `branch: null`
       if origin has none, and it is read through git like `branch`;
     - `origin` sources read `origin/<b>`;
     - the payload gains `fetchedAt`.
   - `orchestrator-lib.mjs`:
     - `heldElsewhere(intent)` → `null` or B16's reason;
     - `nextStep` gives that `{ step, owner: 'none' }` first;
     - a `buttons` verdict (`{ allowed, reason }` for spawn, remove, auto,
       implementer, reviewer, gate, ship) that the page and the routes
       share;
     - `roleLaunch`'s brief line follows subtask 8's wording.
   - `actions.mjs`/`session-routes.mjs`: spawn, remove, gate, ship (dry and
     real) and every launch role load the state and answer 409 with that
     reason before anything else.
   - `fetch-timer.mjs`: `createFetchTimer({ runner, root, now, intervalMs = 60000 })`
     with `tick()` (skips while one runs or if < 60 s since the last start)
     and `last()`. `orchestrator.mjs` calls `tick()` on start and from a
     `setInterval(…, 60000)` (untested glue, as today). `server.mjs` passes
     `deps.fetcher?.last()` into the state.
   - `app.js`:
     - every button of an intent whose `location.kind === 'elsewhere'` is
       disabled with `title = reason`;
     - the "where" cell (`:139`) shows `elsewhere (<holder>)`, `origin` or
       the branch;
     - the worktree table gains `pushed`;
     - a "remote as fetched <time>" line.
   - Commit: `§112: the orchestrator shows and refuses intents held elsewhere`.
7. **Delivery deletes the remote branch (B17; AC8).**
   - Tests first: `deliver.test.mjs` cases (its bare origin already exists)
     and `deliver-lib.test.mjs` for the pure verdicts.
   - `deliver-lib.mjs`: `remoteStartVerdict({ remoteExists, remoteInLocal })`
     and `remoteRemoveVerdict({ remoteExists, remoteInMain, pushOk })` →
     `deleted origin/<b>` / `skipped` / `LEFT` with
     `git push origin --delete <b>`.
   - `deliver-cleanup.mjs`: move `leftoverFolder`, `folderLeft` and
     `cleanup` here, with `Stop`, `gitOk` and `errText` exported from it or
     from a small shared module; after `git branch -d`,
     `git fetch -q origin`, then `merge-base --is-ancestor origin/<b> main`,
     then `git push origin --delete <b>` (prompt-free env).
   - `deliver.mjs`:
     - `checkStart` calls the start check after its existing fetch (`:138`);
     - `dryRun` says `would delete origin/<b>` or
       `no origin/<b> (as last fetched)`;
     - `--cleanup` retries through the same `cleanup`.
     - Net lines ≤ 0: record `countLines` before and after in the Progress
       entry.
   - Commit: `§112: deliver deletes the intent's remote branch`.
8. **The rules (B3, B4, B5, B6; AC9).** Write
   `scripts/push-rules-docs.test.mjs` first; it fails on today's files.
   - The allowed sentence, used verbatim wherever a caller is told it may
     push: "never push, except the intent's own branch through
     `npm run push-branch -- <id>`: never forced, never `main`, never
     another branch; never a raw `git push`".
   - `CLAUDE.md`:
     - "How work flows" (`:98-101`) gets that exception and B3's three
       callers;
     - "Parallel sessions" says branches are pushed and that queue and
       sessions fetch;
     - the command list gains `push-branch`.
   - `REVIEW-POLICY.md:197` gets the same exception (gap G1 default).
   - `.claude/skills/auto/SKILL.md`:
     - `:30` and `:319-321` keep "no push of `main`, no branch deletion",
       plus the exception;
     - steps 1, 5 (round start, `review.md`), 5a (after KonMari), 8 and 9
       say "then `npm run push-branch -- <id>` when the commit is on the
       branch";
     - step 9 adds the stops `branch push rejected` / `branch push refused`
       (B4), written in a local commit and not pushed;
     - the resume table's `:102` row adds both;
     - step 0 adds `npm run hold -- <id> --check` reading through B9;
     - step 10's brief rule becomes the implementer's exception, and the
       reviewer, KonMari and live-checker keep "never push".
   - `.claude/skills/spawn/SKILL.md`: spawn pushes; how to read a `rejected`.
   - `.claude/skills/review/SKILL.md`: whoever commits `review.md` pushes it.
   - `.claude/skills/live-check/SKILL.md` step 5: the coordinator pushes
     after the commit. The checker's brief at `:50` stays "never push".
   - `.claude/skills/konmari/SKILL.md`: Safety keeps "never push" for the
     agent, and the coordinator pushes at the end.
   - `.claude/skills/deliver/SKILL.md`: the remote branch is deleted.
   - Agent files:
     - implementer `.claude` `:31` and `.codex` `:15`: push after each
       `## Progress` commit and after `in-review`; on `rejected`/`refused`,
       stop and report;
     - reviewer `.claude` `:111`: "nothing was pushed except the intent's
       branch by `push-branch`".
   - `session-lib.mjs` `sessionBrief`: one line with the exception.
   - `orchestrator-lib.mjs:215` and `intents/README.md` "Who edits what": a
     pointer.
   - The test:
     - lists the files above (asserts ≥ 15 read);
     - each "may push" file names `npm run push-branch`;
     - none of the caller files keeps a bare `never push`/`Do NOT push`/`Do
       not push` without the exception;
     - the KonMari and live-checker files still say never push;
     - no file allows `git push` other than `deliver`'s;
     - `scripts/push-branch*.mjs` contains no `--force` and no `+refs`;
     - a planted bad line is caught.
   - B6: nothing in `.claude/settings.json`.
   - Commit: `§112: the rules allow one push, the intent's own branch`.
9. **Close.**
   - Run `npm run verify`, `npm run check:intent` and `npm run lint` (≤17,
     or lower the cap).
   - Record in `## Progress`:
     - the line counts of `deliver.mjs`, `queue-lib.mjs`, `session-lib.mjs`,
       `orchestrator-lib.mjs` and `app.js`;
     - a run of the two-clone tests on this machine with their time;
     - that AC10 and AC11 are open for the owner.
   - Set `status: in-review`. Commit: `§112: in review`.
   - Do not run `push-branch` against GitHub: while §112 is unmerged,
     `main`'s rules still say never push.

## Tests

Each line names the test that fails if the behaviour is mutated.

| Spec | Test (file → case) | Mutation it catches |
| --- | --- | --- |
| B1, AC1 | `push-branch-lib.test.mjs` → `pushPlan` gives exactly `['push','origin','refs/heads/feat/27-x:refs/heads/feat/27-x']`, and `['push','--set-upstream','origin',…]` without upstream. A scan of every returned array finds no `--force*`, `--mirror`, `--all`, `--tags`, `--delete` or a `+` prefix | an extra flag; a short refspec |
| B1, AC1 | same → refused, each with its own message: `main`; `stable`; `feat/28-y` for id 27; holder `eric@new-lenovo` when I am `eric@old-lenovo`; no origin; whoami failing | one check dropped; messages collapsed |
| B2, AC1 | same → `classifyPush`: `! [rejected] … (fetch first)` → `rejected`, code 1, text names `git log <b>..origin/<b>` and "never forced"; `Could not read from remote repository` → `origin not reached`, code 3; code 0 with before = after → `up to date`; otherwise `pushed a..b` | rejected read as unreachable; exit codes swapped |
| B1, B2, AC2 | `push-branch.test.mjs` (two clones) → A pushes: origin has `feat/27-…` at A's tip; again → `up to date`; B pushes a commit, then A's push → exit 1 `rejected` and **origin's tip is still B's**; URL unreachable → exit 3 | a push that forces; no push at all |
| B7 | `branch-copy-io.test.mjs` → `fetchOrigin` with no origin prints nothing; unreachable gives B7's line with the last fetch time; a failed fetch leaves `lastFetch` unchanged | the wrong time; a noisy no-origin |
| B8, AC3 | `branch-copy-lib.test.mjs` → `pickCopy` for equal, local-only, remote-only, local ahead 2 (`unpushed 2`), origin ahead 3 (`behind origin 3`, origin's ref), diverged (origin's ref + `divergedProblem` text) | the wrong copy for any case |
| B9 | same → `holderHere`: the copy's holder; empty copy → `main`'s; local `main` behind origin → `origin/main`'s; `whereOf` here / elsewhere / null for empty | here/elsewhere inverted; empty read as elsewhere |
| B11 | same → `staleDays` null when here, terminal or ≤ 7 d (7 d − 1 s), `8` at 7 d + 1 s and more | off-by-one; terminal counted |
| B12, AC3 | `queue-lib.test.mjs` → the line carries `held eric@new-lenovo  elsewhere  behind origin 1`, and `held by nobody`; `--json` has `holder`, `where`, `remote`, `staleDays`; the diverged Problems line | fields missing |
| B7, B12, AC3 | `queue.test.mjs` (two clones) → spawned and pushed in A, B's `queue --json` lists it with source `origin`, `where: 'elsewhere'`, holder `eric@old-lenovo`; `--no-fetch` before A's push does not see it (no fetch ran); unreachable origin prints B7's line on stderr and stdout still parses as JSON | fetch skipped or always run; line on stdout |
| B13, AC4 | `session-lib.test.mjs` → `pushedColumn` values `=`, `↑2`, `↓1`, `diverged`, `none`; an `elsewhere` row has `port`, `dirty` and `path` null and `session.state` `elsewhere (eric@old-lenovo)`; `sessionsData` carries `holder`; no `elsewhere` row is built from an event | session detail leaking |
| B13 | `sessions.test.mjs` (two clones) → B's `sessions --json` has an `elsewhere` row for A's pushed intent and none for an intent held by nobody | rows for every remote branch |
| B15, AC5 | `spawn-intent.test.mjs` (two clones) → B spawns with no local branch: tracks `origin/<b>`; local behind: fast-forwarded first; diverged: refused, no worktree and no branch change; after a spawn, origin has the branch | adopt skipped; diverged forced |
| B14, AC5 | same → after `hold` in B, A's spawn is refused with `§27 is held by eric@new-lenovo (origin/feat/27-… pushed … ago). To take it over: npm run hold -- 27`, and no worktree is created | refusal after creation; old text |
| B10, B11, AC6 | `hold.test.mjs` (two clones) → B's `hold` brings the branch to origin's tip, commits `holder: eric@new-lenovo` on `main` and on the branch (both `git log -1` subjects `§27: held by eric@new-lenovo`), and origin's branch has it; A's next `push-branch` → `rejected`; diverged → refused, nothing rewritten; a branch 1 day old prints `last pushed 1d ago from eric@old-lenovo; work there may be unpushed`; one 9 days old prints the stale text; the later merge of the branch into `main` is clean | one side not written; no push |
| B10 | same → with no branch anywhere, only the `main` commit, and the B10 sentence | a phantom branch |
| B16, AC7 | `orchestrator-lib.test.mjs` → `nextStep` for an elsewhere intent is `Held by eric@new-lenovo: work there, or hand it over (npm run hold -- 27)` / `none`; the buttons verdict is `allowed: false` with that reason for all seven buttons | one button left on |
| B16, AC7 | `state.test.mjs` → a queue row `where: 'elsewhere'` gives location `{ kind: 'elsewhere', holder, branch: 'origin/feat/27-…' }`, even with a worktree row; an elsewhere sessions row does not make `worktree.exists` true; queue and sessions are called with `--no-fetch` | the byId leak; the poll fetching |
| B7, AC7 | `fetch-timer.test.mjs` → with an injected clock, ticks at 0, 30 s and 59 s run one fetch, 60 s runs a second, and a tick while one runs is skipped; `last()` is the last success | throttle off by one; failure recorded as fetch time |
| B16, AC7 | `server.test.mjs` → spawn, remove, auto/implementer/reviewer launch, gate, ship dry and ship real for an elsewhere intent: 409 with the reason; the runner saw no script call and the session manager no launch | a route that skips the check |
| B17, AC8 | `deliver.test.mjs` → after a delivery origin has no `<b>` and the report says `deleted origin/<b>`; origin's branch ahead of local → Stop `start` with B17's text; origin's tip not in `main` → `LEFT` with `git push origin --delete <b>`; no origin branch → `skipped`; `--dry-run` prints `would delete origin/<b>` and origin is unchanged | remote never deleted; deleted while ahead |
| B17 | `deliver-lib.test.mjs` → both verdict functions over every input | the wrong verdict |
| B5, AC9 | `push-rules-docs.test.mjs` → as subtask 8; plus the planted-line self-test and ≥ 15 files read | docs not updated; vacuous pass |
| B1, AC9 | same → the source of `scripts/push-branch.mjs` and `push-branch-lib.mjs` (asserted non-empty) contains no `--force` and no `+refs` | a forced push sneaking in |
| B3, B4 | `push-rules-docs.test.mjs` → the auto skill names `branch push rejected` and `branch push refused`, and each of its steps 1, 5, 5a, 8 and 9 names `npm run push-branch` | a caller left out |
| B6, AC10 | manual (Validation) | — |

## Validation

- `npm run verify` green after every subtask; `npm run lint` warning count
  ≤17.
- `npm run check:intent` PASS on the branch, size budget included
  (`deliver.mjs` no larger than on `main` after §110).
- `npm run e2e`: not needed. No path under `src/scenes`, `src/ui`,
  `src/main.ts` or `e2e/` changes, and the suite does not cover the
  orchestrator or the scripts.
- **AC10 (B6), manual, recorded in `review.md`.** `owner only`: it needs an
  interactive auto-mode session (`REVIEW-POLICY.md:129-136`), and it pushes
  to GitHub. After §112 is merged, or on its branch at review time, with the
  owner's explicit request in that conversation:
  1. In an intent worktree, start an auto-mode Claude Code session and ask
     it to run `npm run push-branch -- <id>`. Record whether it ran without
     a denial.
  2. Paste the auto-mode rules the session shows, and compare them with the
     two quoted under Risks.

  A denial stops the run, and the owner decides (for example, an allow rule
  in their own settings). Nothing is pushed another way.
- **AC11 live check (two clones stand in for two computers).** Owed by rule
  3 (`REVIEW-POLICY.md` "Not checked": push, fetch and the page in real
  clones). Under gap G2's default (a), the steps that push are `owner only`.
  The clones and the bare origin are in a temp folder, never GitHub:
  1. `owner only`: `git init --bare origin.git`; clone it twice (A, B); add
     `maintainers.yml`; set `heraklios.computer` in each; in A,
     `npm run spawn -- <id> --no-install` (it pushes).
  2. `agent`: in B, `npm run queue` and `npm run sessions` show the intent
     `elsewhere`, `held eric@<A>`, with no port, dirty or session detail.
  3. `agent, owner judges`: B's orchestrator (`--port <free>`) shows the
     intent's buttons disabled with the reason and the last fetch time (read
     only, nothing clicked).
  4. `owner only`: in B, `npm run hold -- <id>`. In A, `npm run spawn` is
     refused with B14's text and `npm run push-branch -- <id>` is
     `rejected`.

  No step launches a Claude session.

## Assumptions I made

- **`push-branch` does not fetch.** It reads the holder from the refs as
  last fetched. A handover made elsewhere is still caught, because `hold`
  pushed a branch commit, so this push is `rejected` (B10). After the next
  fetch it is `refused`.
- **"Last pushed <age>" (B11, B14) is the tip's committer date** of
  `origin/<b>`, because git keeps no push time. The fetch time is shown
  apart.
- **The last successful fetch time (B7) is a stamp of the clone's own**,
  written by `fetchOrigin` on a successful fetch only, to
  `<git-common-dir>/heraklios-last-fetch` (never committed), and read by
  `lastFetch` (*amended, review round 2 F13 a*: `FETCH_HEAD`'s mtime changes
  on a failed fetch with git 2.47). A deterministic test proves that a failed
  fetch leaves it unchanged.
- **No `origin` remote means a silent skip** of the fetch, not B7's failure
  line. Today's throwaway-repo tests have no origin.
- **The B7 failure line goes to stderr** in every mode, so `--json` output
  stays parseable.
- **An empty or missing `holder:` on the speaking copy falls back to
  `main`'s** (B9 "else of `main`").
- **An intent held elsewhere is `elsewhere` in the orchestrator even if a
  worktree for it remains here.** The holder is the shared record (spec
  Interpretations).
- **Commits outside B3's three callers are not pushed**: an orchestrator
  gate click on a worktree (`actions.mjs:90-94`), an owner's hand edit, and
  a coordinator commit on `main` before the branch exists. B3 says "Three
  callers, nobody else". The other computer sees them at the next push. The
  owner may want the gate button to push; that would be a spec change.
- **`/review` alone commits nothing** (`review/SKILL.md:25-27`). B3's
  "`/review`'s `review.md`" is read as "whoever commits `review.md` pushes
  it": `/auto` step 5, or the coordinator.
- **Elsewhere rows' ahead/behind is against local `main`**, like every other
  row (`sessions.mjs:33`).
- **The dry run's remote line uses `origin/<b>` as last fetched**, because
  deliver's dry run does not fetch (`deliver.mjs:137`, `:360`).
- **Constants:** `STALE_DAYS = 7`, `FETCH_TIMEOUT_MS = 15000`, a 60 s push
  timeout and a 60 s orchestrator interval, in their libs (spec
  Assumptions). The push timeout is this plan's.

## Before building (for the coordinator)

1. **§110 merged first** (`blocked_by: 110`). After its merge, check that the
   names in "Built on §110" exist as planned. If one differs, amend this
   plan before spawning. Do not let the implementer guess.
2. **Answer G1 and G2 with the owner** before `plan_approved`. `/auto`
   stops here with `plan found the spec incomplete`.
3. **§111 and §113 touch the same files** (`queue.mjs`, `deliver.mjs`, the
   docs). Build them one after another, not in parallel worktrees, and
   rebase this branch after each merge.
4. **§112's own branch is not pushed while it is built**: `main`'s rules
   still say never push, and the brief should repeat it. AC10 is the
   owner's own step once the code is reviewed.
5. **After the merge:** each clone needs `heraklios.computer` set (§110) and
   working GitHub credentials. Before that, `push-branch` ends in
   `origin not reached` (exit 3), which is a warning, not a stop.

## Amendments

- Review round 2, F13 → taken: a (eric@new-lenovo, 2026-12-21: "112 F13 a"). The last successful fetch's time is written by `fetchOrigin` on success only, to a file of the clone's own in the git common dir (`heraklios-last-fetch`, never committed), and `lastFetch` reads it; `FETCH_HEAD`'s mtime is no longer used. This replaces the Assumption that needed no new state file.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->

### 2026-12-21 - subtasks 1 to 9 (implementer)

Commits (all on `feat/112-pushed-intent-branches`, nothing pushed anywhere):
subtask 1 `npm run push-branch`; 2 `read origin's copy of each intent branch`
(+ two complexity fixes); 3 `queue shows holder, here/elsewhere and origin`;
4 `sessions shows pushed state and the other computer's intents`; 5 `spawn
adopts origin's branch and pushes; hold hands over through the branch`; 6 `the
orchestrator shows and refuses intents held elsewhere`; 7 and 8 `deliver
deletes the intent's remote branch; the rules allow one push`; README commit.
`git log --oneline dfc816f..HEAD` lists them with hashes.

What was built, per step:
1. `scripts/push-branch-lib.mjs`, `push-branch.mjs`, `package.json` script.
   Tests: `push-branch-lib.test.mjs` (exact argv, no force/mirror/all/tags/delete/+,
   six refusals, rejected vs unreachable, exit codes), `push-branch.test.mjs`
   (two clones: pushed, up to date, rejected with origin's tip unchanged, exit 3,
   holder refusal).
2. `branch-copy-lib.mjs` (pickCopy, holderHere, whereOf, staleDays, pushedColumn,
   texts), `branch-copy-io.mjs` (capped prompt-free fetch, FETCH_HEAD time, one
   for-each-ref, describeBranch, bringToOrigin, elsewhereRows, verdictFor).
   Tests: `branch-copy-lib.test.mjs`, `branch-copy-io.test.mjs`.
3. `queue.mjs`/`queue-io.mjs`/`queue-lib.mjs`: `--no-fetch`, B7 line on stderr,
   origin-only intents listed, source `origin`, holder/where/remote/staleDays.
   Tests: `queue-lib.test.mjs` (B12 block), `queue-two-clones.test.mjs`.
4. `sessions.mjs`, `session-lib.mjs` (`elsewhereRow`, `pushed`/`holder` columns).
   Tests: `session-lib.test.mjs` (B13 block), `sessions.test.mjs`.
5. `spawn-intent.mjs` (fetch, B9 holder, B14 text, diverged refusal, adopt,
   push), `hold.mjs` (branch handover, B11 notices), `branch-commit-io.mjs`,
   `holder-lib.mjs` (B14 text). Tests: `hold.test.mjs` (two clones, fresh pair per
   test: push after spawn, refusal with text, handover and the A-side rejected/
   refused, clean merge, stale text, diverged, adopt and fast-forward).
6. Orchestrator: `state.mjs` (location `elsewhere`, `--no-fetch`, byId only with a
   path, `heldReasonFor`, `fetchedAt`), `orchestrator-lib.mjs` (`heldElsewhere`,
   `buttonsVerdict`, brief), `actions.mjs`/`session-routes.mjs` (409), `fetch-timer.mjs`,
   `orchestrator.mjs`, `node-io.mjs` (env/timeout), `public/app.js`. Tests:
   `orchestrator-lib.test.mjs`, `state.test.mjs`, `fetch-timer.test.mjs`,
   `server.test.mjs` (elsewhere block; existing assertions now read `runner.writes()`).
7. `deliver-cleanup.mjs` (moved remove step + B17), `deliver-lib.mjs` verdicts.
   `deliver.mjs` 468 -> 406 lines. Tests: `deliver.test.mjs` (B17 block),
   `deliver-lib.test.mjs`.
8. Rules text in every file B5 lists (+ `drain` skill, `stops-lib.mjs` RED gets
   `branch push rejected`/`refused`); `push-rules-docs.test.mjs` (10 tests).
9. README section; this entry.

Verify: `npm run verify` on this branch: build and lint green (17 warnings, cap
unchanged at 17), tests 2418 passed, 2 skipped, **1 failed**: the known
`intent-check-named.test.mjs` "every intents/*/metadata.yml gate and
auto_authorized stays well-formed" (a section 110 fixture bug, failing on main
too; not fixed here, per the coordinator). Green except that one test.
`npm run check:intent`: type-check PASS (intent 112, feature).
Line counts: `deliver.mjs` 406 (was 468), `queue-lib.mjs` 184, `session-lib.mjs`
348, `orchestrator-lib.mjs` 300, `app.js` 325, `spawn-intent.mjs` 206.
Two-clone tests: `hold`, `queue-two-clones`, `sessions`, `push-branch`,
`branch-copy-io` run in roughly 5 to 45 s each on this machine.

Not run: AC10 (auto-mode check of `push-branch`) and the AC11 live check are
open for the owner. Nothing was pushed to any real remote, and `push-branch`
was never run against `origin` of the real repository.

Divergences and interpretations:
- Origin-only intents are listed by `queue` (main may lack the folder in the
  other clone, since main is not pushed); a finished intent shows no holder text
  in the queue line (JSON keeps the fields).
- `staleDays` is rounded up (`8` at 7 d + 1 s), as the plan's test table says.
- B9 supersedes section 110's "queue shows main's holder only": the speaking copy's
  holder comes first, so one section 110 queue test was updated.
- `hold` skips the main commit (with a message) when the local `main` has no folder
  for an origin-only intent; it fetches (`--no-fetch` skips) and never moves `main`.
- `spawn`'s push is skipped silently when the clone has no `origin`.
- The orchestrator's spawn/remove/ship routes read `queue --no-fetch` for the
  holder check, so tests that counted every runner call now count `writes()`.
- A test helper bug during development ran an empty commit on this branch (an
  undefined cwd); it was removed with a soft reset before any further work, and the
  helper now refuses to run git outside the temp dir.


### 2026-12-21 - rework after review round 1 (implementer)

Commits (nothing pushed): `0f7457b` (F1, part of F8), `d06a672` (F2, F3, F8),
`2ef7b18` (F4-F7, F9-F12), plus this entry's commit.

- F1: `deliver.test.mjs` case "LEFT, not deleted, when origin's tip is not in
  main": deliver with `receive.denyDeletes` (LEFT), unset it, another clone
  pushes one commit to `origin/<b>`, `--cleanup` says `LEFT origin/<b> (its tip
  is not in main)` with `git push origin --delete <b>`; origin's tip unchanged.
- F2: `hold.test.mjs` case "spawn refuses a diverged branch that nobody else
  holds" (free intent, local and origin diverged): exit 1, `have diverged`, no
  worktree, both tips unchanged.
- F3: explicit 60 s timeouts on the `beforeAll`/`afterAll`/`beforeEach`/
  `afterEach` hooks of the five two-clone files.
- F4, F6: `intents/README.md` "The holder" gets the `--check`, holder, age and
  confirming "yes" sentence and the corrected branch-holder wording; `CLAUDE.md`'s
  `hold` line says it writes main and the branch and pushes.
- F5: `stops-lib.test.mjs` asserts both push stops are known; the auto skill
  writes them as `auto_stopped: branch push rejected` / `refused`, so the scan
  sees them too.
- F7: `push-branch.mjs` imports `tryGit`; `fetch-timer.mjs` imports
  `PROMPT_FREE_ENV` and `stamp` (its env now also sets `LC_ALL=C`, harmless);
  `deliver-cleanup.mjs`'s row lookup is renamed `worktreeRowOf`.
- F8: `two-clones.mjs` exports `assertInTemp` and `gitWith`; `deliver.test.mjs`
  (git and ship), `hold.test.mjs` (dated commit) and `branch-copy-io.test.mjs`
  (every library call, and its no-origin init) refuse a cwd outside the temp dir.
- F9, F10, F11: the three skill/agent wording edits exactly as the review says
  (auto step 9, drain `:34`, codex implementer, KonMari Safety, auto `:44-45`).
- F12: recorded as a comment above the fetch in `deliver-cleanup.mjs` (the race,
  and why a leased delete is not used). The two unnumbered LOWs were left: both
  need a spec decision (B1/B9 are silent), not a trivial fix.

Tests: 2423 passed, 2 skipped (was 2420; +3: F1, F2, F5). Full suite run twice
(2423 passed both), no hook timed out.
Mutants, each on the full suite, restored by copy, `git status --short` clean:
M12 killed (`stops-lib.test.mjs` "the two push stops are known stops" and "every
reason the auto skill writes is in a list"); M13 killed (the same two); M14
killed (`deliver.test.mjs` "LEFT, not deleted, when origin's tip is not in main");
M16 killed (`hold.test.mjs` "spawn refuses a diverged branch that nobody else
holds").
Divergences: none from the plan. AC10 and the AC11 live check stay open.

### 2026-12-21 - rework round 2 (review at 18b0885; plan amended 5731bd7)

Commit 67c6bca (fixes) and this entry.
- F13 (a): `fetchOrigin` writes the time of a successful fetch, and only then, to
  `<git-common-dir>/heraklios-last-fetch` (never committed); `lastFetch` reads it
  (no file or an unparsable one: "never"). `FETCH_HEAD` is no longer read. The only
  callers of `lastFetch` are `fetchOrigin`'s failure line (queue and sessions go
  through it); the orchestrator's `fetch-timer.mjs` keeps its own in-memory time,
  unchanged, so a fetch the timer makes does not update the file (a later failed CLI
  fetch names the CLI's last success). The test sets the file to 2020-01-01T00:00Z,
  fails the fetch (URL restored in `finally`), asserts the exact line ending
  `remote branches as last fetched 2020-01-01T00:00Z` and `lastFetch` unchanged, then
  a good fetch moves it; a second test says `never` with no file.
- F14: new `scripts/two-clones-guard.test.mjs`: `git(undefined)`, `gitWith(process.cwd())`,
  `run(undefined)`, `run(process.cwd())` throw `outside the temp dir`.
- F15: `push-rules-docs.test.mjs` requires `never another branch` in every `CALLERS`
  file that states the exception (`never forced, never main`: the six named, among them
  drain, konmari, `CLAUDE.md`, `REVIEW-POLICY.md`, the codex toml).
- F16, F17: `CLAUDE.md` `push-branch` line gains "never another branch"; the `hold` line
  gains "(when the branch exists)" and the check/state/confirming-"yes" sentence.
- F18: the race comment says "the time between this fetch and the push (about one round
  trip to origin)". F19: `deliver.test.mjs` imports `assertInTemp`.
- F20: the diverged-spawn test asserts `git log <b>..origin/<b>` in stderr and `main`
  unchanged. F21: `inTemp` (now exported) compares against `tmp + sep` (or equal), tested
  with a sibling `<tmp>2`.
Mutants, each on the full suite, restored by copy, `git status --short` clean: M21 killed
(`two-clones-guard.test.mjs` "git, gitWith and run refuse ..."); M29 killed
(`push-rules-docs.test.mjs` F15 test); M37 (FETCH_HEAD-mtime `lastFetch`) killed and a
`lastFetch` returning `stamp(Date.now())` killed (both `branch-copy-io.test.mjs` "--no-fetch
skips; a fetch records its time ..."); the diverged check moved after `commitHolder`
killed (`hold.test.mjs` "spawn refuses a diverged branch that nobody else holds ...");
`inTemp` without the separator killed (`two-clones-guard.test.mjs` "inTemp accepts ...").
Tests: 2427 passed, 2 skipped (was 2423; +4: the guard's two, the F15 test, the never-fetched
test). Divergences: none.
