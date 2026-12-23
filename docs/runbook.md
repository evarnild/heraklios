# Runbook: agent workflow and launch hazards

Moved here from sections 1 and 4 of the old root plan file when it was
retired (§47). The headings keep their numbers, so "§4" in a comment, an
agent file or a skill means the Runbook below. The queue these sections used
to point at is now generated: `npm run queue`. Links into `plan-history.md`
are unchanged.

## 1. Agent workflow

| Stage | What happens |
| --- | --- |
| **Implement** | One agent, with `isolation: 'worktree'` — its own checkout of the repo. The agent creates a branch, implements the rule, adds engine tests, and runs `npm run build` + `npm test` until green, then commits. |
| **Verify** | A second, independent agent re-reads the diff with fresh eyes, re-runs the checks, and reports whether the rule matches the rulebook text and whether the tests actually prove it. It does *not* trust the implementer's own summary. |

**Workflow defaults:**

| Decision | Value |
| --- | --- |
| Implementer model | **Sonnet** for Claude Code; Codex implementers inherit the parent Codex model unless explicitly overridden. |
| Reviewer model | **Opus** for Claude Code; Codex reviewers use the project `heraklios_reviewer` agent or a read-only review pass. |
| Verification style | **Adversarial** — reviewer hunts for defects, does not trust the implementer's self-report. |
| Integration | Agent commits to its own `feat/*` branch. No auto-merge. Review and merge by hand. |

Habits carried over from the old plan rules:

- **Preserve useful postmortems.** Review failures, wrong assumptions, and
  rulebook interpretations belong in `plan-history.md` because they prevent
  repeat mistakes. Write them while the work is still live (in the intent's
  review or Progress), and only archive once it is done with (shipped, or
  abandoned). Don't archive something still being argued about.
- **Treat line references as unstable.** If a task brief relies on line
  numbers, re-verify them against current `main` before launching work.

### Agents

Two project-scoped agent definitions live in `.claude/agents/` and carry
their own model, tools, and rules — invoke them by name rather than
re-specifying any of this per call:

- `heraklios-implementer` (Sonnet) — implement stage. Takes `isolation:
  'worktree'` at call time.
- `heraklios-reviewer` (Opus, adversarial) — verify stage.

```js
agent(implementBrief, { agent: 'heraklios-implementer', isolation: 'worktree', phase: 'Implement' })
agent(verifyBrief, { agent: 'heraklios-reviewer', phase: 'Verify' })
```

The model is fixed in each agent's frontmatter, so it no longer needs to be
passed (or risk being silently dropped) on every call — the prompt only
needs to carry the feature-specific brief (slug, files, design questions, and
the relevant plan section), not the process rules, which live in the agent
files themselves.

Codex equivalents live in `.codex/agents/`:

- `heraklios_implementer` — implements one scoped feature with tests.
- `heraklios_reviewer` — read-only adversarial reviewer.

### Why a worktree

`isolation: 'worktree'` gives the agent a separate working directory backed
by the same `.git`. Two consequences worth knowing:

- Branches and commits **survive worktree cleanup**, because refs live in the
  shared `.git` directory, not in the worktree. Committing is therefore what
  makes the agent's work durable — an uncommitted edit in a discarded
  worktree is gone. **Have the agent commit early and often** (an initial WIP
  commit as soon as anything compiles), not just once at the end — a network
  or tool failure mid-run should lose minutes of work, not all of it.
- The worktree needs its own `node_modules` resolution to run tests. See the
  runbook below for the junction-based fix.

### Rules the agent must follow

Baked into `.claude/agents/heraklios-implementer.md` and
`heraklios-reviewer.md` — branch naming, the engine/presentation split,
build/test-clean-before-commit, README updates, the "never touch main /
never edit the intent's plan.md beyond Progress" boundary, and the ambiguous-rulebook-comment convention
all live there now. The prompt only needs to supply the feature-specific
brief: slug, files, design questions, and any relevant rulebook references or the intent folder.

### Editing the repo while a run is in flight

- **Avoid editing `README.md` in the main tree during a run** — the agent
  touches it (rule 4), so a simultaneous edit there means a conflict at
  merge time. Source files being implemented are best left alone for the
  same reason.
- **Don't merge into `main`, switch its branch, or reinstall `node_modules`
  mid-run.** The agent branches from the commit `main` pointed at when it
  started, and may be resolving modules against the shared install.

### Launch checklist

Before launching a task:

1. Run `npm run queue` and read the target intent folder (`intents/<id>-<slug>/`).
2. Verify `main` is clean and current.
3. Check `git worktree list`, `git branch`, and any stale `feat/<slug>`
   branch/worktree.
4. Use a fresh `feat/<slug>` branch or worktree.
5. Install dependencies in that worktree if needed; do not junction
   `node_modules` into a worktree that will be deleted.
6. Verify with `npm run build` and `npm test`.
7. Run an adversarial review before merging.
8. After merge, set `status: done` and `merged:` in the intent's `metadata.yml`; the queue is generated, so there is no row to update.

---

## 4. Runbook: detailed launch hazards appendix

Everything needed to launch with no prior conversation context. **This
section is feature-agnostic** — it was first written during Feature A, but
every hazard below has since bitten on a later run.
Substitute the slug of whatever is being launched for `<slug>`; `npm run queue` says what that is.

### Preconditions

1. **Check connectivity first** — a prior run on this project died to a DNS
   failure mid-run:
   ```bash
   curl -s -o /dev/null -w "%{http_code}\n" https://api.anthropic.com/
   ```
   A `404` is success (the endpoint resolved and answered). A timeout or
   `ENOTFOUND` means do not launch.
2. `main` clean and at the commit the agent should branch from.
3. No stale `feat/<slug>` worktree or branch left over from a previous
   attempt (`git worktree list`, `git branch`). **These accumulate** — as of
   2026-08-07 three orphaned `worktree-agent-*` branches and one detached
   review worktree (`C:/Users/eric/src/heraklios-review-push2`) were still
   lying around from finished runs. Prune them *after* the junction check
   below, never before.

### The `node_modules` problem

A fresh worktree has **no `node_modules`** (gitignored), so the toolchain
isn't resolvable there.

**Check the junction target actually exists first** — during the AI action
layer run the main tree's `node_modules` was *empty*, so the junction below
silently produced a worktree with no toolchain and the agent had to
`npm install` in its worktree anyway:

```bash
ls node_modules | wc -l    # must be non-zero before junctioning
```

**Default to `npm install` in the worktree (~11s).** It is the safe option
and the cost is trivial. Only junction for a long-lived worktree you are
certain you will not delete:

```bash
powershell -Command "New-Item -ItemType Junction -Path node_modules -Target 'C:/Users/eric/src/heraklios/node_modules'"
```

#### ☠️ Never junction into a worktree you intend to delete

**This has already destroyed the main tree's install once.** A Windows
directory junction is a *link*, but a recursive delete — `rm -rf`,
`Remove-Item -Recurse`, `git worktree remove --force` — **follows it and
wipes the target's contents**, i.e. the main tree's `node_modules`, breaking
every other worktree at once. It fails silently: nothing reports an error,
and the damage only surfaces at the next `tsc` run, which then fails with
`./node_modules/.bin/tsc: No such file or directory` (or worse, falls back
to `npx`'s impostor `tsc` and reports a false green — see below).

It happened here when a reviewer was told to junction and then remove its
worktree when finished. Both instructions were reasonable; together they are
destructive. **It then happened a second time, minutes after this warning was
first written**, during routine post-merge cleanup:

```bash
git worktree remove .claude/worktrees/agent-<id> --force   # ☠️ wiped it again
```

That is the real trigger in practice — not a hand-written `rm -rf`, but the
ordinary cleanup command at the end of every successful run. **Agent
worktrees are created by the harness and may contain a junction you did not
make**, so the check below is mandatory before removing *any* worktree, not
just ones you junctioned yourself:

```bash
cmd //c "dir /AL .claude\worktrees\agent-<id>"   # lists junctions, if any
```

**This is not hypothetical right now.** As of 2026-08-07 the live worktree
`.claude/worktrees/agent-a0f2d0a8c70c82076` (the `feat/cascading-push`
implementer's) **contains exactly such a junction**:

```
<JUNCTION>  node_modules [\??\C:\Users\eric\src\heraklios\node_modules]
```

Removing that worktree with `--force` and no `rmdir` first would destroy the
main tree's install for the third time.

If a junctioned worktree must be removed, delete the **link** first:

```bash
cmd //c rmdir node_modules      # removes the link only, never the target
```

then remove the worktree, and verify the main install survived:

```bash
ls C:/Users/eric/src/heraklios/node_modules | wc -l   # must be non-zero
```

### ⚠️ `npx tsc` can report a false green

**Never verify a type-check with bare `npx tsc --noEmit`.** With no local
install, `npx` silently downloads an unrelated package named `tsc` from the
registry, which exits 0 without type-checking anything. This produced a
bogus "clean" result on `main` during the Feature A merge, and the reviewer
hit the same trap from the main tree during the AI action layer review.

Always invoke the project's own binary, and confirm the exit code:

```bash
./node_modules/.bin/tsc --noEmit; echo "exit: $?"
./node_modules/.bin/vitest run
```

`vitest` does not have this failure mode (it produced genuine results even
via `npx`), but prefer the local binary for both.

### ⚠️ Verifying a UI change by hand: pin the port

This project routinely has **four checkouts** live (`heraklios`,
`heraklios-stable`, `heraklios-codex`, plus any agent worktree under
`.claude/worktrees/`), and a `npm run dev` in each grabs the next free Vite
port. During [§13](../plan-history.md#13-hex-coordinate-tooltip) three servers were running
with **two bound to 5173**, so `http://localhost:5173` non-deterministically
served a tree that did not contain the feature under test — two rounds of
manual verification reported "no tooltip" against code that never had one.
`localhost` resolves to IPv4 or IPv6 depending on the client, and two
processes can each hold one of them on the same port.

So: start the server on an explicit port, and **prove the code is served
before asking anyone to look**.

```bash
npm run dev -- --port 5199 --strictPort --host 127.0.0.1
curl -s http://127.0.0.1:5199/src/ui/MapView.ts | grep -c showHexTooltip   # must be non-zero
```

`--strictPort` makes a collision fail loudly instead of silently sliding to
the next port, and quoting `127.0.0.1` rather than `localhost` removes the
IPv4/IPv6 ambiguity. To see what is actually running:

```bash
powershell -Command "Get-NetTCPConnection -State Listen -LocalPort 4173,5173,5174 | Select-Object LocalPort,OwningProcess"
```

### Reviewer must check out DETACHED

Git refuses to check out a branch that's already checked out in another
worktree, which a plain `git checkout feat/<slug>` would hit while the
implementer's worktree still exists:

```bash
git checkout --detach feat/<slug>
```

### The workflow script

The shape validated across every run so far: a single `agent()` call using
the `heraklios-implementer` agent (`isolation: 'worktree'`), piped into a
second `agent()` call using `heraklios-reviewer`, each with a structured
output schema (see [§1](#1-agent-workflow)). The feature brief
(slug / files / design question — from whichever section
`npm run queue` points at) is the only per-run content the prompts
need to carry; process rules live in the agent files.

### A mutant left by an interrupted run

`npm run mutant` (§128) writes a backup (`mutant.bak`) and a record
(`mutant.json`) under the worktree's git dir
(`git rev-parse --absolute-git-dir`, then `heraklios/`) before it changes the
file, and deletes them once the file is back. A memory kill, a closed session
or `TerminateProcess` leaves both, and the mutant, in place. `npm run
sessions` then shows `mutant` in the `dirty` column, and `npm run verify` and
`npm run deliver` refuse.

In that worktree:

```bash
npm run mutant -- --status    # no mutant, or file, name, age and whether its pid runs
npm run mutant -- --restore   # restores by copy and checks the hash
```

On a branch cut before §128 there is no `mutant` script (`Missing script`): use
the main checkout's, from the worktree, as `node
<main checkout>/scripts/mutant.mjs --status` (the main checkout written as
`C:/…`).

A refusal changes nothing:

- **the process that applied the mutant is still running**: a run is in
  progress. Wait for it. Windows reuses process ids, so check what the pid is
  (`tasklist /FI "PID eq <pid>"`; in Git Bash `tasklist //FI "PID eq <pid>"`);
  if it is another program, restore by hand as below.
- **the file was edited since the mutant was applied**: the command prints the
  hashes and the diff against the backup. Keep what you want of the edit, then
  restore by hand.
- **the backup is missing or does not hash to the recorded original**: compare
  the file with `git diff`, and undo the `find`/`replace` pair the record holds
  by editing.

A restore that fails (exit 4) is not a refusal: the record stays, in phase
`restoring`, and the next `--restore` copies the backup over whatever the file
holds, edits included. Save any edit elsewhere first.

By hand: copy `heraklios/mutant.bak` over the file (or keep your edit, without
the mutant), check `git diff` and `git status --short`, then delete
`mutant.json` and `mutant.bak`. Never `git checkout --`, which would also drop
uncommitted work in the file.

---

## 5. The Unity shell and its parity gate (§85)

A second front end lives in `unity/`: a Unity 6000.6.12f1 project that runs the
unchanged TypeScript engine, bundled to one JavaScript file, inside V8
(ClearScript) on one worker thread. It calls only `src/engine/hostJson.ts`
(through the bundle) and holds no rule. Windows x64 only.

**Machine load: one heavy command at a time.** Never run a Unity editor or
player, a `dotnet` build, `vitest`, `npm run verify`, `npm run e2e`, a dev
server and a browser together; the machine this was built on has little memory
to spare. `npm run unity:parity` runs its steps one after another and shuts the
`dotnet` build server down after each build. Look at free memory and `tasklist`
before starting a Unity process, and close it when done.

**Where the tools are looked up** (`scripts/unity-tools-lib.mjs`): the
environment variable first (`HERAKLIOS_DOTNET`, `HERAKLIOS_UNITY`), then, for
`dotnet`, `PATH` and `C:\Program Files\dotnet\dotnet.exe`; for Unity, the exact
editor of version `UNITY_VERSION` (the constant in `scripts/unity-tools-lib.mjs`, a test keeps it equal to
`m_EditorVersion` in `ProjectSettings/ProjectVersion.txt`) at
`<C|D|E>:\Program Files\Unity\Hub\Editor\<version>\Editor\Unity.exe` or
`<C|D|E>:\Program Files\Unity Hub\<version>\Editor\Unity.exe`, then `PATH`
(a `Unity.exe` on `PATH` may be Unity Hub's shim, so it comes last). A missing
tool stops with the install hint.

| Command | What it does |
| --- | --- |
| `npm run unity:setup` | Restores the pinned NuGet packages (`unity/Restore`), copies the five DLLs and the native licence into `unity/Heraklios/Assets/Plugins/`, then bundles. Idempotent. |
| `npm run unity:bundle` | Bundles `scripts/unity-engine-entry.ts` (the facade `hostJson`) with Vite's build API into `unity/Heraklios/Assets/StreamingAssets/engine/engine.bundle.js`, with `engine.stamp.json` and `demo.json`. `-- --check` rebuilds in memory and exits 1 if the written bundle is stale or disagrees with the DTOs. |
| `npm run unity:dtos` | Regenerates `unity/Heraklios/Assets/Heraklios/Host/Generated/HostDtos.g.cs` from the engine types. A vitest test fails `verify` when the committed file differs. |
| `npm run unity:parity` | The routine gate, no Unity needed: rebundle, compute the Node reference from the **unbundled** `src/` under vitest, build and run `unity/Parity`. Prints `parity <case>: MATCH or MISMATCH <hash16> <ms>` for seeds 7, 42, 2026 and the demo, then `PARITY OK` or `PARITY FAILED`; exit 0 only when all match. `-- --reference <file>` compares against that file instead of recomputing (the deliberate-mismatch proof). |
| `npm run unity:parity -- --unity` | Before a release: also builds the Windows player in batch mode and runs `Heraklios.exe -batchmode -nographics -parity <reference> -demo`, relaying its log verdict and exit code. |

Neither gate is part of `npm run verify`. The `--unity` run is owed once per
intent that touches `unity/` or the bundle pipeline, and before any
distributed build.

**The stamp.** The bundle carries `{ engineCommit, dirty, sourceHash,
protocolHash }`. Entering Play and a player build run `node
scripts/unity-bundle.mjs --check` and refuse a stale bundle, naming
`npm run unity:bundle`. The C# host refuses a bundle whose `protocolHash`
differs from the generated DTOs', naming `npm run unity:dtos` and `npm run
unity:bundle`. A docs-only commit does not make the bundle stale; a changed
engine file does, committed or not.

**Opening the project.** After `npm run unity:setup`, in Unity Hub choose Add,
pick `unity/Heraklios` (6000.6.12f1) and open `Assets/Scenes/Shell.unity`. If
the scene is missing or damaged, delete it and use the menu Heraklios > Create
Shell Scene. "Run parity" in the
scene needs `StreamingAssets/parity/reference.json`, which `npm run
unity:parity` writes.

**Generated and gitignored:** `Library/`, `Temp/`, `Logs/`, `UserSettings/`,
`Build/`, the `*.csproj`/`*.sln` Unity writes, `Assets/Plugins/*.dll`, the
bundle, stamp, demo and parity reference under `StreamingAssets/`, and
`unity/out/`. `unity/tool-trap/` holds deliberately broken TypeScript, a failing
test and a bad HTML page: if a TypeScript tool ever picks `unity/` up,
`npm run verify` or the dev server fails at once.

## 6. Files on `vite.config.ts`'s import chain use `.ts` import extensions (§94)

Vite's native config loader (the planned default) runs `vite.config.ts` and what
it imports through Node's type stripping, which needs `./x.ts` specifiers and
erasable syntax (no enum, namespace or parameter property). Everything else
keeps extensionless imports. `scripts/vite-native-config.test.mjs` loads the
config that way in a child process and fails on a missed extension, and also
loads it with the bundle loader to catch the `configLoader` warning that
type-only imports (which Node erases) would otherwise hide. A new extensionless
import on the chain, type-only or not, trips it.

## 7. The agent live check (§104)

What the trial run of `heraklios-live-checker` (on §100, 2026-12-18) showed, for
the next live checker. Source: §104's `review.md`, `## Live check`, and the run's evidence folder
`docs/live-check-examples/100-r1/` (`result.md`, `lib.mjs.txt`, kept from the uncommitted
evidence folder; §106's `check.mjs.txt` is beside it in `106-r2/`).

**Could do.** Every `agent` step, by real canvas clicks and keys, with exact
readings from the dev hook (`window.__heraklios`: `placement()`, `cameraScroll()`,
`hexToCanvas()`, `buttonToCanvas()`).
- Reaching Placement needs no test-mode shortcut: click the Menu and army
  builder buttons at the positions `buttonToCanvas()` gives. Wait for
  `armyBuilder().counts` to be zero before choosing seat 1.
- Playwright loads by the worktree's absolute path:
  `createRequire('<worktree>/package.json')('playwright')`.
- `recordVideo` is set per browser context, so a per-step recording needs a
  new context per step.

**Could not, or only with effort.**
- Zoom on Placement: `cameraZoom()` throws there, so the trial measured it from
  hex spacing.
- HUD text that is not a button (info line, heading, hint) is readable only by
  screenshot.
- A land-band hex under the list's heading is geometrically out of reach; the
  probe used sea-bay hexes.
- A step that needs a given edge needs a reload loop: the edge is random per game.

**Process.**
- Stop the dev server on Windows with `taskkill /PID <listener> /T /F`, on the
  PID of the listener you started.
- The dev server's saves go to an empty `HERAKLIOS_SAVES_DIR`, never a real
  `saves/` folder.
- The trial bent `/live-check`'s preconditions: its worktree was not in
  `npm run sessions`, and its commit was §100's merge, not a reviewed commit.
- Before §104 merged, the `heraklios-live-checker` agent type could not be
  launched by name (agent types load from the main checkout), so the trial used
  a general-purpose agent told to follow that file.

**Time.** About 11 minutes for the agent run; a coordinator re-run of two steps
about 1 minute.

## 8. Test coverage (§132)

`npm run coverage` runs the whole unit suite once with V8 coverage and prints,
by area, the share of lines and of branches that ran at least once. It is a
heavy command, about as much as `npm test` or more, so run it alone (section 5,
"Machine load"). It is separate from `npm run verify`, and neither `verify` nor
`npm test` measures coverage.

- **Watched areas** are `src/engine`, `src/data` and `server`: a drop of 1.0
  point or more in lines or branches since the latest entry is marked `DOWN`.
  The command still succeeds. No figure is given for the whole repository.
- **Counted:** every source file under `src/`, `server/`, `scripts/` and
  `tools/`, also one that no test loads, and the programs that a test starts.
  Test files, `*.d.ts` and `scripts/test-support/` are left out.
- **Not counted:** what `npm run e2e`, live checks and the Python tools run. A
  line that ran is not a line whose defect a test would notice; the review's
  mutants answer that.
- **Recording:** `npm run coverage -- --write` adds the current commit's entry to
  `scripts/coverage-history.json`, or replaces it, and does not commit it. It
  refuses while a measured path or a test has uncommitted changes. `/grid` runs
  it; `/review` does not.
- A failing test makes the command fail: it prints no table and writes nothing.
  The raw report goes to a temporary folder that the command removes.
