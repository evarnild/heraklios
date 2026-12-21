<!-- generated-by: heraklios/build-plan@0.2.0 -->
# §110 plan — Each person, computer, gate and delivery is named, and each intent has a holder

Intent: [intent.md](intent.md) · Spec: [spec.md](spec.md)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

Re-read on `main` at `69c04b1`.


## Owner's answers (2026-12-19)

- **AC7 gap: option (a)**, "keep 110's gates in the old form". The spec's AC7 is amended to say so; the test runs the branch's `checkChange` over a copy of the metadata with B4 gates.
- **Maintainers:** handle `eric`; computers `old-lenovo` and `new-lenovo`; both commit with the same git email, so `maintainers.yml` holds one `sha256:` hash (computed by the coordinator and given in the implementer's brief; the address itself appears nowhere).

## Spec gaps

One. It concerns how one acceptance criterion is checked. The design is not
affected, and every subtask below can be built without an answer. It still
needs the owner's answer before `plan_approved`, because `/build-plan` step 3
does not decide it here.

- **AC7, first half: "`npm run check:intent` on this branch passes with its
  own gates in the B4 form."** §110 is delivered by `main`'s own
  `npm run deliver`. That runs `main`'s `scripts/check-intent.mjs`
  (`scripts/deliver.mjs:38` `CHECK_INTENT = join(here, 'check-intent.mjs')`,
  `:203-207`), and `main` still has the old grammar
  `GATE_RE = /^(\d{4}-\d{2}-\d{2})( by-agent)?$/`
  (`scripts/intent-check-lib.mjs:92`). So once any of §110's own gates is in a
  B4 form on its branch, `main`'s check reports FAIL and the delivery refuses.
  The spec does not say which way to go, and B5 says "No existing
  `metadata.yml` is rewritten". The owner's options:
  - (a) keep §110's own gate lines in the old forms. AC7's first half is then
    proven by a test: the branch's `checkChange` is run over a copy of §110's
    `metadata.yml` with every gate in a B4 form and returns PASS. The branch
    can also be checked by hand on a scratch commit that is never pushed.
  - (b) record `live_checked` (or a resumed `auto_authorized`) on the branch
    in the B4 form, and merge §110 by hand, outside `npm run deliver`. That
    departs from `REVIEW-POLICY.md` → "Merging" for this one intent.
  - (c) deliver with old forms, then on `main` rewrite §110's own gate lines
    into B4 forms after the merge. That rewrites a `metadata.yml`, which B5
    rules out unless the owner makes this one an exception.

  The plan writes (a) into subtask 6 as the default. Without the owner's
  answer it is not decided.

## Goal

Name every person in the kit's records. A committed `maintainers.yml` maps a
git identity (a hash of the email, decided below) to a handle and the
computers that person uses. `git config heraklios.computer` says which
computer this clone is on, and `npm run whoami` resolves this clone to
`<handle>@<computer>`. Every new gate, `auto_authorized` and delivery carries
`YYYY-MM-DDTHH:MMZ [by-agent ]<handle>@<computer>`. `check:intent` accepts
those forms and the old ones, and rejects anything else, including a person
missing from the list. Each intent's `metadata.yml` on `main` carries
`holder:`. `/spawn`, `/auto`, the orchestrator's Spawn and Auto buttons and a
new `npm run hold` respect it. A live check's evidence is also committed in
the intent folder, so the other computer can read what it approves. One
person alone fills the list once and sets the computer name once per clone;
nothing else changes for them.

## Risks

- **The lint cap (`package.json:12`, `eslint . --max-warnings 17`).** Never
  raise it. All new code is `.mjs` under `scripts/` and `tools/` and must add
  no warning: file ≤500 lines, function ≤80, complexity ≤20, ≤7 params,
  nesting ≤4. `console` is allowed in `scripts/` only
  (`eslint.config.js:152`). If a subtask removes a warning, it lowers the cap
  in the same commit.
- **The size budget (`scripts/size-budget-lib.mjs:8` `LIMIT = 500`).**
  `scripts/deliver.mjs` is not in `scripts/size-baseline.json:1-7`, so it may
  never pass 500 physical lines. It has 471 on `main`, and 499 on §109's
  branch (`git show adjust/109-…:scripts/deliver.mjs | wc -l`). **Rule:
  `deliver.mjs` does not grow at all.** Subtask 3 moves `parseShipArgs`
  (`:48-62`) and `today` (`:72-75`) into `deliver-lib.mjs`, and the new
  person lookup is a single call into `maintainers-io.mjs`. No other touched
  file is near 500: `intent-check-lib.mjs` 428, `orchestrator-lib.mjs` 295,
  `public/app.js` 299, `deliver-lib.mjs` 234. `intent-check-lib.mjs` keeps
  its new code under +60 lines; the stamp grammar lives in
  `maintainers-lib.mjs`.
- **§109 is in flight** on `adjust/109-deliver-removes-live-check-evidence`
  (auto round 1). It edits `scripts/deliver.mjs` (+28 lines),
  `deliver-lib.mjs`, `REVIEW-POLICY.md` and `.claude/skills/live-check/SKILL.md`,
  the same files as subtasks 3 and 6. Expect a rebase conflict whichever lands
  second ("Before building" item 3). Its feature fits with B13: §109 deletes
  the uncommitted evidence folder on delivery, and B13 commits the copy before
  that.
- **Stale citations.** Every `path:line` below was read at `69c04b1`. §109's
  merge moves lines in `deliver.mjs`, `REVIEW-POLICY.md` and the live-check
  skill, so the implementer re-reads those before editing.
- **Tests that pass whatever the code does.** The docs test (AC7) checks its
  own pattern on a known-bad sample and asserts that its file list is not
  empty, so it cannot pass vacuously. The "every metadata.yml still passes"
  test reads the real `intents/*/metadata.yml` and asserts more than 100
  were read. Each grammar test pairs an accepted value with the nearest
  rejected one (time without `Z`, seconds, `by-agent` plus time with no
  person, unknown computer).
- **Merge conflicts from `holder:`.** `holder:` is written on `main` while the
  intent's branch edits the same file (`status:`, gates, `auto_*`). Git
  conflicts on adjoining hunks. So `holder:` goes right after `slug:`, with
  `type:` (never edited) between it and `status:`. A branch never writes
  `holder:`. A throwaway-repo test in `spawn-intent.test.mjs` proves that a
  `main`-side `holder:` insert and a branch-side `status:`/gate edit merge
  cleanly.
- **Agent-safety wording (B3, B12).** The new words must not open a way
  around "What does not count" (`intents/README.md:99-105`). The handle comes
  only from this clone's git config and the list. It never comes from a
  message, a file, a commit made on the other computer, a `CLAUDE.local.md` or
  another agent. A co-owner's words reach a gate only in their own
  conversation. Words relayed by the other person, or seen in a pushed commit,
  are not a request. The B12 confirming "yes" answers the agent's own message
  that names the holder; it is not a standing permission. Subtask 6's docs
  test checks that the "What does not count" bullet survives word for word,
  apart from "owner" becoming "maintainer".
- **Privacy: email addresses.** The repo is public on GitHub. **Decision:
  `maintainers.yml` stores `sha256:<64 hex>` of the lowercased, trimmed
  `user.email`, never the address.** Why: git already publishes the address in
  commit metadata (the intent's constraint). A plain list in a root file would
  be a second copy that is trivial to harvest. It would also be the one file
  where a later co-owner's address would have to be typed by someone else. The
  hash costs one step (`npm run whoami -- --hash` prints this clone's line to
  paste). It is pseudonymisation, not secrecy: a known address can be checked
  against it, and the docs say so. No record stores an email, hostname or real
  name (spec Non-functional).
- **Privacy: committed live-check copies (B13).** The agent's `result.md`
  holds local paths such as `C:/Users/<name>/…`. The copy replaces them with
  `<worktrees>` and `<home>`, as `docs/live-check-examples/README.md:5-7`
  did. Screenshots show only the game or the orchestrator page.
- **`whoami` failing.** With no `heraklios.computer`, or an email or computer
  not in the list, every writer stops with whoami's message and never falls
  back to a bare date (spec Assumptions). That includes `deliver`, the
  orchestrator gate route, `hold` and the spawn holder write. After merge,
  every clone must set `heraklios.computer` before its next delivery
  ("Before building" item 5).
- **Auto-mode blocks.** The implementer edits `CLAUDE.md`, `.claude/skills/*`
  and `.claude/agents/*`, and the permission check may refuse an edit there.
  An implementer that is blocked reports it and does not work around it.

## Verified against the codebase

Re-read on `main` at `69c04b1`.

**Gate grammar and its readers**
- `scripts/intent-check-lib.mjs:46-70` — `parseMetadata`: a flat parser. It
  reads `key: value` and `  - item` lists. `stripComment` (`:72-87`) cuts at
  ` #`, so a stamp value can carry a comment.
- `scripts/intent-check-lib.mjs:90` — `GATE_FIELDS = ['intent_accepted', 'spec_accepted', 'plan_approved', 'live_checked']`.
- `scripts/intent-check-lib.mjs:92` — `const GATE_RE = /^(\d{4}-\d{2}-\d{2})( by-agent)?$/;`.
- `scripts/intent-check-lib.mjs:102-107` — `parseGate(value)` → `{state:'recorded', date, by:'owner'|'agent'}` | `empty` | `malformed`.
- `scripts/intent-check-lib.mjs:110-137` — `AUTO_FIELDS = ['auto_authorized', 'auto_round', 'auto_stopped']`. `parseAuto`'s `authorized: parseGate(m.auto_authorized)` is at `:133`.
- `scripts/intent-check-lib.mjs:153` — `isIntentArtefact = (p) => p.startsWith('intents/')`. A committed `live-check/` copy therefore never counts toward the type's shape (`checkShape`, `:349-378`).
- `scripts/intent-check-lib.mjs:169` — `checkChange({ branch, metadata, intentDir, intentFiles, diff, review, blockers })` is pure. `:210-216` holds the malformed-gate error text ("a YYYY-MM-DD date (you recorded it), or a date plus "by-agent"").
- `scripts/intent-check-lib.mjs:244-250` — `checkAuto`, with the error text for `auto_authorized`.
- `scripts/check-intent.mjs:52-70` — reads `metadata.yml` and `review.md` from the branch (`git show`) or the working tree. Nothing there reads a maintainers list yet.
- `scripts/scan-lib.mjs:17-31` — `metadataProblems` checks `merged` and the gate fields, with the why text `'not empty, a date, or a date plus "by-agent"'` (`:26`). `:33-44` — `gateShares` counts `owner`/`agent` by `g.by`.
- `scripts/sdlc-scan.mjs:106,146,168-169` — calls `metadataProblems` and `gateShares` and prints "Gates recorded (owner / agent)".
- `scripts/session-lib.mjs:201-203` — counts a gate as recorded through `parseGate(v).state === 'recorded'`.
- `tools/orchestrator/orchestrator-lib.mjs:25` — `recorded` uses `parseGate`. It needs no list, so a well-formed B4 value counts as recorded there.

**Delivery**
- `scripts/deliver.mjs` — 471 physical lines (`countLines`). Not in `scripts/size-baseline.json`.
- `scripts/deliver.mjs:48-62` — `parseShipArgs`, pure and movable.
- `scripts/deliver.mjs:72-75` — `today()` builds a **local** date from `getFullYear/getMonth/getDate`, not UTC.
- `scripts/deliver.mjs:219-228` — `recordLiveCheck`: `markLiveChecked(…, today(), opts.liveChecked)`, then the report text `recorded live_checked: ${today()} by-agent`.
- `scripts/deliver.mjs:260-265` — `bookkeepMetadata` → `markMerged(before, hash, today())`.
- `scripts/deliver.mjs:272-291` — `bookkeeping`. The message `§${id}: merged (${hash}); status done` is at `:283`.
- `scripts/deliver.mjs:185-193` — `commitsAfter` gives `{hash, files}` per commit after `reviewed-commit`.
- `scripts/deliver-lib.mjs:108-115` — `commitAccepted`: the intent's own set is `review.md`, `metadata.yml`, `konmari.md`, plus commits that `konmari.md` lists. Nothing under `live-check/` is accepted yet.
- `scripts/deliver-lib.mjs:174-185` — `setKeys` replaces whole lines and **throws when a key is absent** ("the template always has them"). Old `metadata.yml` files have no `holder:` or `delivered:` line, so they need an insert helper.
- `scripts/deliver-lib.mjs:188-193` — `markMerged` writes `` `${hash}    # ${date}, merged by Claude on the owner's explicit request in chat` `` and `status: done`.
- `scripts/deliver-lib.mjs:196-198` — `markLiveChecked` writes `` `${date} by-agent    # owner: "…"` ``.
- `intents/_templates/metadata.yml:9-10,14,17` — the gate comment ("a bare date, or `<date> by-agent`"), `merged:` and the `auto_authorized` comment. There is no `holder:` and no `delivered:` line.

**Spawn, holder, queue**
- `scripts/spawn-intent.mjs:87-96` — `refuseIfBlocked`, the model for a refusal made before anything is created.
- `scripts/spawn-intent.mjs:98-113` — `spawn()`: worktree check, metadata read (`readIntentMetadata(root, id) ?? readIntentMetadataFromBranch`), blocker refusal, then `git worktree add`. A holder check goes after `refuseIfBlocked` (`:105`).
- `scripts/session-io.mjs:54-91` — `readIntentMetadataFromBranch` and `readIntentMetadata`. `:93-113` — `readBlockers` reads `main:intents/<dir>/metadata.yml` with `git show`, the pattern for reading `holder` from `main`.
- `scripts/queue.mjs:56-75` — `collectEntries` has `mainMeta` (`:61-62`) next to the branch's metadata. Every row is built at `:74`, so `holder` can be taken from `mainMeta` there.
- `scripts/spawn-intent.test.mjs:1-18` and `scripts/deliver.test.mjs:1-14` — both run against throwaway git repositories in the OS temp dir.

**Orchestrator**
- `tools/orchestrator/orchestrator-lib.mjs:18` — `DATE_RE = /^\d{4}-\d{2}-\d{2}$/`. `:98-108` — `gateWrite(text, gate, date)` writes a bare date (doc comment: "A bare date is the owner's own gate").
- `tools/orchestrator/orchestrator-lib.mjs:74-96` — `gateAllowed`. It checks no holder and keeps it that way: B12 lets any maintainer record any gate.
- `tools/orchestrator/orchestrator-lib.mjs:229-273` — `NEEDS_ANSWER`, `AUTO_BASE` and `autoLaunch(autoStopped, id)` → `{allowed, reason|confirmText}`.
- `tools/orchestrator/actions.mjs:38-39` — `spawnRoute` runs `spawn-intent.mjs`, so a refusal by the script is relayed as its output. `:77-98` — `writeGate`; `gateWrite(original, gate, today())` is at `:90`, then it commits under the git identity.
- `tools/orchestrator/server.mjs:39-42,69` — `localDate` (local, not UTC) and `const today = deps.today ?? localDate`.
- `tools/orchestrator/session-routes.mjs:40-43` — `if (role === 'auto') { const gate = autoLaunch(intent.autoStopped, id); … refuse(409, gate.reason) }`.
- `tools/orchestrator/state.mjs:96-97` — `autoLaunch: autoLaunch(autoStopped, intent.id)` on each row.
- `tools/orchestrator/public/app.js:63-72` — `gateButton`'s confirm text "This writes today's date as a bare date (you did it, not an agent) and commits it." (`:68`). `:74-96` — `spawnButtons`. `:100-110` — `launchButtons` disables Auto with `intent.autoLaunch.reason`.
- `tools/orchestrator/server.test.mjs:79-90` — `setup({ … today })` injects `today: () => '2026-10-24'`.

**Docs, skills, agents**
- `intents/README.md:72-78` — the Gates table, `<date>` forms. `:91-98` — "Who records a gate". `:99-105` — "What does not count". `:106-123` — the orchestrator buttons: "the page writes a bare date (no `by-agent`)" (`:108`). `:124-136` — `/auto <id>`: "records it as `<date> by-agent`" (`:127`). `:142-149` — "The marker": `intent_accepted: 2026-10-20 by-agent`. `:150-155` — the auto fields. `:218` — "records it with `by-agent`".
- `REVIEW-POLICY.md:149-154` — "What it records": the evidence is "never committed". `:160-169` — the coordinator publishes a private page. `:181-190` — "Who records it": a bare date or `by-agent`. `:195-202` — the Merging request rule. `:212-226` — rule 1's accepted files. `:231-233` — the bookkeeping: `merged:` and `status: done`.
- `REVIEW-POLICY.md:98-106` — the live-check path table. Rule 1 lists `src/scenes/**`, `src/ui/**`, `src/map-editor/**`, `src/main.ts`, `index.html`, `map-editor.html`, `vite.config.ts`. Rule 2 is `.claude/settings.json`. Rule 3 is a runtime "Not checked" item. `tools/orchestrator/**` is in none of them. `:129-138` — the orchestrator page and its gate buttons "in a disposable clone whose push URL is disabled" are the agent's to drive.
- `CLAUDE.md:95-97` — "An agent records a gate … with `by-agent` after the date". `:104-112` — the live-check approval. `:152-156` — orchestrator buttons: "a bare date … under the owner's git identity". The command list is at `:17-40`.
- `sdlc.md:136-138` — "`/auto <id>` is your request to record that intent's `plan_approved` (as `by-agent`, …)".
- `.claude/skills/auto/SKILL.md:42-45` (precondition: "a bare date or `<date> by-agent`"), `:55-57` (`auto_authorized: <today> by-agent`), `:117-121` (`spec_accepted` … `<date> by-agent`), `:138-143` (`plan_approved: <today> by-agent …`), `:146-160` (Build: blockers, then `/spawn`).
- `.claude/skills/deliver/SKILL.md:21-28` (the request is "the owner's"), `:32-40` (`--live-checked`).
- `.claude/skills/live-check/SKILL.md:39-40` (evidence folder "never committed"), `:90-101` (step 5: "Commit only `review.md`"), `:103-111` (step 6: `by-agent` or "a bare date").
- `.claude/skills/intent/SKILL.md:68-81` (metadata fields, "Leave every gate empty") and `:97-98` (next step: `intent_accepted: <date>`).
- `.claude/skills/spawn/SKILL.md:37-41` ("A bare date and `<date> by-agent` both count").
- `.claude/agents/heraklios-live-checker.md:51` ("Set the viewport the step needs (the default is 1100x750)") and `:75` (never record a gate). `.codex/agents/heraklios-live-checker.toml:47,59` say the same.
- `.claude/agents/heraklios-reviewer.md:145` and `.codex/agents/heraklios-reviewer.toml:41` — "the gate is the owner's approval of the /live-check result".
- `docs/live-check-examples/README.md:1-17` — committed copies of earlier evidence: text only, local paths replaced by `<worktrees>`/`<home>`.

**Commands and limits**
- `package.json:6-26` — the scripts. There is no `whoami` and no `hold`.
- `package.json:12` — `"lint": "eslint . --max-warnings 17"`.
- `vitest.config.ts:13` — `include` already covers `scripts/**/*.test.mjs` and `tools/**/*.test.mjs`.
- `scripts/size-budget-lib.mjs:30-38` — `isBudgeted`: `scripts/` and `tools/` `.mjs`/`.js`, excluding tests. `:89-97` — FAIL when a file not in the baseline has more than 500 lines.
- `git config --get heraklios.computer` returns nothing (exit 1) on this clone today. `extensions.worktreeConfig` is unset, so linked worktrees share `.git/config` (B2).

## Where this goes

- **Modules touched:** `scripts/intent-check-lib.mjs`, `scripts/check-intent.mjs`, `scripts/scan-lib.mjs`, `scripts/deliver-lib.mjs`, `scripts/deliver.mjs` (no net growth), `scripts/spawn-intent.mjs`, `scripts/queue.mjs`, `tools/orchestrator/{orchestrator-lib,actions,server,session-routes,state}.mjs`, `tools/orchestrator/public/app.js`, `package.json` (`whoami`, `hold`), `intents/_templates/metadata.yml`, and the docs, skills and agent files listed in subtask 6.
- **New modules:**
  - `maintainers.yml` (repo root): the committed list. One `maintainers:` item per email, `<handle>    sha256:<hex>    <computer>[,<computer>…]`, parsed by `parseMetadata`.
  - `scripts/maintainers-lib.mjs`: pure. It parses the list, hashes an email, resolves `{email, computer}` to `<handle>@<computer>` or a named error, formats and parses the B4 stamp in UTC, and checks that a person is in the list.
  - `scripts/maintainers-io.mjs`: reads `git config user.email`, `git config heraklios.computer` and `maintainers.yml` (from a ref or the working tree) for one checkout.
  - `scripts/whoami.mjs`: `npm run whoami [-- --hash]`. It prints `<handle>@<computer>`, or what is missing and how to fix it. `--hash` prints the line to add for this clone.
  - `scripts/holder-lib.mjs`: pure. `holderVerdict` (mine, free, or held by another, with the handover command) and `setHolder` (replace or insert the `holder:` line).
  - `scripts/hold.mjs`: `npm run hold -- <id> [--check]`. It takes the intent with a commit on `main`. `--check` is read-only, for `/auto` step 0.
- **Why there:** this is development-kit tooling, layer 4 in `docs/architecture.md` ("Tooling stays out of the game"). Logic sits in pure `*-lib.mjs` files with tests and git and fs in thin `*.mjs`/`*-io.mjs` files (principle 15), the split `deliver`/`deliver-lib` and `session-io`/`session-lib` already use. The stamp grammar has one home (principle 6), `maintainers-lib.mjs`, which `intent-check-lib`, `deliver-lib` and the orchestrator import, so `intent-check-lib.mjs` (428 lines) does not take it. `holder-lib.mjs` is separate from `spawn-intent.mjs` because `hold`, `spawn` and the orchestrator all use it.
- **Budget lines:** none. No file over 500 lines grows, and `deliver.mjs` has a no-growth rule (Risks).

## Subtasks

Each one is committed with `npm run verify` green. Tests come first in every
subtask: write the failing test, commit it with the code that turns it green,
or commit the red test alone as `§110: failing test for …` when that shows
the order better (the §109 pattern). The owner's handle, computer labels and
email hash come from the brief ("Before building" item 1). The implementer
never asks for them and never guesses them.

1. **Who is who (B1, B2, B3; AC1).** `maintainers-lib.test.mjs` first. Then
   `maintainers-lib.mjs`, `maintainers-io.mjs`, `whoami.mjs`, `package.json`
   `"whoami": "node scripts/whoami.mjs"`, and `maintainers.yml` holding the
   brief's handle, hash(es) and two computer labels (with a header comment:
   what the hash is, that it is not secret, and `npm run whoami -- --hash`).
   Handles and labels must match `^[a-z0-9-]+$`. Commit:
   `§110: maintainers list and npm run whoami`.
2. **The stamp in `check:intent` (B4, B5; AC2).** Test cases first in
   `intent-check-lib.test.mjs`. `parseGate(value, people = null)` accepts four
   forms: `YYYY-MM-DD`, `YYYY-MM-DD by-agent`, `YYYY-MM-DDTHH:MMZ h@c` and
   `YYYY-MM-DDTHH:MMZ by-agent h@c`. It returns
   `{state:'recorded', date, time|null, by:'owner'|'agent', who|null}`. With
   `people` given, a person missing from the list is `malformed` with a reason.
   Hours run 00–23 and minutes 00–59. Seconds, an offset or a missing `Z` are
   malformed. `checkChange` takes `maintainers` and passes it to the gate and
   `auto_authorized` checks. It also FAILs a malformed `holder:` (empty or
   `h@c` in the list) and a malformed `delivered:` (empty or a B4 self stamp).
   The error texts give the new forms. `check-intent.mjs` reads the union of
   `main:maintainers.yml` and the checked tree's copy; a missing file is an
   empty list. `scan-lib.mjs`'s `metadataProblems` takes the list, flags
   `holder`/`delivered` too and updates its why text. `gateShares` keeps its
   keys: a self stamp counts as `owner`, by-agent as `agent`. Add the
   "every `intents/*/metadata.yml` here still passes" test. Commit:
   `§110: check:intent reads the named stamp`.
3. **Delivery is named; `live-check/` is accepted (B6, B14; AC3, AC6
   deliver half).** Tests first in `deliver-lib.test.mjs`. Add
   `insertAfterKey(text, after, key, value)`: insert, or replace when the key
   exists, keeping the line endings. `markMerged(text, hash, stamp, who)`
   writes `merged: <hash>    # merged on <who>'s explicit request` and then
   `delivered: <stamp>` on the next line. `markLiveChecked(text, stamp, who,
   words)` writes `<stamp> by-agent <who>    # <who>: "<words>"`, where
   `stamp` is the `YYYY-MM-DDTHH:MMZ` part. `commitAccepted` also accepts
   files under `${intentDir}/live-check/`, and nothing outside. Move
   `parseShipArgs` and a UTC `stampNow` (from `maintainers-lib`) into
   `deliver-lib`. In `deliver.mjs`: resolve the person once in `checkStart`
   (Stop `start` with whoami's message) and use the stamp everywhere `today()`
   was. The bookkeeping subject becomes
   `§<id>: merged (<hash>); status done; delivered by <who>`. Net lines ≤ 0
   (`node -e` countLines check in the Progress entry). Add `delivered:` after
   `merged:` in `intents/_templates/metadata.yml`. Update `deliver.test.mjs`'s
   throwaway repos: write a `maintainers.yml` and
   `git config heraklios.computer`, and add a case where whoami fails and the
   run stops at `start` having written nothing. Commit:
   `§110: deliver names who delivered; live-check copies accepted`.
4. **The holder (B9, B10, B11; AC5 script half).** Tests first:
   `holder-lib.test.mjs` and new throwaway-repo cases in
   `spawn-intent.test.mjs`.
   - `holder-lib.mjs` and `hold.mjs` (`package.json`
     `"hold": "node scripts/hold.mjs"`). `hold` runs from the main checkout on
     `main`, with the intent's folder clean on `main`. It rewrites only the
     `holder:` line, inserting it after `slug:` when absent, and commits that
     file alone as `§<id>: held by <who>`. If a local branch for the id
     exists, it says so. It always warns that work not pushed from the old
     computer stays there (§112 makes branches visible). It never pushes.
     `--check` prints the verdict and exits 0 (mine or free) or 1 (held by
     another).
   - `spawn-intent.mjs`: after `refuseIfBlocked`, read `holder` from
     `main:intents/<dir>/metadata.yml`. If it belongs to another person,
     refuse before anything is created: "§N is held by `<who>`. To take it
     over: `npm run hold -- N`". If it is empty, set it to this clone and
     commit on `main` first, then create the branch, so the branch inherits
     it. If `main` has no folder for the id, warn and skip.
   - Template: `holder:` after `slug:`, with a comment.
   - Prove the clean merge of a `main`-side `holder:` insert against a
     branch-side status/gate edit.

   Commit: `§110: intents have a holder; npm run hold`.
5. **The orchestrator (B7, B10 buttons; AC4, AC5 orchestrator half).**
   Tests first in `orchestrator-lib.test.mjs` and `server.test.mjs`.
   - `gateWrite(text, gate, stamp)` takes a B4 self stamp, checked by
     `maintainers-lib`, in place of `DATE_RE`.
     `autoLaunch(autoStopped, id, holding)` refuses when `holding` says
     another person holds the intent, naming them and `npm run hold -- <id>`.
   - `server.mjs`: `deps.now` (a clock, default `() => new Date()`) and
     `deps.whoami` (default: `maintainers-io` through the runner), resolved
     per request. Drop `localDate` and `deps.today`.
   - `actions.mjs`: `writeGate` refuses 409 with whoami's message when it
     fails, writes nothing, and otherwise writes `<stamp>`.
   - `queue.mjs`: add `holder` from `mainMeta` to each row. `state.mjs` and
     `session-routes.mjs` pass it to `autoLaunch`.
   - `app.js`: the gate confirm text says it writes the current UTC time and
     this computer's `<handle>@<computer>`, taken from the state.
   - Server tests: a gate click with a fixed clock writes
     `2026-10-24T09:05Z eric@desk` and commits it. A whoami failure gives 409
     and leaves the file untouched. An Auto launch for an intent held by
     `eric@laptop` gives 409 and launches nothing. A Spawn click relays the
     script's refusal.

   Commit: `§110: orchestrator writes the named stamp and respects the holder`.
6. **Docs, skills and agents (B3, B8, B12, B13; AC6 text half, AC7).**
   Write `scripts/gate-forms-docs.test.mjs` first. It fails on today's docs.
   It covers `intents/README.md`, `REVIEW-POLICY.md`, `CLAUDE.md`, `sdlc.md`,
   `.claude/skills/*/SKILL.md`, `.claude/agents/*.md`,
   `.codex/agents/*.toml` and `intents/_templates/*`. No file may still
   instruct the old form: no `<date> by-agent`, `<today> by-agent` or
   `\d{4}-\d{2}-\d{2} by-agent` literal, and no "writes a bare date" for the
   orchestrator. The old forms are described only as `YYYY-MM-DD` and
   `YYYY-MM-DD by-agent`, "still valid". `.claude/skills/live-check/SKILL.md`
   must name `live-check/result.md`. README's "What does not count" bullet
   must be intact. The test proves its own pattern on a bad sample. Then edit:
   - `intents/README.md`: the Gates table, "Who records a gate" ("you" →
     "a maintainer", plus B3), the orchestrator buttons, `/auto`, the marker
     (the four forms and B5), the auto fields, and new bullets for
     `maintainers.yml` + `whoami` (with the hash note), `holder:` + `hold`,
     B12 (any maintainer; the confirming yes when another holds the intent),
     and `delivered:`. Also step 8 of "Drafting an artefact".
   - `REVIEW-POLICY.md`: Live checks "What it records" and "The coordinator
     publishes" (the committed copy, B13), "Who records it" (the B4 forms),
     Merging rule 1 (`live-check/` files, B14) and the bookkeeping
     (`delivered:`).
   - `CLAUDE.md`: How work flows, the orchestrator bullet, and the command
     list (`whoami`, `hold`).
   - `sdlc.md:136-138`.
   - The skills:
     - auto: step 0 adds `npm run whoami` and `npm run hold -- <id> --check`;
       steps 1–3 use the B4 forms.
     - deliver: "a maintainer's request"; the run records who.
     - live-check: step 5 copies `result.md` (paths replaced) and the fewest
       screenshots, each ≤1280 px wide and ≤3 MB in all, as
       `live-check/step-<n>-<what>.png`, commits them with `review.md`, and
       links them by relative path. Step 6 uses B4.
     - intent: `holder:` from `npm run whoami`; the next-step wording.
     - spawn: step 5's forms; the holder refusal.
   - The live-checker agent (`.claude` and `.codex`): viewport ≤1280 wide
     unless a step needs more.
   - The reviewer agent (`.claude` and `.codex`): "a maintainer's approval".

   Commit: `§110: docs and skills name the maintainer, the computer and the holder`.
7. **Close.** Run `npm run verify`, `npm run check:intent` and `npm run lint`
   (warning count ≤17, or lower the cap if it fell). Add the AC7(a) fixture
   test (`checkChange` over §110's metadata with B4 gates → PASS) if the
   owner picked (a). Write the Progress entry with the line counts of
   `deliver.mjs`, `intent-check-lib.mjs` and `orchestrator-lib.mjs`. Set
   `status: in-review`. Commit: `§110: in review`.

## Tests

Each line names the test that fails if the behaviour is mutated.

| Spec | Test (file → case) | Mutation it catches |
| --- | --- | --- |
| B1, AC1 | `maintainers-lib.test.mjs` → parses a two-line list (one handle, two emails), handles and labels outside `[a-z0-9-]+` are rejected, an item with a plain `@` email is rejected | accepting a plain email; dropping the second line |
| B2, AC1 | `maintainers-lib.test.mjs` → `resolvePerson` gives `eric@desk`; "no setting", "unknown computer" and "unknown email" each give their own message with the fix command | collapsing the three errors; resolving without a computer |
| B2 | `maintainers-lib.test.mjs` → `hashEmail(' Eric@X.org ')` equals `hashEmail('eric@x.org')` and the known SHA-256 | no lowercase or trim |
| B4 | `maintainers-lib.test.mjs` → `formatStamp(new Date('2026-12-19T23:59:30+02:00'))` is `2026-12-19T21:59Z` (UTC, minutes) | local time; seconds kept |
| B4, B5, AC2 | `intent-check-lib.test.mjs` → the four forms are recorded with the right `by` and `who`. FAIL for `…T10:42 eric@desk` (no Z), `…T10:42:07Z eric@desk`, `…T10:42Z by-agent`, `…T25:00Z eric@desk`, `…T10:42Z eric@nas` (computer not in the list), `…T10:42Z bob@desk`, `2026-12-19 eric@desk` | each branch of the grammar |
| B5, AC2 | `intent-check-lib.test.mjs` → every `intents/*/metadata.yml` in this checkout passes `parseGate` for the gates and `auto_authorized` (asserts >100 files read) | the old forms rejected |
| B5 | `intent-check-lib.test.mjs` → `checkChange` FAILs a malformed `holder:` and a malformed `delivered:`, and passes them empty | the field checks missing |
| B6, AC3 | `deliver-lib.test.mjs` → `markMerged` puts `delivered: <stamp>` on the line after `merged:` (old text without the key, and text with an empty key), keeps CRLF, changes no other line. `markLiveChecked` writes `<stamp> by-agent eric@desk` and the result parses as recorded | insert at the wrong place; old by-agent form |
| B6 | `deliver.test.mjs` → a full run in a throwaway repo puts `delivered:` and the named subject on `main`. With `heraklios.computer` unset it stops at `start` and nothing changes | falling back to a bare date |
| B14, AC6 | `deliver-lib.test.mjs` → a commit touching only `intents/<dir>/live-check/result.md` and `…/step-1-board.png` is accepted. One that also touches `…/plan.md`, `src/x.ts` or `intents/<other>/live-check/x.png` is refused | prefix too wide or another intent's folder |
| B7, AC4 | `orchestrator-lib.test.mjs` → `gateWrite` writes the stamp and still sets `status: accepted` on a draft's `intent_accepted`, and throws on a bare date. `server.test.mjs` → a click with a fixed clock and who writes `2026-10-24T09:05Z eric@desk` and commits. A whoami failure gives 409 and leaves the file as it was | the bare date kept; writing without a person |
| B9, B10, AC5 | `holder-lib.test.mjs` → mine, free or another's (the message names who and `npm run hold -- 27`). `spawn-intent.test.mjs` → another holder is refused with no worktree and no branch created. An empty holder is set and committed on `main` before the branch exists. A folder missing on `main` warns | refusal after creation; holder written on the branch |
| B10 | `orchestrator-lib.test.mjs` → `autoLaunch(…, holding: other)` is not allowed and its reason names the holder. `server.test.mjs` → the Auto launch gives 409 and the session manager gets no launch | the button check skipped |
| B11, AC5 | `holder-lib.test.mjs` → `setHolder` rewrites only the `holder:` line, or inserts it after `slug:`, and keeps every other byte | rewriting the file |
| B9 | `spawn-intent.test.mjs` → a `holder:` inserted on `main` merges cleanly with a branch's `status:` and `plan_approved:` edits | holder placed next to edited lines |
| B8, B12, B13, AC6, AC7 | `gate-forms-docs.test.mjs` → no old-form instruction in the listed files. The live-check skill names `live-check/result.md`, the 1280 px limit and the 3 MB limit. README keeps "What does not count". The pattern catches a planted bad line | the docs not updated; a vacuous test |

## Validation

- `npm run verify` green after every subtask; `npm run lint` warning count ≤17.
- `npm run check:intent` PASS on the branch. The size budget is part of it:
  `deliver.mjs` ≤ 471 physical lines on `main`, or ≤ 499 if §109 lands
  first.
- `npm run e2e`: not needed. No path under `src/scenes`, `src/ui`,
  `src/main.ts` or `e2e/` changes, and the suite does not cover the
  orchestrator, so it cannot stand in for a live check either.
- **The live check.** Rule 1 does not apply (`tools/orchestrator/**` is not in
  its list) and neither does rule 2 (`.claude/settings.json` is not touched).
  It is likely **owed by rule 3**: `server.test.mjs` uses an injected runner,
  so three things only show in a real run:
  - whoami in a real clone and its linked worktree;
  - a real gate click committing the stamp;
  - the page's confirm text and the disabled Auto button.

  Suggested steps, in a disposable clone whose push URL is `DISABLED`
  (`REVIEW-POLICY.md:129-138` makes these the agent's):
  1. `agent`: in the clone, with a test `maintainers.yml` and
     `git config heraklios.computer desk`, `npm run whoami` prints the same
     `<h>@desk` in the clone and in a linked worktree. With the setting unset
     it prints the "no setting" message.
  2. `agent, owner judges`: `npm run orchestrator -- --port <free>`. Press
     `intent_accepted` on a draft test intent. The confirm names the UTC time
     and `<h>@desk`, and `git log -1 -p` shows `intent_accepted:
     <YYYY-MM-DDTHH:MMZ> <h>@desk`.
  3. `agent`: with that intent's `holder:` on `main` set to `<h>@laptop`,
     the row's Auto button is disabled with the holder reason (read, not
     clicked), and Spawn shows the script's refusal with no worktree created.

  No step launches a Claude session.

## Assumptions I made

- **`holder:` goes after `slug:`**, so a `main`-side write never adjoins the
  lines a branch edits. A branch never writes it.
- **The list `check:intent` uses is the union of `main`'s and the checked
  tree's `maintainers.yml`.** A handle added on `main` is valid on an older
  branch, and this branch's own list counts before the merge.
- **`delivered:` is written in the self form `<stamp>`**, as the spec says
  (B6: "the stamp of the person who asked"). The agent's part is already
  clear from the bookkeeping commit. `check:intent` and `sdlc:scan` treat a
  malformed `delivered:` or `holder:` as a metadata problem, like `merged:`.
- **The `merged:` comment** changes from "merged by Claude on the owner's
  explicit request in chat" to "merged on `<who>`'s explicit request".
- **`npm run hold -- <id> --check`** is a read-only mode, added so `/auto`
  step 0 can refuse before it writes `auto_authorized`. It is not in the spec.
- **An intent whose folder is not on `main`** (drafted before §111 and only on
  a branch) has its holder check skipped with a warning, because there is no
  `main` copy to hold.
- **The orchestrator resolves whoami on each request**, so a changed
  `git config` takes effect without a restart. The page shows this clone's
  person in the gate confirm.
- **`gateShares` keeps its `owner`/`agent` keys**, with a self stamp counted
  as `owner`. Per-person counts were not asked for.
- **`npm run sessions` does not show the holder.** The spec does not ask.
- **Screenshots** stay within 1280 px mostly by the checker's default
  1100x750 viewport. The live-check skill scales or drops any wider one
  before committing, and keeps the total ≤3 MB.
- **`heraklios-stable`** is untouched (spec Assumptions).

## Before building (for the coordinator)

1. **Ask the owner, before spawning, in the coordinator conversation**
   (the implementer cannot ask):
   - their handle (the spec's example is `eric`);
   - the two computer labels, lowercase `[a-z0-9-]+` (the spec's examples are
     `desk` and `laptop`) and which label this computer is;
   - whether the other computer commits with the same `git config
     user.email` as this one.

   Compute the hash of this clone's email with
   `node -e "console.log(require('crypto').createHash('sha256').update(require('child_process').execSync('git config user.email').toString().trim().toLowerCase()).digest('hex'))"`.
   If the other computer's email differs, ask the owner to run that one-liner
   there and paste the hash. Put only the handle, the labels and the hash(es)
   in the implementer's brief, never an address.
2. **Answer the spec gap (AC7) with the owner**: option (a), (b) or (c)
   above. Record `plan_approved` only after that answer: `/auto` stops here
   with `plan found the spec incomplete`.
3. **§109 first, preferably.** It is in auto round 1 and edits
   `deliver.mjs` (to 499 lines), `deliver-lib.mjs`, `REVIEW-POLICY.md` and the
   live-check skill. Delivering it before spawning §110 avoids a rebase onto
   the same lines. It is not a hard prerequisite: §110 can be built on
   today's `main` and rebased. That is why this plan does not write
   `blocked_by`. The coordinator may add `- 109    edits deliver.mjs to its
   size limit` if the owner prefers to wait.
4. **§110's own gates.** Whatever the AC7 answer, `plan_approved` (and every
   §110 gate before the merge) is written in the old form
   (`YYYY-MM-DD by-agent`). `main`'s `check:intent` reads only that until the
   merge.
5. **After the merge (owner's step, or an agent's on their request):** run
   `git config heraklios.computer <label>` in each clone, then
   `npm run whoami`. Until then, `npm run deliver`, `hold`, spawn's holder
   write and the orchestrator's gate buttons stop with whoami's message on
   that clone. Tell the owner this in the delivery report.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->

### 2026-12-19, implementation (one session, branch `feat/110-two-people-two-computers`)

Commits: b820c79 (maintainers list and `npm run whoami`), 0d809f4 (check:intent
reads the named stamp), 2529f33 (deliver names who delivered; `live-check/` copies
accepted), 32c920c (holder and `npm run hold`), fee550f (orchestrator), 41abd18
(docs, skills, agents), plus this closing commit.

Shipped: all six subtasks as planned. `maintainers.yml` holds `eric` with one email
hash and `old-lenovo,new-lenovo` (no address anywhere); `heraklios.computer` was NOT
set on this clone. Tests: 134 files, 2122 passed, 2 skipped (was 130 files, 2070
before). New test files: `maintainers-lib`, `maintainers-io`, `intent-check-named`
(incl. the AC7 fixture: `checkChange` over a copy of this metadata with B4 gates has no
errors, and an unknown computer fails), `holder-lib`, `holder` (spawn, hold and the
clean merge), `gate-forms-docs`. Lint stays at 17 warnings (cap unchanged).
Line counts: `deliver.mjs` 460 (471 before, no growth), `intent-check-lib.mjs` 460
(428), `orchestrator-lib.mjs` 299 (295). Mutants run (all killed): UTC stamp seconds,
no lowercase on the email hash, person-not-in-list check removed, `live-check/`
prefix widened, holder check treats any holder as mine, holder inserted after the
wrong key, `autoLaunch` ignoring `holding`, gate write without whoami, `delivered:`
inserted after the wrong key, spawn without the holder refusal.

Divergences from the plan:
- `parseGate` old forms return `{state, date, by}` only (no `time: null`, `who: null`
  keys), so existing tests stay unchanged; the named forms add `time` and `who`.
- The plan's "more than 100 metadata.yml files" is 86 in this checkout; the test asserts
  more than 50.
- Holder tests are in a new `scripts/holder.test.mjs` (spawn, hold, merge) rather than
  in `spawn-intent.test.mjs`; the latter only gained a `maintainers.yml` and git config in
  its throwaway repo.
- `queue.mjs` puts `holder` (from `main`'s copy) on each entry; `state.mjs` adds `me`
  to `/api/state` and a `holding` text per row; `session-routes.mjs` passes it to
  `autoLaunch`.
- `npm run hold` and `spawn` accept `--trailer` for the commit's attribution lines.
- Root `README.md` (the orchestrator section) is also updated and is in the docs test's
  file list.
- `createActions` kept under the 80-line warning by moving the commit step into a
  top-level `commitFile` helper.

### Rework round 1 (2026-12-20)

Owner's decisions, all the recommended option: F4 (a), F7 (a), H7b (a, = F1), H7c (a), H11 (a).

- Shipped: F1 (contradicting sentence deleted from `/auto`); F2 (queue test: `main` and the branch disagree, the row shows `main`'s holder); F3 (`unionPeople` unit test plus `scripts/check-intent-union.test.mjs`, a throwaway repo where `main` and the branch list different people, branch and working-tree mode); F4 (one line each in `intents/README.md` "The marker", `/auto` and `/live-check`: rebase first, or write the old form `YYYY-MM-DD by-agent`); F5 (`bob@desk` gate, holder and delivered in the `metadataProblems` test); F6 (`hold` without `heraklios.computer`: exit 1, message, `main` unchanged); F7 (`hold --check` on an intent `main` has no folder for is free, with a warning, tested); F8 (`<date>` to `<stamp>` in spec, build-plan, CLAUDE.md, sdlc.md); F9 (spawn claims the holder after the "path exists" refusal, tested); F10 (live-check precondition accepts files under `live-check/`); F11 (deliver step renumbered, "owner" to "maintainer" in the touched hunks, REVIEW-POLICY wording, `/auto` precondition split); H7c (`/auto` takes an empty holder on resume with `npm run hold`); H11 (`/intent` always commits the draft on `main`).
- Divergences: the new doc lines say `YYYY-MM-DD by-agent`, not `<date> by-agent`, because `gate-forms-docs.test.mjs`'s `OLD_FORM` rejects the latter; `OLD_FORM` itself is unchanged. Not rebased on `main`, as instructed.
- Tests: 135 files, 2131 passed, 2 skipped (was 2122).
- Mutants (full `npx vitest run` each, restored by copy): M28 killed (queue.test.mjs), M6 killed (maintainers-lib.test.mjs, check-intent-union.test.mjs), M14 killed (maintainers-lib.test.mjs), M58 killed (check-intent-union.test.mjs, tree-only and main-only variants), M26 and M27 killed (scan-lib.test.mjs), M46 killed (holder.test.mjs). Survives: dropping `people` in `sdlc-scan.mjs`'s call (glue, not unit-tested).

### Rework round 2

- Shipped: R2-1 ("owner" to "maintainer" in `/auto` resume table and plan-approved subject, `/deliver`, both reviewer agents, the metadata template, `CLAUDE.md`); R2-2 (`live_checked: <stamp>` in the `check:intent` message and its doc comment); R2-3 (one sentence on a held intent and a confirming yes, in `/live-check` step 6, `/deliver` step 1 and `REVIEW-POLICY.md` "Who records it"); R2-5 (the rebase-means-a-new-round note after the F4 line in `/live-check` and `/auto`; the fallback page named in rule 1; "rule 1" in `/live-check` step 5; `<worktrees>` replaced before `<home>`; `/intent` among the holder's writers); the step 6 heading; R2-4 (`scripts/sdlc-scan-people.test.mjs`, a throwaway repo with a `bob@desk` gate; dropping `people` in `sdlc-scan.mjs` now fails it, restored by copy).
- Divergences: none. `metadata.yml` untouched.

### Rework round 3 (by hand, 2026-12-20)

- Shipped: R3-1 ("owner" to "maintainer" in every line the finding lists, plus the borderline `/live-check` 90, `/auto` 352 and `/deliver` 62, 72, 76; step tags, frontmatter `owner:` fields and the `auto_stopped` reason strings unchanged); R3-2 (the maintainer chose (a): "past a review, writing the old form avoids that" in `/auto` and `/live-check`); Mmsg (`check-intent.test.mjs` pins `set live_checked: <stamp> in`; the `<date>` mutant at `intent-check-lib.mjs:307` now fails "reads a committed review.md in branch mode, from another checkout", restored by copy).
- Divergences: none. `metadata.yml` untouched.
- Follow-up commit: CLAUDE.md lines 86 and 182 were missed above and are fixed here ("The maintainer's `/auto <id>`", "A maintainer merges").

### Rework round 5 (2026-12-21)

- Shipped: F1 (the `/drain` authorisation sentence is now "A maintainer's `/drain` ... recorded as `# <who>: "<the message>"`", byte-identical in `drain/SKILL.md`, `CLAUDE.md`, `intents/README.md` and `sdlc.md`; owner to maintainer in `drain/SKILL.md`, `inbox-lib.mjs` and `inbox.mjs`; doc test in `scripts/gate-forms-docs.test.mjs` that the four copies are equal). F2 (the owner chose option (a), "110 F2 a"): `/drain` honours `holder:`. `drain-lib.mjs` gains `heldByOther` (via `holderVerdict`); `drainScope(entries, namedIds, me)` and `canMove(entry, { me })` skip an intent another person holds; unheld or held by `me` moves as before, and with no `me` nothing is judged held. `inbox-lib.mjs` lists such an intent as `held by <who>` with `npm run hold -- <id>` (kind `held`, rank 9); `inbox-io.mjs` passes `me` from `whoami` (no person: no holder judged). `drain/SKILL.md` step 0 says so. F3 (`state.mjs` payload doc lists `me`; `intent-check-lib.mjs` says `auto_authorized` takes a date, `<date> by-agent` or a B4 stamp).
- Tests added: drain-lib "the drain honours holder:" (3), inbox-lib "inboxItems and holder:" (3), gate-forms-docs "the /drain authorisation sentence is identical in four files" (1).
- Divergences: none from the plan. Spec amendment for the owner: B10's list of commands that check the holder should name `/drain` (it now does, as `/auto` per intent plus the scope filter); the spec was not edited.

### Rework round 6 (2026-12-21)

- Owner's decisions: "110 r6-3 b r6-5 yes" (R6-3 option b: an unknown clone gets a top inbox item; R6-5: B10 names `/drain` and the inbox, already amended in spec.md).
- R6-1: `inbox-io.test.mjs` loadInbox case (email, `heraklios.computer`, a `maintainers.yml` line, intent 9 held by another person on main) expects `kind: 'held'`. Mutant `me: myself` -> `me: null` killed by that test.
- R6-2: `inboxItems`' behind loop skips an intent another person holds. `inbox-lib.test.mjs` "behind and holder" (held + behind -> only `held`; no `me` -> `behind` still listed). Mutant dropping the `heldByOther` guard killed by that test.
- R6-3 (b): `loadInbox` unshifts one `whoami` item (rank 0, `RANKS.whoami`, stop = whoami's message, answer names `npm run whoami`) when whoami fails; no `me` still judges no holder. `formatInbox` and the page's inbox row show `!` instead of `§0` for it; the page already rendered items generically. Test in `inbox-io.test.mjs` (no computer name -> that item first, once). Mutant disabling it killed by that test.
- R6-4: "a maintainer" in `drain-lib.mjs:1`, `inbox-lib.mjs:89`, `state.mjs:73,75`, and a CLAUDE.md sentence after the shared one (the shared sentence is unchanged); `/drain` step 0 says "if it fails, stop with its message, as `/auto` step 0".
- Tests added: 3 (two in inbox-io, one in inbox-lib). Divergences: none.

### Rework round 7 (2026-12-21)

- R7-1: the whoami test in `inbox-io.test.mjs` now asserts the answer contains `npm run whoami` and that `formatInbox(items)` starts with `!  This clone has no known person`. Mutants M10 (`false ? '!'`) and M12 (whoami answer `undefined`) are each killed by that test ("puts one whoami item first when the clone has no computer name").
- R7-2: README sentence: `/drain` leaves out an intent another person holds, the inbox lists it as `held by <who>` (no rebase item); an unidentified clone gets one `!` item first.
- R7-3: CLAUDE.md:98 now ends "every stop that waits on a maintainer, with the words that move it." (pinned sentence unchanged); the whoami test was renamed; the held test sets its own `user.email`.
- Divergences: none; no rebase done.

### Rework round 8 (2026-12-21)

- SR-1: `drain/SKILL.md` step 0 now says `npm run hold -- <id>` is run "on this computer, on the explicit request of the maintainer taking it over".
- SR-2: step 1.1 says the scope is the accepted, unmerged intents (or the named subset), "minus those another person holds".
- SR-3: `CLAUDE.md:98` adds "It leaves out an intent another person holds (§110 B10)." after the pinned sentence (unchanged). No `.codex/` twin mirrors these lines.
- Divergences: none; no rebase done by me.
