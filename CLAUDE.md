# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

Héraklios is a browser-based, hotseat (2-4 player, shared screen) digital
implementation of a 1980 print hex wargame, built with TypeScript + Phaser 3.
The rules and map are transcribed from a scanned magazine insert (see
`docs/research/`). Read `README.md` for the full rules writeup — game phases,
combining attacks, naval movement/ramming/boarding, save/load, undo/redo — and
its "Known simplifications" section, which documents every place the digital
edition intentionally diverges from the print rules.

## Commands

```
npm install
npm run dev        # Vite dev server (main game at /, map editor at /map-editor.html)
npm run build      # tsc -b && vite build
npm run preview    # preview the production build
npm test           # vitest run — the full engine/data/map-editor test suite
npm run test:watch # vitest in watch mode
npm run lint       # eslint, capped at the current guardrail-warning count
npm run verify     # build + lint + test — THE check before a change is done
npm run verify:covered -- --commit <hash>  # does verify's own record cover this commit? (§128; /auto's re-check)
npm run mutant -- --file <path> --find <text> --replace <text>  # apply one mutant, run the suite, restore by copy (--status, --restore); in Git Bash put MSYS_NO_PATHCONV=1 in front (§128)
npm run check:intent  # does this branch's change match its intent? (intents/README.md)
npm run sdlc:scan  # the evidence behind docs/sdlc-grid.md
npm run size:baseline  # measure the size budget; --write rewrites scripts/size-baseline.json (a shrinking change runs it, §61)
npm run whoami     # who this clone is: <handle>@<computer> (maintainers.yml + git config heraklios.computer); -- --hash prints this clone's line to add
npm run claim -- <id>  # claim a drafted intent's id on origin/main (-- --commit-only keeps it local, -- --status reads the last fetch); /intent runs it
npm run hold -- <id>   # take an intent over: writes its holder on main and on the intent's branch and pushes the branch (when the branch exists); for an intent held elsewhere and not stale, first run -- --check, say the holder and last-push age, and ask for a confirming "yes" (intents/README.md, "The holder") (-- --check only reports)
npm run update-branch -- <id>  # merge main into a clean, locally held intent branch (coordinator only; --check only reports)
npm run spawn -- <id>  # parallel session for an intent (see "Parallel sessions")
npm run push-branch -- <id>  # push the intent's own branch to origin (§112): never forced, never main, never another branch; the one push an agent may make, besides `/intent`'s claim (§111)
npm run deliver -- <id>  # merge a reviewed intent, bookkeep, push, remove worktree and branch (the /deliver skill)
                         # §116: <id> --auto (merge, no push), --push ("push main"), <id> --undo --words "…" ("undo §<id>")
npm run autonomy -- check|record-live-check|lower <id>  # §116: the coordinator's side of `autonomy: deliver`; never raises a level
npm run queue      # the intent queue, generated from metadata.yml (--next-id, --json); nobody edits it
npm run inbox      # everything that waits on the owner, ranked, with the words that move it (--json); §115
npm run sessions   # what every worktree/session is doing (--json for data, --log for the event tail)
npm run orchestrator  # local page (127.0.0.1:5299, --port): intents, worktrees, headless Claude sessions, gate and ship buttons (§52)
npm run unity:setup    # the Unity shell (§85): restore NuGet DLLs into unity/, then bundle
npm run unity:bundle   # bundle the engine facade for the shell, with its stamp (-- --check: stale?)
npm run unity:dtos     # regenerate the shell's C# DTOs from the engine types
npm run unity:parity   # parity gate: Node vs the bundle in V8 under .NET (-- --unity: the Windows player too)
npm run e2e        # browser smoke suite (Playwright, port 5232) — not part of verify;
                   # once per machine: npx playwright install chromium
```

`npm run e2e` drives the real game in Chromium through a dev-only hook
(`src/ui/devHook.ts`, `window.__heraklios`, never in a production build —
its global setup checks). Scenarios live in `e2e/`, start from a
`src/ui/testMode.ts` shortcut and act by canvas clicks. It never reuses a
server already on 5232, so stop a dev server there first.

Run a single test file: `npx vitest run src/engine/combat.test.ts`.
Run tests matching a name: `npx vitest run -t "pattern"`.
Type-check without emitting: `./node_modules/.bin/tsc --noEmit` — never bare
`npx tsc`, which false-greens without a local install (`docs/runbook.md` §4). The build uses `tsc -b`,
which is incremental — delete `tsconfig.tsbuildinfo` if a stale build info
file ever seems to mask an error).

`npm run verify` is the one command to run before considering a change done.
Lint correctness rules are errors; the guardrails from the agent guidelines
(file ≤500 lines, function ≤80 lines, complexity ≤20, ≤7 params, nesting
≤4, no `console` outside `scripts/`) are warnings, capped by `--max-warnings`
in `package.json` at today's count so new violations fail `verify`. The cap
counts warnings, not locations: if you remove warnings, lower the cap in the
same commit, or a later change can spend the slack. Never raise it
(`check:intent` fails a branch that does, and `npm run deliver` lowers a cap
left above the warning count when it books a delivery).

## How work flows

`sdlc.md` is the step-by-step version for the owner (intent → spec → plan
→ build → review → merge, and what each type requires); the rules below
and in `intents/README.md` / `REVIEW-POLICY.md` win if they disagree.

- The queue is generated, never hand-kept: `npm run queue` lists every intent
  with its status (from its branch while unmerged, else `main`). `OVERVIEW.md` is
  the short, owner-edited snapshot and history map.
  Each work item's detail lives in `intents/<id>-<slug>/` — intent, spec
  (features), plan, review report, metadata. Read `intents/README.md` for
  the types, gates and branch naming (`feat/27-…`, `fix/27-…`).
- No code before the plan's gate is recorded in `metadata.yml`.
- `/intent` drafts an intent, `/spec` a feature's spec, `/build-plan` a
  plan, `/review` runs `REVIEW-POLICY.md` and writes
  `review.md`, `/live-check` runs an owed live check with a fresh agent, `/grid` refreshes `docs/sdlc-grid.md`, `/spawn` and
  `/sessions` run parallel work (below), `/drain` (coordinator only) runs `/auto`'s steps for every intent that can move, and `/deliver <id>` merges a reviewed
  intent when the maintainer asks (`REVIEW-POLICY.md` → "Merging").
- `/auto <id>` (coordinator only) carries one accepted intent through the
  steps above: spec (a feature stops once, for the maintainer's `spec_accepted`),
  plan, spawn, implement, review, and rework, for at most three review
  rounds. The maintainer's `/auto <id>` is a request to record that intent's
  `plan_approved` and nothing else (`intents/README.md` → "Who edits what").
  It stops for the maintainer's questions, a "Needs decision:" finding, an
  `escalate` verdict whose report says `diff-read: needed` (the maintainer reads
  the diff; the next `/auto <id>` goes on), a spec or plan amendment, running out of rounds, the live check, a
  CRITICAL finding, any red it cannot trace, a re-check mismatch or a live check mismatch, a plan that exists unapproved, an open `blocked_by`
  blocker or a broken record (before it spawns), a ship dry-run that
  is blocked, a worktree held by another session, a sixth open session or an
  agent error, and ends at "ready:
  `/deliver <id>`"; it never ships, and never records `spec_accepted` or
  `live_checked` without the maintainer's yes; the `/auto` authorisation covers neither. For `live_checked` and the delivery only, never `spec_accepted`, an intent a maintainer set to `autonomy: deliver` is the exception (`intents/README.md` → "The autonomy level", §116). A stop shows in `npm run sessions` as `auto · r<n> · <reason>`.
  A maintainer's `/drain` (or `/drain <id> …`) message is the same request for each intent whose `intent_accepted` is recorded and which is not merged at that message (narrowed to the ids the message names, if any): `auto_authorized` and `plan_approved`, that run only, recorded as `# <who>: "<the message>"`. An intent accepted later needs a new `/drain`. The same `/auto <id>` or `/drain` message is also the request to run `npm run update-branch -- <id>` at `/auto`'s three update points, for that intent and that run; a maintainer's "update <id>" asks for it once, outside a run; a rebase, a conflict resolution and any other merge stay a maintainer's. `/drain` (`.claude/skills/drain/SKILL.md`, coordinator only) runs `/auto`'s steps for every intent that can move, at most five runs and one heavy step at a time, and ends with `npm run inbox`: every stop that waits on a maintainer, with the words that move it. It leaves out an intent another person holds (§110 B10).
- An agent records a gate (`metadata.yml`) only on a maintainer's request in
  the current conversation, as `YYYY-MM-DDTHH:MMZ by-agent <handle>@<computer>`
  (the person is `npm run whoami`, never taken from a message); a subagent never
  does (`intents/README.md` → "Who edits what"). Old `YYYY-MM-DD` and
  `YYYY-MM-DD by-agent` values stay valid. Each intent has a `holder:` on
  `main`; `/spawn` and `/auto` refuse one another person holds (`npm run hold`).
  `by-auto` records exist only under `intents/README.md` → "The autonomy level"
  (§116), and no agent ever raises an intent's `autonomy:` without a maintainer's words
  naming the level and the id.
- Merges into `main` are local. (Under "The autonomy level", §116, a `/auto` or
  `/drain` run may merge without pushing, and "push main" sends the batch.)
  An agent merges, pushes, deletes a branch
  or removes a worktree only when a maintainer explicitly asks for that action
  in the current conversation, never on its own initiative, and only after
  the preconditions in `REVIEW-POLICY.md` → "Merging". One exception (§112):
  an agent may push the intent's own branch through `npm run push-branch -- <id>`
  (never forced, never `main`, never another branch, never a raw `git push`).
  Three callers push, nobody else: `npm run spawn` once the worktree exists; the
  coordinator after each commit it makes on an intent branch (`/auto`'s run
  start, round starts, `review.md`, stops and the ship stop; `/review`'s and
  `/live-check`'s commits; the end of `/konmari`); and the implementer after
  each `## Progress` commit and its `in-review` commit. The reviewer, live
  checker and KonMari agents push nothing. A `rejected` or `refused` push stops
  the caller; `origin not reached` does not.
  A second exception (§111): `/intent` claims its id: asking for `/intent` is the request to commit the new intent's folder on `main` and push `main` once, without force, under `npm run claim`'s checks (§111). A later `npm run claim` by an agent needs a request that names it.
- A change to `src/scenes/`, `src/ui/`, `src/map-editor/`, `src/main.ts`,
  `index.html`, `map-editor.html`, `vite.config.ts` or
  `.claude/settings.json` owes a **live check**, and so does any other
  change whose "Not checked" list holds behaviour only a live run can show.
  A fresh `heraklios-live-checker` agent runs the steps (`/live-check <id>`,
  which `/auto` calls) and records evidence on a private page; a maintainer
  approves it. `live_checked: <stamp>` means "I read the live-check result,
  did the owner-only steps, and approve it", and is recorded, by that maintainer or
  by an agent on their request, before the merge (`REVIEW-POLICY.md` → "Live
  checks"). The agent's run is the check's evidence; the maintainer's approval is
  the gate (but see `intents/README.md` → "The autonomy level" for an all-agent
  check at `autonomy: deliver`). The only exception to owing the check, when all of these
  hold (`REVIEW-POLICY.md` → "When the smoke suite stands in"): the check
  is owed by the path rule alone; a named `npm run e2e` scenario already
  covers the changed behaviour; the change is neither new nor visual; and
  `/review` ran `npm run e2e` itself and it passed. Then `/review` says
  `live-check: not-needed` and names the scenario.

## Parallel sessions

Several intents can run at once, each in its own worktree with its own
Claude Code session. One session, in the main checkout, is the
**coordinator**.

```
npm run spawn -- <id>           # worktree ../heraklios-wt/<id>-<slug> on the intent's branch,
                                # npm ci, dev port 5200+(id mod 100), CLAUDE.local.md brief
npm run spawn -- <id> --remove  # after merge; refuses if unmerged, dirty or junctioned
                                # spawn itself refuses an intent whose `blocked_by` blocker is not merged
npm run sessions                # every worktree: status, gates, ±main, dirty, session state
npm run sessions -- --log 30    # the raw event tail
```

- **State lives in three places, each with one owner.** Intent status and
  gates are in `metadata.yml` on the intent's branch; `npm run sessions`
  reads it from each worktree. Git facts (ahead/behind, uncommitted files)
  come from git. What each session is doing is in
  `.git/heraklios-sessions.jsonl`, written by the hooks in
  `.claude/settings.json` on start, prompt, turn end, notification and end.
  That file is never committed, and no agent writes to it by hand. It holds
  **no prompt text** — a prompt is logged by its length only. Events are
  filed under the session's project directory, so a session that `cd`s into
  another worktree still shows as itself. A permission prompt or question
  shows as `needs you`; Claude Code's idle "waiting for your input"
  reminder shows as `idle`, but never hides a prompt still waiting on you —
  only your next prompt, the turn ending or the session ending clears it.
- **Branches are pushed while in progress (§112).** An intent's own branch is on
  `origin` after spawn and after each coordinator write and implementer phase
  (`npm run push-branch -- <id>`, above). `npm run queue` and `npm run sessions`
  run `git fetch --prune origin` first (15 s cap; `--no-fetch` skips) and read
  `origin/<b>` beside the local branch: each intent shows its holder, `here` or
  `elsewhere`, and `unpushed`, `behind origin`, `diverged` or `stale`; the other
  computer's intents appear as `elsewhere` rows with no session detail. `/spawn`,
  `/auto`, `push-branch` and every orchestrator button refuse an intent held
  elsewhere (`npm run hold -- <id>` takes it over, through the branch). The
  orchestrator fetches by itself at most once a minute; its poll never fetches.
  `npm run deliver` also deletes `origin/<b>`.
- **The orchestrator** (`npm run orchestrator`, §52; `tools/orchestrator/`)
  is a local web page that wraps these same scripts (`queue --json`,
  `sessions --json`, `spawn`, `deliver`) and launches headless Claude Code
  sessions through the Agent SDK. A reviewer or `/auto` session it launches
  in the main checkout **is** the coordinator for that run, so "only the
  coordinator" below holds unchanged. A click on one of its gate buttons is
  a maintainer writing the gate directly: the current UTC time and this clone's
  `<handle>@<computer>` (plus `status: accepted`
  for `intent_accepted` on a draft), a commit under the
  maintainer's git identity (`intents/README.md` → "Who edits what"). It stores
  nothing of its own, listens on 127.0.0.1 only and checks Host and Origin
  like the save API. Its sessions have terminal parity: what your settings
  allow, or auto mode approves, runs without a prompt, and only what would
  prompt reaches the page. Its Auto button's click **counts as the maintainer's
  `/auto <id>` message** (its confirm says so): it authorises
  `plan_approved` and `auto_authorized` for that one intent and nothing wider
  (what that message lets a run do at `autonomy: deliver` is
  `intents/README.md` → "The autonomy level").
  An Auto click is a bare `/auto <id>`, so it resumes only stops that need no
  answer: no run yet or a closed session; `spec drafted` and `live check owed`
  (record the gate with its button first); `blocked by <n>` and `blocked_by record broken` (it spawns only once
  every blocker is merged or the record is fixed); `escalate` (the click also means
  "I have read the report (and the diff, if it asks for one)"); `ready for /deliver`; a cause you have cleared. A
  stop that needs your answer (`spec questions`, `decision needed`, `spec or
  plan amendment needed`, `critical finding`, `plan exists unapproved`, `plan found the spec incomplete`) is
  answered in a coordinator terminal with `/auto <id>` plus the answer; the
  page disables Auto for it and the server refuses it
  (`orchestrator-lib.mjs`'s `autoLaunch`). `out of rounds` is refused too: the
  intent continues by hand. An agent never presses the Auto
  button or POSTs to `/api/sessions`. Its interactive terminal is a later
  intent.
- **Only the coordinator** runs `/spawn`, `/sessions`, `/review` and
  `/auto`, brings clean branches up to date (`npm run update-branch`) and sends a rebase notice only for a conflict. A maintainer merges (or
  asks the coordinator to, per "Merging"), one branch at a time, running
  `npm run verify` on `main` after each merge.
- **A spawned session** works only on its branch and its intent. Its
  `CLAUDE.local.md` (gitignored, written by spawn) says which intent, branch
  and port it has. It never edits the queue (it is generated, `npm run queue`), never merges, and sets
  `status: in-review` when done.
- **`/spawn` launches the implementer itself** when `metadata.yml` already
  records the gate the type needs (`plan_approved` for feature/fix/refactor,
  `intent_accepted` for adjustment/experiment): a background
  `heraklios-implementer` agent working in the worktree. With a gate missing
  it hands over as before. On completion the coordinator reports and offers
  `/review`; outside an `/auto <id>` run (`.claude/skills/auto/SKILL.md`) it
  never runs it unprompted, and it never records a gate or merges.
- **A launched implementer is not a session in `npm run sessions`.** Hooks
  run per session and file events under `CLAUDE_PROJECT_DIR`, so the
  implementer files none under the worktree (its row shows `no events`) and
  the coordinator's row reflects only the coordinator's own session.
  Progress shows in the worktree's `status`, `dirty`
  and `ahead` columns (the implementer commits early), and `in-review` means
  it finished.
- Keep it to about five intent sessions (or launched implementers) at
  once. Merges and reviews are serial, so more sessions mostly add updates from `main`.
  The coordinator staggers heavy steps (e2e, mutation passes) rather than
  running them in parallel worktrees, because of memory on this machine.
- Spawned worktrees live outside the repo on purpose, so vite, vitest and
  eslint never pick up a nested checkout. They get a real `node_modules`
  from `npm ci`, never a junction (`docs/runbook.md` §4).

## Architecture

The principles, how each is checked and the recorded exceptions are in
`docs/architecture.md`; the module map below is the layout.

The codebase is split along one hard boundary: **engine/data are pure and
fully unit-tested; scenes/ui are Phaser/DOM presentation and are not.** When
adding a rule or behavior, put the logic in `src/engine/` or `src/data/` with
tests, and keep `src/scenes/` and `src/ui/` to wiring it up to click handlers
and rendering.

- `src/data/` — the rules *as data*: unit stats (`units.ts`), terrain effects
  (`terrain.ts`), the land combat-results table (`combatTable.ts`), naval
  ramming/boarding tables (`navalRamming.ts`, `navalBoarding.ts`), and the
  board itself (`map.ts`, a large generated file — see below).
- `src/engine/` — pure game logic, no Phaser import anywhere: hex math
  (`hex.ts`), army-purchase validation (`army.ts`), movement/ZOC
  (`movement.ts`, `navalMovement.ts`), combat resolution (`combat.ts`), turn
  sequencing (`turnManager.ts`), the state shape (`state.ts`), the undo/redo
  primitive (`history.ts`), save-file serialization/validation
  (`saveGame.ts`), an injectable die roll (`dice.ts`), and the headless
  action layer `actions.ts`'s `legalActions`/`applyAction` enumerate and
  apply every move/attack/end-phase the active player (human or,
  eventually, a bot) can take. `agent.ts` defines two separate interfaces:
  `PlayerAgent` (the mid-resolution decisions a retreat/push/advance/exchange
  can force) and `ActionObserver` (an after-the-fact "what action just got
  committed" hook — NOT a top-level action chooser; see its doc comment for
  why unifying hotseat and AI action *selection* is still open, deferred to
  Stage 4). Stage 2 (`plan-history.md` §6.3) adds `rng.ts` (a seeded LCG for
  deterministic replay), `randomAgent.ts`'s `RandomAgent` (a trivial
  uniform-random `PlayerAgent`, driven by that seed), and `fuzzHarness.ts`
  (`playRandomGame(seed)`, a fully headless self-play driver — no Phaser,
  no scenes — with its own continuously-checked invariants). The elephant
  drift/trample cascade is `drift.ts`'s explicit, resumable state machine
  (Stage 2b), and Stage 2c put elephants into the harness's armies, so
  ordinary seeded self-play now resolves drifts and drift combats; the
  `buildPushScenarioGameState`/`buildElephantScenarioGameState` builders in
  `fuzzHarness.ts` are purpose-built positions that make the push and drift
  paths reachable deterministically rather than by luck.
- **A whole game without Phaser** (§72): `deployment.ts` holds the deployment
  zones (moved from `ui/mapBounds.ts`), `deployUnit` and `autoDeploy`;
  `gameSession.ts` is the JSON `GameSession` (state, attacked/rammed context,
  the open combat) with `sessionLegalActions`/`sessionApply` taking turn
  actions and answers (`AnswerAction`, a union of its own beside `Action`);
  `combatResolution.ts` is the resumable machine that settles a land combat
  (exchange sacrifice, retreats and pushes, drift with trample, advances) as
  JSON questions; `sessionAgents.ts` answers them with a `PlayerAgent`, calling
  the agents in the order they always were (the harness's traces are pinned);
  `host.ts` is the one JSON entry (`newGame`/`load` with a required seed).
  The fuzz harness settles its combats through the session, and so does
  `BoardScene` (§73): one session per land attack, driven by a loop that answers
  each question with the seat's agent (its own prompts for a human, a
  `HeuristicAgent` for a computer seat) and, with `pauseAfterDriftStep`, shows
  each drift step and waits for Continue (`sessionResume`). A host never sets
  that flag. `engine/driftReference.ts` keeps the old pump
  (`resolveElephantDrift`, `resolveUnitRetreat`) for tests only.
- The board's **Tables panel** (§55): `engine/ruleTables.ts` turns the rule data into
  rows and cells (and the land-table highlight) and is unit-tested; `ui/rulesPanel.ts`
  only draws them, placed by `ui/rulesPanelLayout.ts`, which keeps it clear of the ram and
  boarding prompts sized in `ui/boardPrompts.ts` and places the advance and exchange choosers
  below it (`chooserRect`); `ui/rulesPanelState.ts` holds open/tab. The panel is never
  suppressed while a decision is pending (§84); `RulesPanel.setRolled` keeps the rolled
  attack so its cell stays marked.
- `src/scenes/` — the Phaser scenes, run in sequence: `MenuScene` →
  `ArmyBuilderScene` → `PlacementScene` → `BoardScene` → `GameOverScene`.
  `BoardScene.ts` is by far the largest file in the repo (~3000 lines) and
  owns movement clicks, combat-group building, retreat/drift prompts, and
  naval rotation/ramming/boarding UI; it implements `PlayerAgent` and
  `ActionObserver` via those same prompts, and delegates its movement,
  attack, ram, boarding and end-phase mutations to `engine/actions.ts`'s
  `applyAction`, and settles every land attack's consequences (exchange,
  retreat, push, drift with trample, advance) through the engine session
  (`engine/gameSession.ts`), keeping only the presentation: prompts, log lines,
  the drift's arrow and Continue (`ui/driftBeats.ts`), cues and renders.
- `src/ui/` — shared, Phaser-adjacent helpers used across scenes:
  `MapView.ts` (the shared surface and facade: origin, cameras, drag, zoom,
  hit-testing through one `Zone` and the pure `hexHitTest.ts`, hover, tooltip;
  it forwards all drawing to a `BoardView`), `boardView.ts` (the `BoardView`
  interface, units drawn by id through `setUnits`/`reconcileUnits`),
  `standardBoardView.ts` (today's look, the one implementation; a second view
  implements `BoardView` and gets the camera and input for free),
  `hexRender.ts`/`hexDraw.ts` (hex geometry and drawing helpers), `session.ts`
  (the in-memory `SessionState` — player setup, army selections, combat mode,
  test mode — that scenes read/write as they hand off to each other),
  `mapBounds.ts` (re-exports the engine's deployment zones, plus `seaZoneNear`), `saveStorage.ts`
  (client of the local save API + file import/export + the read-only import
  of old `localStorage` saves; the browser-side half of
  `engine/saveGame.ts`), `saveLoadPanel.ts`, `testMode.ts` (Menu shortcuts
  that skip straight to a populated board for manual testing).
- `server/` — the local save API (§45): saves are one JSON file per slot in
  `saves/` (or `HERAKLIOS_SAVES_DIR`). `saveApi.ts` is the pure handler
  (Host allow-list checked first against DNS rebinding, then Origin check, slot
  allow-list, 2 MB cap, `parseSavedGame` before write;
  tested with an in-memory file system), `fileSaveFs.ts` the real files,
  `saveApiPlugin.ts` a Vite plugin mounting it on the dev AND preview
  servers (registered in `vite.config.ts`). Boundary: no game rule in it,
  only storage; it imports `engine/saveGame.ts` for validation and nothing
  else. e2e points it at a temporary folder (`e2e/savesDir.ts`).
- `src/map-editor/` + `map-editor.html` — a standalone second app (plain
  Canvas 2D, no Phaser) for hand-authoring `src/data/map.ts`: `editorState.ts`
  (pure grid/river model, unit-tested), `camera.ts` (pan/zoom + hexside
  hit-testing), `render.ts`, `input.ts`, `serialize.ts` (generates the
  `map.ts` source + JSON save/load), `main.ts` (DOM wiring). Built as a
  second Vite entry point (see `vite.config.ts`).
- `unity/` — the Unity shell (§85), a second front end: `Heraklios/` (the Unity 6
  project; `Assets/Heraklios/Host/` is the C# engine host with no `UnityEngine`,
  compiled by Unity and, by file link, by the `Parity/` .NET console), `Restore/`,
  `tool-trap/`, `THIRD-PARTY.md`. It calls only `src/engine/hostJson.ts` through a
  bundle (`scripts/unity-*.mjs`), is ignored by every TypeScript tool and holds no
  rule; `src/engine/parity.ts` builds the string both sides of the parity gate
  hash. Setup and commands: `docs/runbook.md` section 5.
- `tools/orchestrator/` — the orchestrator (§52): a plain `.mjs` local server and
  page wrapping the scripts and headless SDK sessions; its logic modules are
  tested with an injected runner, file system and fake `query`, and
  `node-io.mjs`/`orchestrator.mjs` and the page (`public/app.js`) are the
  untested glue.
- `tools/map-extract/` — one-off Python scripts that derived the shipped
  `src/data/map.ts` from the scanned board image (grid calibration, color
  classification, river-hexside detection). Not run at build time; not
  Node/TS. See `tools/map-extract/README.md`.
- `docs/research/` — the transcribed rulebook and background research this
  whole project is built from; start at `docs/research/README.md` when a
  rule's exact wording matters.

### Conventions worth knowing before editing

- **`GameState` is mutated in place**, not treated as immutable — the
  undo/redo system (`engine/history.ts`) works by snapshotting whole-state
  copies before an action rather than by inverse operations. Any new mutation
  site in a scene needs a `history.push(...)` before it if it should be
  undoable.
- **A die roll is an undo/redo boundary.** Rolling for land combat, ramming,
  boarding, or an elephant's drift direction clears the history stack outside
  test mode (`session.testMode`), so results can't be re-rolled by undoing.
  Phase changes are also a boundary.
- **Player-facing text lives in `src/ui/i18n/`** (English and French tables;
  `messages()` for a fixed text or a sentence function, `unitName`/`terrainName`
  etc. in `names.ts`, formatters for the engine's structured results in
  `format.ts`). The engine returns data (army errors, drift events, save
  errors), never display text. `noLiterals.test.ts` fails on a literal passed
  to `.text(`/`setText(`/`log(`… in `src/scenes` and `src/ui`; a new message
  goes into `en.ts` and `fr.ts` (typed, so a missing one is a build error).
- **Ambiguous or inconsistent rulebook passages get a code comment recording
  the interpretation** at the point they're implemented — see
  `src/data/navalRamming.ts` for the convention (and `README.md`'s "Naval
  movement and combat" section for a worked example). Don't silently pick an
  interpretation without leaving a trace.
- **Save format**: `engine/saveGame.ts` owns serialization/validation and has
  a `SAVE_VERSION`; changing `GameState`'s shape generally means updating
  both that file and `ui/saveStorage.ts`, and keeping `saveGame.test.ts`
  green.
- When a "Known simplification" from the README gets implemented, move its
  bullet out of that section and document the new behavior in place, per the
  README's existing style for finished features.
