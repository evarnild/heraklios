<!-- generated-by: heraklios/review@0.3.0 -->
# §110 review, round 9: two co-owners; each person, gate and delivery is named, and each intent has a holder

verdict: escalate
tier: reviewed
reviewed-commit: f3883cc
round: 9
sampled: no
run: by-hand
live-check: owed
diff-read: not-needed

- SR-1, SR-2 and SR-3 are resolved as worded, in f3883cc. It is a docs-only change: 3 files, +11/−4.
- The pinned `/drain` sentence is unchanged in all four copies (`gate-forms-docs.test.mjs`, 6 passed).
- No finding needs rework or a decision. The verdict is `escalate` because the tier is Reviewed, and `diff-read: not-needed`.
- The branch merges cleanly into `main` dcc6e1a (`merge-tree` exits 0). Before the merge, the live check is owed, and so is the owner's approval.

## The change

`git diff ec5e97d f3883cc`:
- **SR-1:** `.claude/skills/drain/SKILL.md:50-51`. `npm run hold -- <id>` is now "run on this computer, on the explicit request of the maintainer taking it over".
- **SR-2:** `drain/SKILL.md:57-59`. The scope is now "…(or the named subset), minus those another person holds."
- **SR-3:** `CLAUDE.md:98` gets "It leaves out an intent another person holds (§110 B10).", after the pinned sentence and outside it.
- `plan.md` gets a Progress entry, "Rework round 8".

## Read before approving

1. `drain/SKILL.md:50-51`, step 0's hold wording. It agrees with B11 and with `holderVerdict` (`holder-lib.mjs:22`). *Second reading: agrees.*
2. `drain/SKILL.md:57-59`, step 1.1's scope. It matches `drainScope` (`drain-lib.mjs:43`, `inScope && !heldByOther`) and B10. *Second reading: agrees.*
3. `CLAUDE.md:98`, the new sentence. It sits outside the pinned regex, and the test passes. *Second reading: agrees.*
4. `.claude/skills/live-check/SKILL.md:43`, the rebase resolution. It keeps §110's "step 5 commits a copy" and §121's `-coord` sibling. *Second reading: agrees.* It is consistent with steps 2 and 5.
5. `.claude/skills/deliver/SKILL.md:74-76`, the rebase resolution. It keeps §121's pair of folder names and §110's "maintainer". *Second reading: agrees.* It is consistent with `liveCheckFolders` and `removeEvidence`.
   - Optional wording: the sentence sits in the "Left for you" bullet, so "The same step" can read as conditional, but the cleanup step always deletes the folders.
   - This is older than §110 (§121's placement), so it is not a finding here.

The second reading of the round-7 hunks (1-5 of round 8) agreed, with the objections fixed in this round. Together the two readings cover every hunk of §110's rework since round 5.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Diff against the spec (B10, B11), Progress and round 8 | pass |
| 2 | Tests prove the rule | n/a: docs only. The four-copy test guards the sentence |
| 3 | Numbers in prose | pass: 2112 → 2114 lines (step 1.1's line now differs from `main`) |
| 4 | Boundary | pass |
| 5 | Docs | pass: no `.codex/` twin of the drain skill |
| 6 | `main` and push | pass: on no remote; `origin/main` = `main` = dcc6e1a |
| — | Merge with `main` | pass: merge-tree clean |

## Type check

```
type-check: FAIL (intent 110, feature)
  error: A live check is owed and not recorded. Do the steps in intents/110-two-people-two-computers/review.md → ## Live check, then set live_checked: <stamp> in intents/110-two-people-two-computers/metadata.yml.
  note:  67 file(s), 2114 line(s) changed outside intents/.
```

## Findings

None needing rework or a decision.

- **INFO, older than §110:** step 1.1's "exactly" also leaves out abandoned and deferred intents (`inScope`'s `isStopped`, from §115).
- **INFO, KonMari:** `konmari.md` covers the rounds up to 3. Rounds 4-8 added code in `drain-lib`, `inbox-lib` and `inbox-io`, and KonMari has not covered it. §110 is out of `/auto` rounds, so a second KonMari pass is the owner's choice (`/konmari 110`). It is not a gate.

## Mutants

None run: no `scripts/` or `tools/` line changed since round 8, where M7, M10 and M12 were killed.

## Not checked

- e2e: not called for.
- `app.js:156` in a browser: the live check.

## Live check

**Owed.** Round 7's setup and steps 1-6, unchanged, at this commit, in a disposable clone (see `# Round 7 (history)` → `### Live check`). Steps 2 and 4 are "agent, owner judges"; the rest are "agent".


### Result (round 9)

result: pass, owner judges steps 2 and 4
page: https://claude.ai/artifact/MoGi4hdpfhTyvXCGK2RCjA (private)
checker: fresh `heraklios-live-checker` at d9acf23, in a disposable clone (push disabled); evidence `../heraklios-wt/live-checks/110-r9/`

| Step | Tag | Result |
| --- | --- | --- |
| Setup | agent | pass. A draft probe §992 was added for step 4, because §990 had no gate left to click |
| 1 | agent | pass: `tester@desk`, in the clone and in a linked worktree. With the computer unset, the no-computer-name message, exit 1 |
| 2 | agent, owner judges | pass. The confirm names `tester@desk` but shows no actual time. The commit holds only `status: accepted` and `intent_accepted: 2026-12-21T13:01Z tester@desk`. The page's first refresh still showed a draft |
| 3 | agent | pass: the held-by row, and Auto disabled with the hold command. `spawn` is refused with exit 1, and nothing is made. The Spawn button's refusal comes back as HTTP 200, and the button stays enabled |
| 4 | agent, owner judges | pass. The confirm says "(not set up: it will refuse)", and the gate gives 409 with nothing changed. All Auto buttons are disabled. One `!` row comes first, also in `inbox` and `sessions`. Noted: Spawn stays enabled, and the message's example is always "e.g. new-lenovo" |
| 5 | agent | pass: no banner and no `!` row. §991 is `held by tester@laptop` / `npm run hold -- 991`, ranked last |
| 6 | agent | pass: holders `tester@laptop` and `null`. §991 is held with no rebase item, and `"kind": "held"` |

**Coordinator, re-run:** steps 1 and 6, in the checker's clone, writing to `live-checks/110-r9-coord/`. The results are the same. Port 5210 is free.

## Verified myself vs. taken on trust

**The reviewer (round 9) verified**, at f3883cc:
- verify: 150 files, 2325 passed and 2 skipped, lint 0 errors and 17 warnings.
- check:intent: only the live check is owed, with 67 files and 2114 lines.
- The four-copy test: 6 passed.
- The full diff, read against B10, B11, `holderVerdict` and `drainScope`.
- Hunks 4-5 against `main`.
- merge-tree: clean. No remote branch.

**Coordinator, re-run:**
- `npm run check:intent` at f3883cc: 67 files and 2114 lines, with only the live check owed. This matches.
- `vitest run scripts/gate-forms-docs.test.mjs`: 6 passed. This matches.
- The diff, read myself: 3 files, docs and Progress only.
- Not re-run: `npm run verify`, because no code line changed since my post-rebase verify (2325 passed, lint 17). A heavy job also runs on this machine.
- The second reading: a fresh reviewer, given the five hunks, the spec and the plan only.

**Taken on trust:** round 8's mutants, whose lines are unchanged.

---


# Round 8 (history) — §110 review, round 8: two co-owners; each person, gate and delivery is named, and each intent has a holder

verdict: rework
tier: reviewed
reviewed-commit: c700ae3
round: 8
sampled: no
run: by-hand
live-check: owed
diff-read: not-needed

- **The reviewer's verdict was `escalate`.**
  - Round 7 is resolved: R7-1 to R7-3 are done, and M10 and M12 are killed.
  - The rebase onto 31b5585 is faithful: the same 74 files, +3384/−328, and only the two conflict hunks differ.
  - Both resolutions read right, and no finding needs rework.
- **The coordinator's second reading** agrees on every hunk but raised wording objections. An objection is a finding, so this round is **rework** on SR-1 and SR-2, which are mechanical.
- **`main` moved to dcc6e1a during the review** (§120 was merged). `git merge-tree --write-tree main HEAD` exits 0, so no rebase is needed.

### The change

- R7-1: the whoami test asserts the answer words and that `formatInbox` starts with `!  This clone has no known person` (`inbox-io.test.mjs:97-104`).
- R7-2: a README sentence (`README.md:1129-1131`).
- R7-3:
  - the tail of `CLAUDE.md:98` now reads "every stop that waits on a maintainer";
  - the test is renamed;
  - the held test sets its own `user.email`.
- Rebase resolutions:
  - `.claude/skills/live-check/SKILL.md:43`: keeps §110's "step 5 commits a copy" and §121's `-coord` sibling;
  - `.claude/skills/deliver/SKILL.md:74-76`: keeps §121's `<id>-r<n>` and `<id>-r<n>-coord`, and §110's "maintainer".

### Read before approving

1. `scripts/inbox-io.mjs:65-68`: on a failed whoami, one `whoami` item is put first, after sorting. *Second reading: agrees.*
2. `scripts/inbox-lib.mjs:134`, the `behind` loop's `heldByOther` skip. *Second reading: agrees.*
3. `inbox-lib.mjs:146` and `app.js:156`, the `!` marker. *Second reading: agrees.*
4. `.claude/skills/drain/SKILL.md:47`, step 0's whoami stop. *Second reading: agrees, with an objection (SR-1).*
5. `CLAUDE.md:98`, the shared `/drain` sentence and its tail. *Second reading: agrees; one optional LOW (SR-3).*
6. `live-check/SKILL.md:43` and 7. `deliver/SKILL.md:74-76`, the rebase resolutions. *Read by the round-8 reviewer: correct. The second reading of the next round covers them.*

### Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Diff against the spec, the plan and round 7 | pass |
| 2 | Tests prove the rule | pass: M10, M12 and M7 killed |
| 3 | Numbers in prose | pass: 2325 passed (43 come from `main` via the rebase); 2112 lines |
| 4 | Boundary | pass |
| 5 | Docs | SR-1, SR-2 |
| 6 | `main` and push | pass: on no remote |
| — | Rebase fidelity | pass |

### Type check

```
type-check: FAIL (intent 110, feature)
  error: A live check is owed and not recorded. Do the steps in intents/110-two-people-two-computers/review.md → ## Live check, then set live_checked: <stamp> in intents/110-two-people-two-computers/metadata.yml.
  note:  67 file(s), 2112 line(s) changed outside intents/.
```

### Findings

- **SR-1, LOW (second reading).** `.claude/skills/drain/SKILL.md` step 0 says "`npm run hold -- <id>` (run on that person's explicit request)".
  - "That person" refers back to the holder.
  - B11 means the maintainer taking the intent over, on this computer, and `holderVerdict`'s message gets it right.

  **Needs rework:** "(run on this computer, on the explicit request of the maintainer taking it over)".
- **SR-2, LOW (second reading).** `drain/SKILL.md` step 1.1 (`:57-58`) says "The result is exactly the accepted, unmerged intents (or the named subset)", which is no longer exact.

  **Needs rework:** add "minus those another person holds".
- **SR-3, LOW, optional (second reading).** Read alone, `CLAUDE.md`'s shared `/drain` sentence doesn't say that held intents are left out (B10). The skill and the README do say it.

  Worth a look: one sentence after the pinned sentence, outside it, such as "It leaves out an intent another person holds (§110 B10)." Leave the shared sentence unchanged.
- **INFO.** `main` moved to dcc6e1a. `merge-tree` is clean, and `deliver` re-verifies after the merge.

### Mutants

| Mutant | Target | Result | Killing test |
| --- | --- | --- | --- |
| M10 | `inbox-lib.mjs:146`, the `!` marker → `false ? '!'` | killed | inbox-io "loadInbox > puts one whoami item first when the clone has no computer name" |
| M12 | `inbox-lib.mjs:46`, the whoami answer → `return undefined;` | killed | the same test |
| M7 | `inbox-io.mjs:65`, `me: myself` → `me: null` | killed | inbox-io "loadInbox > lists an intent another person holds as held, once this clone is known (§110 R6-1)" |

### Not checked

- The second reading of hunks 6-7: the next round's.
- `app.js:156` in a browser: the live check.
- e2e: not called for.
- Mutants M1-M3, M8, M9 and M11 were not re-run. The rebase left their lines identical.

### Live check

**Owed.** Round 7's setup and steps 1-6 are unchanged (tags: setup, 1, 3, 5 and 6 are agent; 2 and 4 are agent, owner judges). Run them at the reworked commit, in a disposable clone.

### Verified myself vs. taken on trust

**The reviewer (round 8) verified**, at c700ae3:
- verify: 150 files, 2325 passed and 2 skipped, lint 17.
- check:intent: only the live check is owed.
- Rebase fidelity, and the two resolutions.
- §121's diff, checked for wording.
- M10, M12 and M7.
- Each test alone.
- merge-tree against dcc6e1a: clean.

**Coordinator, re-run:**
- `npm run verify` after the rebase: 150 files, 2325 passed and 2 skipped, lint 17. This matches.
- `check:intent`: 67 files and 2112 lines, with only the live check owed. This matches.
- M10 and M12 on the full suite: both **killed**, each by the "puts one whoami item first…" test (1 failed, 2324 passed). This matches. The file was restored by copy, and `git status --short` was clean.
- The second reading: a fresh reviewer, given hunks 1-5, the spec and the plan only.

**Taken on trust:** the mutants not re-run (listed above).

# Round 7 (history) — §110 review, round 7: two co-owners; each person, gate and delivery is named, and each intent has a holder

verdict: rework
tier: reviewed
reviewed-commit: fbbb3c5
round: 7
sampled: no
run: by-hand
live-check: owed
diff-read: not-needed

- **Round 6 is resolved:**
  - R6-1, R6-2 and R6-4 are fixed;
  - R6-3 is built as the owner chose, (b), "110 r6-3 b";
  - R6-5 is recorded in the spec at 3af1038, "r6-5 yes".
- **Three LOW "Needs rework:" items remain:**
  - R7-1: two surviving mutants;
  - R7-2: the README;
  - R7-3: wording and test hygiene.

  Nothing needs a decision.
- **A rebase is needed before delivery.**
  - `git merge-tree --write-tree main HEAD` conflicts in `.claude/skills/deliver/SKILL.md` and `.claude/skills/live-check/SKILL.md`. Both come from §121, one doc hunk each.
  - The branch is 66 behind and 34 ahead.
  - The rebase is the owner's to ask for.

### The change

`git diff 09a06d9..HEAD`, excluding the owner's spec amendment 3af1038: 7bc3e9d and the Progress commit fbbb3c5.

- **R6-1:** a `loadInbox` test with a known clone and intent 9 held by `ana@laptop` (`inbox-io.test.mjs:103-113`).
- **R6-2:** the `behind` loop skips a held-by-other intent (`inbox-lib.mjs:134`), with a test.
- **R6-3 (b):** on a failed whoami, `loadInbox` puts one item first (`inbox-io.mjs:66-67`).
  - The item is `kind: 'whoami'`, `id: 0`, `rank: 0`; its stop is the whoami message, and its answer is `answerWords('whoami', 0)`.
  - `formatInbox` and the page show `!`.
- **R6-4:**
  - "a maintainer" is in `drain-lib.mjs:1`, `inbox-lib.mjs:92` and `state.mjs:73,75`;
  - `CLAUDE.md:98` gets a parenthetical;
  - `drain/SKILL.md:47` stops when whoami fails.

### Read before approving

1. `scripts/inbox-io.mjs:65-68`:
   ```
   const items = inboxItems(entries, { behind, reviewLinks, sessions: sessionRows(root), me: myself });
   // An unknown clone must not look normal (§110 R6-3): one item first, naming what whoami says.
   if (!who.ok) items.unshift({ id: 0, title: 'This clone has no known person', stop: who.error, kind: 'whoami', answer: answerWords('whoami', 0), rank: RANKS.whoami });
   return items;
   ```
   It is added after sorting, so `id: 0` never reaches the sort or `depth()`.
2. `scripts/inbox-lib.mjs:134`: `if (!(row.behind > 0) || !e || !inScope(e) || heldByOther(e, me)) continue;`
3. `inbox-lib.mjs:146` and `tools/orchestrator/public/app.js:156`: `` i.kind === 'whoami' ? '!' : `§${i.id}` ``.
4. `.claude/skills/drain/SKILL.md:47`: "Find `me` with `npm run whoami` (…; if it fails, stop with its message, as `/auto` step 0)". This matches `auto/SKILL.md:42` and the spec's line 172.
5. `CLAUDE.md:98`'s tail after the shared sentence: "(Here "the owner" is a maintainer, any person in `maintainers.yml`.)" The four-copy doc test still passes and still pins the shared sentence.

*Second reading:* deferred until after this rework, because R7-3 rewords hunk 5. It is owed before delivery.

### Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Diff against the spec, the plan and round 6 | resolved; amended B10 matches the code |
| 2 | Tests prove the rule | 6 mutants: 4 killed, 2 survive (R7-1) |
| 3 | Numbers in prose | pass: 2279 → 2282 tests, lint 17 |
| 4 | Boundary | no engine, data or scene change |
| 5 | Docs | R7-2, R7-3 |
| 6 | `main` and push | on no remote; `main` untouched |

### Type check

```
type-check: FAIL (intent 110, feature)
  error: A live check is owed and not recorded. Do the steps in intents/110-two-people-two-computers/review.md → ## Live check, then set live_checked: <stamp> in intents/110-two-people-two-computers/metadata.yml.
  note:  67 file(s), 2105 line(s) changed outside intents/.
```

### Findings

- **R7-1, LOW. Two mutants survive on the new lines.**
  - M10: `inbox-lib.mjs:146`, the `!` marker.
  - M12: `inbox-lib.mjs:46`, the whoami answer words.

  **Needs rework:** in `inbox-io.test.mjs:96-101`, assert `answer: expect.stringContaining('npm run whoami')` and `formatInbox(items).startsWith('!  This clone has no known person')`, or put an equivalent `formatInbox` case in `inbox-lib.test.mjs`. This must kill M10 and M12.
- **R7-2, LOW. The README doesn't describe the new inbox and drain behaviour.** The §110 paragraph (`README.md:1106-1116`) and "Drain and the inbox" (`:1126-1156`) don't mention holding.

  **Needs rework:** one sentence in the existing style. `/drain` leaves out an intent another person holds, and the inbox lists it as `held by <who>` / `npm run hold -- <id>`, with no rebase item. On a clone whoami cannot identify, the inbox puts one `!` item first, with whoami's message.
- **R7-3, LOW. Wording and test hygiene.**
  - `CLAUDE.md:98`: write "every stop that waits on a maintainer" instead of the gloss. It is outside the pinned sentence.
  - The name of `inbox-io.test.mjs:96` ends "and judges no holder", but the test asserts nothing about holders. Rename it, or add the assertion.
  - The test at `:103` relies on the `user.email` that `:96` sets. Make each test set its own.

  **Needs rework:** these three edits.

**`id: 0` is safe wherever inbox items go:**
- `formatInbox` and the "Waiting on you" section of `npm run sessions` show `!`;
- `inbox --json` emits it as is;
- `sessions --json` carries no inbox;
- the orchestrator passes it through, and `app.js` shows `!`;
- `waitingOnOwner`, `findIntent` and `stops-lib` never see inbox items.

`answerWords` is used consistently.

### Mutants

Each was applied with a single-match replace, run on the full suite, and restored by copy. `git status --short` was clean.

| Mutant | Target | Result | Killing test |
| --- | --- | --- | --- |
| M7 | `inbox-io.mjs:65`, `me: myself` → `me: null` | killed | inbox-io "loadInbox > lists an intent another person holds as held, once this clone is known (§110 R6-1)" |
| M8 | `inbox-lib.mjs:134`, drop `\|\| heldByOther(e, me)` | killed | inbox-lib "behind and holder (§110 R6-2) > lists only the held item for an intent another person holds that is also behind" |
| M9 | `inbox-io.mjs:67`, `if (!who.ok)` → `if (false)` | killed | inbox-io "loadInbox > puts one whoami item first when the clone has no computer name, and judges no holder" |
| M11 | `inbox-io.mjs:67`, `unshift` → `push` | killed | the same test |
| **M10** | `inbox-lib.mjs:146`, the `!` marker → `false ? '!'` | **survived** | none (R7-1) |
| **M12** | `inbox-lib.mjs:46`, the whoami answer → `undefined` | **survived** | none (R7-1) |

**The rework must kill:** M10 and M12.

### Not checked

- The second reading of hunks 1-5: deferred, and owed before delivery.
- `app.js:156` in a browser: the live check, step 4.
- e2e: not called for, because no `src/ui`, `src/scenes`, `src/main.ts` or `e2e` path changed.
- The rebase: not attempted. It is the owner's to ask for.

### Live check

**Owed** (the path rule and rule 3). Run it at the reworked and rebased commit, in a disposable clone.

**Setup** [agent]:
- Run `git remote set-url --push origin DISABLED` first.
- Check out the commit as the clone's `main`, then run `npm ci`.
- Set `git config user.email tester@example.com` and `git config heraklios.computer desk`.
- Make `maintainers.yml` read `tester <hash> desk,laptop`, with the hash from `npm run whoami -- --hash`.
- Commit two probe intents on `main`:
  - `990-live-a`: a draft with an empty holder;
  - `991-live-b`: accepted, with `auto_authorized`, `holder: tester@laptop` and `auto_stopped: live check owed`.
- Never touch a real `saves/`. Never launch a Claude session. Never press Auto, Implementer or Review.

**Steps:**
1. **[agent] whoami.**
   - `npm run whoami` prints `tester@desk`, in the clone and in a linked worktree.
   - With `heraklios.computer` unset, it prints the no-computer-name message and exits 1. Restore the setting.
2. **[agent, owner judges] A gate click.**
   - Run `npm run orchestrator -- --port 5210`.
   - On §990, "Record intent_accepted" asks for confirmation naming the UTC time and `tester@desk`.
   - After you accept, `git log -1 -p` shows one commit with `intent_accepted: <YYYY-MM-DDTHH:MMZ> tester@desk` and `status: accepted`.
   - Take screenshots.
3. **[agent] §991, held by someone else.**
   - The row reads "main (held by tester@laptop)".
   - Auto is disabled, with a reason naming `tester@laptop` and `npm run hold -- 991`.
   - Spawn is refused, and no branch, worktree or commit is made.
4. **[agent, owner judges] No computer name (R6-3 b).**
   - Restart only the orchestrator you started, with `heraklios.computer` unset.
   - The gate confirm says "(not set up: it will refuse)". Accepting gives HTTP 409, and HEAD and the tree are unchanged.
   - Every Auto button is disabled.
   - "Waiting on you" lists **first** one `!` row: "This clone has no known person", with whoami's message and its fix words.
   - §991 appears below it with its ordinary `live check owed` stop.
   - `npm run inbox` and `npm run sessions` print the same item first.
   - Take a screenshot.
5. **[agent] The page with §115's panel.**
   - With the computer set back to `desk` and the orchestrator restarted, the page shows no error banner and no `!` row.
   - "Waiting on you" lists §991 as `held by tester@laptop` / `npm run hold -- 991`.
   - The table row shows the held-by text and the disabled Auto.
   - §990 shows its ordinary stop.
   - Take a screenshot.
6. **[agent] The CLI.**
   - `npm run queue -- --json` shows `"holder": "tester@laptop"` for 991 and `null` for 990.
   - `npm run inbox` exits 0, shows §991 as held with no `rebase 991` item, and `--json` gives `"kind": "held"`.
   - `npm run sessions` shows the same item.
   - Stop only the orchestrator you started, and confirm port 5210 is free.

### Verified myself vs. taken on trust

**The reviewer (round 7) verified**, at fbbb3c5:
- `npm run verify`: 148 files, 2282 passed and 2 skipped (2284), lint 0 errors and 17 warnings.
- `check:intent`: the owed live check only, with 67 files and 2105 lines.
- `merge-tree`: 2 conflicts against `main` 31b5585.
- No remote branch.
- The 6 mutants.
- The `id: 0` consumers.
- That `heraklios.computer` is not set globally or system-wide.
- The spec amendment, read against the code.

**Coordinator, re-run:**
- The implementer's numbers (2282 passed, lint 17, `check:intent` failing only on the live check) match the reviewer's.
- The reviewer re-ran the three mutants the implementer claimed killed, as M7, M8 and M9, and they match.
- Not re-run by me: the surviving M10 and M12, because a mutant on a line with no test survives by construction. The rework must kill them, and I will re-run them then.

**Taken on trust:**
- `drainScope` and `canMove`'s holder behaviour (round 6's M1-M3);
- the page in a browser (the live check).

# Round 6 (history) — §110 review, round 6: two co-owners; each person, gate and delivery is named, and each intent has a holder

verdict: rework
tier: reviewed
reviewed-commit: 3dedf58
round: 6
sampled: no
run: by-hand
live-check: owed
diff-read: not-needed

- **Round 5's findings are resolved:** F1, F2 (option (a), owner: "110 F2 a") and F3. `verify` is green, and 7 of 8 mutants are killed.
- **Five LOW findings remain.**
  - **Needs rework:** R6-1, the surviving M6; R6-2, a held intent still gets a rebase item; R6-4, leftover "owner" wording and an unstated whoami stop.
  - **Needs decision:** R6-3, what the inbox shows on an unknown clone; R6-5, the B10 spec amendment.
- **The branch** is 27 behind `main`. `git merge-tree --write-tree main HEAD` is clean.

### The change

`git diff 218e369..3dedf58`: one commit, 14 files (+118/−35).

- **F1.** The `/drain` authorisation sentence now reads "A maintainer's `/drain` … recorded as `# <who>: "<the message>"`". It is identical in `.claude/skills/drain/SKILL.md:27`, `CLAUDE.md:98`, `intents/README.md:178` and `sdlc.md:139`, and a doc test (`gate-forms-docs.test.mjs:69-78`) pins it. The B8 renames are in `drain/SKILL.md`, `inbox-lib.mjs` and `inbox.mjs`.
- **F2 (a).**
  - `drain-lib.mjs:35` adds `heldByOther(entry, me)`, built on `holderVerdict`.
  - `drainScope(entries, namedIds, me)` and `canMove(entry, { me })` skip an intent another person holds.
  - `inbox-lib.mjs:123-124` lists it as `held by <who>` with `npm run hold -- <id>`.
  - `inbox-io.mjs` passes `me` from `whoami`.
  - `drain/SKILL.md:47-52` says so.
- **F3.** The doc comments in `state.mjs:72-73` and `intent-check-lib.mjs:139-140`.

### Read before approving

1. **The four copies of the authorisation sentence** (`drain/SKILL.md:27`, `CLAUDE.md:98`, `intents/README.md:178`, `sdlc.md:139`):
   > A maintainer's `/drain` (or `/drain <id> …`) message is the same request for each intent whose `intent_accepted` is recorded and which is not merged at that message (narrowed to the ids the message names, if any): `auto_authorized` and `plan_approved`, that run only, recorded as `# <who>: "<the message>"`. An intent accepted later needs a new `/drain`.

   The scope is unchanged; only the person's name changed.
   *Second reading:* deferred until after this rework, because R6-4 edits `CLAUDE.md:98` and `drain/SKILL.md:47`.
2. **`drain/SKILL.md:47-52`:**
   > Find `me` with `npm run whoami` … and pass it to `drainScope` and `canMove`. The drain honours `holder:` (§110): an intent another person holds is not in the scope, is never authorised or moved, and the inbox lists it as `held by <who>` with `npm run hold -- <id>` … An unheld intent, or one held by `me`, moves as before.

   It doesn't say what happens when `whoami` fails (R6-4).
   *Second reading:* deferred, as for hunk 1.
3. **`drain/SKILL.md:21-31, 95-127`:** the other "owner" → "maintainer" rewordings. The stop string `escalate, owner reads the diff` and the frontmatter `owner:` are kept on purpose.
4. **`drain-lib.mjs:35`:**
   ```
   export const heldByOther = (entry, me) => Boolean(me) && holderVerdict({ id: entry.id, holder: entry.holder, me }).state === 'other';
   ```
   - `entry.holder` is what `main` records (`queue-io.mjs:58-59`). That is the same source as `/spawn`, `hold` and the orchestrator.
   - The match is on the whole string, so `eric@old-lenovo` against `eric@new-lenovo` is `other` everywhere (`holder-lib.test.mjs:13`).

### Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Diff against the spec, the plan and round 5's findings | F1, F2 (a) and F3 resolved; R6-2, R6-3 and R6-5 |
| 2 | Tests prove the rule | 8 mutants, 7 killed; M6 survives (R6-1) |
| 3 | Numbers in prose | pass |
| 4 | Boundary | no engine, data or scene change |
| 5 | Docs | R6-4 |
| 6 | `main` and push | the branch is on no remote |

### Type check

```
type-check: FAIL (intent 110, feature)
  error: A live check is owed and not recorded. Do the steps in intents/110-two-people-two-computers/review.md → ## Live check, then set live_checked: <stamp> in intents/110-two-people-two-computers/metadata.yml.
  note:  66 file(s), 2055 line(s) changed outside intents/.
```

### Findings

- **R6-1, LOW. `scripts/inbox-io.mjs:65`: `me: myself` → `me: null` survives.**
  - Nothing tests that `npm run inbox`, `npm run sessions` and the panel actually get `me`.
  - **Needs rework:** add a `loadInbox` case to `inbox-io.test.mjs`'s throwaway repo, with an identity, a `maintainers.yml` line and an intent `main` records as held by another person. Expect `kind: 'held'`.
- **R6-2, LOW. `scripts/inbox-lib.mjs:128-132`: the `behind` loop doesn't skip held intents.**
  - An intent another person holds, with a local branch behind `main`, still gets a `rebase <id>` item. That asks this clone to rebase someone else's branch.
  - **Needs rework:** add `|| heldByOther(e, me)` to the skip condition, with an `inbox-lib.test` case (`behind: [{ id, behind: 3 }]` and a foreign holder; only the `held` item is expected).
- **R6-3, LOW. On an unknown clone (whoami fails), the inbox judges nothing held.** `/auto`, `/spawn`, `hold --check` and the orchestrator all refuse in that case.
  - Today `npm run inbox` and the page's panel show another person's intent with its ordinary stop and answer, while the table row on the same page shows the whoami error.
  - No harm follows: every gate recorded from those words needs a whoami stamp, and refuses.
  - **Needs decision:**
    - (a) keep it, since the inbox only reads, and the comment at `inbox-io.mjs:49` already says so;
    - (b) when whoami fails, `loadInbox` adds one top item naming the whoami message.

    The reviewer recommends (a).
- **R6-4, LOW. Two wording gaps.**
  - **Leftover "owner" (B8):** `CLAUDE.md:98`, right after the shared sentence ("every stop that waits on the owner"); `drain-lib.mjs:1`; `inbox-lib.mjs:89`; `state.mjs:73`.
  - **No whoami stop:** `drain/SKILL.md:47` doesn't say to stop when `whoami` fails, although the spec (line 172) says "`whoami` failing makes the skills stop before writing any record".
  - **Needs rework:**
    - reword those four places to "a maintainer";
    - add "If it fails, stop with its message (as `/auto` step 0)" to `drain/SKILL.md:47`.
- **R6-5, LOW. The B10 spec amendment.**
  - B10 lists `/spawn`, `/auto` and the orchestrator, not `/drain`. Progress notes this, but it isn't recorded.
  - **Needs decision:** amend B10 to "`/spawn <id>`, `/auto <id>`, `/drain` (scope and each run) and the orchestrator's Spawn and Auto buttons refuse…". It is a spec edit, so it is the owner's. The reviewer recommends yes, since it records what "110 F2 a" already chose.

### Mutants

Each was run on the full suite, applied with a single-match check, and restored by copy. `git status --short` was clean.

| Mutant | Target | Result | Killing test(s) |
| --- | --- | --- | --- |
| M1 | `heldByOther` always false | killed (4) | drain-lib "the drain honours holder: (§110 F2)" (2); inbox-lib "inboxItems and holder: (§110 F2)" (2) |
| M2 | `drainScope` ignores `me` | killed (2) | drain-lib "skips an intent another person holds…", "moves an unheld intent and one held by me" |
| M3 | `canMove` ignores `me` | killed (1) | drain-lib "skips an intent another person holds: not in scope, never moves" |
| M4 | inbox's `held` branch → `false` | killed (2) | inbox-lib "lists an intent another person holds as held…", "lists an unstopped held intent too…" |
| M5a | `CLAUDE.md:98`, one copy drifts ("that run" → "this run") | killed | gate-forms-docs "the /drain authorisation sentence is identical in four files (§110 F1)" |
| M5b | `sdlc.md:139`, "A maintainer's" → "The owner's" | killed | the same test |
| M5c | `drain/SKILL.md:27`, back to `# owner:` | killed | the same test |
| **M6** | `inbox-io.mjs:65`, `me: myself` → `me: null` | **survived** | none (R6-1) |

**The rework must kill:** M6, and a new mutant on R6-2's guard.

### Not checked

- The page in a browser with a `held` inbox row: the live check, steps 5 and 6.
- e2e: not called for, because no `src/ui`, `src/scenes`, `src/main.ts` or `e2e` path changed.
- The second reading: deferred until after this rework (see `## Read before approving`).

### Live check

**Owed** (the path rule and rule 3). Run it at the reworked commit.

**Setup** [agent], in a disposable clone:
- Run `git remote set-url --push origin DISABLED` first.
- Check out the reworked commit as the clone's `main`, then run `npm ci`.
- Set `git config user.email tester@example.com` and `git config heraklios.computer desk`.
- Make `maintainers.yml` read `tester <hash> desk,laptop`, with the hash from `npm run whoami -- --hash`.
- Commit two probe intents on `main`:
  - `990-live-a`: a draft with an empty holder;
  - `991-live-b`: accepted, with `auto_authorized` set, `holder: tester@laptop` and `auto_stopped: live check owed`.
- Never touch a real `saves/`. Never launch a Claude session. Never press Auto, Implementer or Review.

**Steps:**
1. **[agent] whoami.**
   - `npm run whoami` prints `tester@desk`, in the clone and in a linked worktree.
   - With `heraklios.computer` unset, it prints the no-computer-name message and exits 1. Restore the setting.
2. **[agent, owner judges] A gate click.**
   - Run `npm run orchestrator -- --port 5210`.
   - On §990, "Record intent_accepted" asks for confirmation naming the UTC time and `tester@desk`.
   - After you accept, `git log -1 -p` shows one commit with `intent_accepted: <YYYY-MM-DDTHH:MMZ> tester@desk` and `status: accepted`.
   - Take screenshots.
3. **[agent] §991, held by someone else.**
   - The row reads "main (held by tester@laptop)".
   - Auto is disabled, with a reason naming `tester@laptop` and `npm run hold -- 991`.
   - Spawn is refused, and no branch, worktree or commit is made.
4. **[agent] No computer name.**
   - Restart only the orchestrator you started, with `heraklios.computer` unset.
   - The gate confirm says "(not set up: it will refuse)". Accepting gives HTTP 409, and HEAD and the tree are unchanged.
   - Every Auto button is disabled.
   - Note what "Waiting on you" shows for §991. It depends on R6-3.
5. **[agent] The page with §115's panel.**
   - With the computer set back to `desk` and the orchestrator restarted, the page shows no error banner.
   - "Waiting on you" lists §991 with stop `held by tester@laptop` and the words `npm run hold -- 991`.
   - The table row still shows the held-by text and the disabled Auto.
   - §990 shows its ordinary stop.
   - Take a screenshot of the panel.
6. **[agent] The CLI.**
   - `npm run queue -- --json` shows `"holder": "tester@laptop"` for 991 and `null` for 990.
   - `npm run inbox` exits 0 and prints §991 as `held by tester@laptop` / `npm run hold -- 991`. `--json` gives `"kind": "held"`.
   - `npm run sessions` shows the same item.
   - Stop only the orchestrator you started, and confirm port 5210 is free.

### Verified myself vs. taken on trust

**The reviewer (round 6) verified**, at HEAD 3dedf58:
- `npm run verify`: exit 0, 148 files, 2279 passed and 2 skipped (2281), lint 0 errors and 17 warnings.
- `npm run check:intent`: the owed live check only, with 66 files and 2055 lines.
- `git merge-tree --write-tree main HEAD`: clean. The branch is 27 behind `main`.
- No push.
- The 8 mutants.
- The holder semantics, read in `holder-lib.mjs`, `hold.mjs`, `spawn-intent.mjs:102-117`, `state.mjs:99-106`, `queue-io.mjs:58-60` and `auto/SKILL.md:42-46`.

**Coordinator, re-run:**
- M6 (`inbox-io.mjs:65`, `me: myself` → `me: null`) at 3dedf58: it **survives**, with 2279 passed and 2 skipped (2281). This matches the reviewer. The file was restored by copy, and `git status --short` was clean.
- `npm run verify` and `check:intent` were not re-run here: the reviewer's numbers match the implementer's report (2279 passed, lint 17, the live check only).

**Taken on trust:** how the page renders a `held` row in a browser (the live check).

# Round 5 (history) — §110 review, round 5 (after the rebase): two co-owners; each person, gate and delivery is named, and each intent has a holder

verdict: rework
tier: reviewed
reviewed-commit: 38253c4
round: 5
sampled: no
run: by-hand
live-check: owed
diff-read: not-needed

- **Why this round.**
  - The owner asked "rebase 110". The pre-rebase branch is `backup/110-pre-rebase-2`.
  - The rebase carried the branch past 92 commits of `main`, §115 among them.
  - 38253c4 followed: `/drain` writes `auto_authorized` in the named stamp form.
  - This round is by hand: the `/auto` run used its three rounds.
- **Verdict: `rework`.**
  - The rebase is clean. Every §110 hunk is there, nothing §115 added was undone, `verify` is green, and the mutants on the resolved lines are killed.
  - But side by side, §110's naming model and §115's `/drain` disagree in two places:
    - F1 is mechanical;
    - F2 needs the owner's decision.
- **The live check is owed again.** Round 4's run (f1639f7) predates the rebase, and the orchestrator's state and page changed underneath it.

### The change

`git diff main...HEAD` has 66 files (+2644/−282). The pre-rebase diff (`81e028f...backup/110-pre-rebase-2`) has 65 files (+2641/−281).

61 files have the same `+`/`-` lines in both. The five that differ do so for the expected reasons:

| File | What differs | Assessment |
| --- | --- | --- |
| `scripts/queue.mjs` | §110's hunk is gone, because §115 moved `collectEntries` out | correct |
| `scripts/queue-io.mjs` | It gets §110's holder lines and the `heldBy` import | the same text as the old hunk |
| `tools/orchestrator/state.mjs` | It returns `{ root, me, intents, worktrees, problems, inbox }` | keeps both |
| `CLAUDE.md` | The same lines; one moved, because §115's `/drain` sentence sits between | keeps both |
| `.claude/skills/drain/SKILL.md` | 38253c4: step 2 writes the stamp form | correct for B8; see F1 |

### Read before approving

These are the hunks the coordinator resolved by hand.

1. `scripts/queue-io.mjs:10` and `:58-60`: `import { heldBy } from './holder-lib.mjs';` …
   ```
   // §110: the holder is what main records, never what a branch says.
   const holder = heldBy(mainMeta?.holder);
   ```
   The reviewer agrees.
2. `tools/orchestrator/state.mjs:84`, `:101-106`: `const me = await deps.whoami();` comes after the three-way `Promise.all`, and the return holds both `me` and `inbox`. The reviewer agrees.
3. `tools/orchestrator/orchestrator-lib.mjs:10-11`: both imports are kept. The reviewer agrees.
4. `CLAUDE.md:80-106`: §115's `/drain` text sits inside §110's "maintainer" rewording. The reviewer agrees with it as a merge, but the wording conflicts: F1.
5. `.claude/skills/drain/SKILL.md:53-56` (38253c4): the reviewer agrees. §110's `gate-forms-docs.test.mjs` requires it.

*Second reading:* deferred until after the rework. The verdict is already `rework`, and F1 and F2 change hunk 4.

### Type check

```
type-check: FAIL (intent 110, feature)
  error: A live check is owed and not recorded. Do the steps in intents/110-two-people-two-computers/review.md → ## Live check, then set live_checked: <stamp> in intents/110-two-people-two-computers/metadata.yml.
  note:  60 file(s), 1910 line(s) changed outside intents/.
```

The only error is the owed live check.

### Findings

- **F1, MEDIUM. The four copies of the `/drain` authorisation sentence give the old form.**
  - **Where:** `.claude/skills/drain/SKILL.md:27`, `CLAUDE.md:98`, `intents/README.md:178` and `sdlc.md:139`. They say "The owner's `/drain` … recorded as `# owner: "<the message>"`".
  - **Why it is wrong:** since 38253c4, the skill's own step 2 writes `# <who>: "<the message as written>"`. B8 says the docs "say 'a maintainer' where they say 'the owner' for gates … and give the B4 forms". `/auto` step 1 writes `# <who>:`.
  - `check:intent` does not catch it, because comments are stripped, and `gate-forms-docs` checks only the value form.
  - **Needs rework:** in all four copies, keeping them byte-identical, write "A maintainer's `/drain` … recorded as `# <who>: "<the message>"`".
  - **The same B8 pass:** the other "owner" wordings in `drain/SKILL.md`, `scripts/inbox-lib.mjs:1` and `scripts/inbox.mjs:4`.
  - **Optional:** a doc test that the four copies stay identical.
- **F2, MEDIUM. `/drain` never checks `holder:`.**
  - **What B10 covers:** `/spawn <id>`, `/auto <id>` and the orchestrator's Spawn and Auto buttons. `/drain` came later, with §115.
  - **What `/drain` does:**
    - its step 0 is `/auto` step 0 "without the id", so `npm run hold -- <id> --check` never runs;
    - `canMove` (`scripts/drain-lib.mjs:57-68`) takes no holder and no `me`;
    - `drainScope` covers every accepted, unmerged intent.
  - **The consequence:** a `/drain` on one clone would record `auto_authorized`, then `plan_approved`, for an intent another `<handle>@<computer>` holds. That includes `eric@old-lenovo` against `eric@new-lenovo`.
  - **What limits the damage:** `npm run spawn` still refuses (`spawn-intent.mjs:112-113`), so no worktree is made.
  - **The inbox and the page's "Waiting on you" panel** also list another holder's stops as yours. The panel has no buttons.
  - **Needs decision:**
    - (a) `drainScope` or `canMove` skips an intent another person holds, through `me` and `holderVerdict`, and the inbox lists it as "held by <who>: `npm run hold -- <id>`", with a mutant on the new guard;
    - (b) `/drain` step 0 also runs `hold --check` for each id and reports the ones it skipped;
    - (c) leave it as it is, and record the gap in `spec.md` or as a follow-up intent.
- **F3, LOW. Stale doc comments.**
  - `tools/orchestrator/state.mjs:72` lists the payload without `me`.
  - `scripts/intent-check-lib.mjs:139` doesn't mention the stamp form for `auto_authorized`.
  - **Needs rework:** add `me` and "or a B4 stamp".

### Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Diff against the intent, spec and plan | The rebase kept the content. §115 integration: F1, F2 |
| 2 | Tests prove the rule | 4 mutants, all killed |
| 3 | Numbers in prose | pass |
| 4 | Boundary | no engine, data or scene change |
| 5 | Docs | F1, F3 |
| 6 | `main` and push | nothing pushed; `main` untouched |

### Mutants

| Mutant | Target | Killing test |
| --- | --- | --- |
| Mnull | `queue-io.mjs:59`, `heldBy(mainMeta?.holder)` → `null` | `queue.test.mjs` › "npm run queue and the holder › shows the holder main records, not the one the branch says" |
| M28 (round 3, re-targeted to the moved line) | `queue-io.mjs:59` → `heldBy(picked.metadata.holder)` | the same test |
| Mhold | `state.mjs:102`, `holding` → `null` | `server.test.mjs` › "refuses an Auto launch for an intent another person holds…" and "disables Auto, with whoami's message, when this clone is unknown" |
| Mme | `state.mjs:106`, `me:` dropped | the same two tests |

No other round-3 mutant targets a file whose diff changed in the rebase.

### Not checked

- Whether the page still loads and reads right with §115's panel next to §110's held-by row: the live check.
- e2e: not called for, because no `src/ui`, `src/scenes`, `src/main.ts` or `e2e` path changed.

### Live check

**Owed** (the path rule and rule 3). Run round 3's steps again at the reworked commit, in a disposable clone, with steps 5 and 6 added.

**Setup** [agent], in a disposable clone:
- Run `git remote set-url --push origin DISABLED` first.
- Check out the reworked commit as the clone's `main`, then run `npm ci`.
- Set `git config user.email tester@example.com` and `git config heraklios.computer desk`.
- Make `maintainers.yml` read `tester <hash> desk,laptop`, with the hash from `npm run whoami -- --hash`.
- Commit two probe intents:
  - `990-live-a`: a draft with an empty holder;
  - `991-live-b`: accepted, with `holder: tester@laptop` and `auto_stopped: live check owed`.
- Never touch a real `saves/`. Never launch a Claude session. Never press Auto, Implementer or Review.

**Steps:**
1. **[agent] whoami.**
   - `npm run whoami` prints `tester@desk`, in the clone and in a linked worktree.
   - With `heraklios.computer` unset, it prints the no-computer-name message and exits 1. Restore the setting afterwards.
2. **[agent, owner judges] A gate click.**
   - Run `npm run orchestrator -- --port 5210`.
   - On §990, "Record intent_accepted" asks for confirmation naming the UTC time and `tester@desk`.
   - After you accept, `git log -1 -p` shows one commit with `intent_accepted: <YYYY-MM-DDTHH:MMZ> tester@desk` and `status: accepted`.
   - Take screenshots.
3. **[agent] §991, held by someone else.**
   - The row reads "main (held by tester@laptop)".
   - Auto is disabled, with a reason naming `tester@laptop` and `npm run hold -- 991`.
   - Spawn is refused, and no branch, worktree or commit is made.
4. **[agent] No computer name.**
   - Restart only the orchestrator you started, with `heraklios.computer` unset.
   - The confirm says "(not set up: it will refuse)".
   - Accepting gives HTTP 409, and HEAD and the tree are unchanged.
   - Every Auto button is disabled.
5. **[agent] The page loads with §115's panel.**
   - With the computer set back to `desk`, the page shows no error banner.
   - "Waiting on you" lists §991 with its stop, and so does the table row: the held-by text and the disabled Auto. With F2 (a), the panel shows it as held by `tester@laptop`.
6. **[agent] The CLI.**
   - `npm run queue -- --json` shows `"holder": "tester@laptop"` for 991 and `null` for 990.
   - `npm run inbox` exits 0 and lists 991.
   - Then stop only the orchestrator you started, and confirm port 5210 is free.

### Verified myself vs. taken on trust

**The reviewer (round 5) verified**, at HEAD 38253c4:
- the merge bases (81e028f before, 36894bc now), and the per-file comparison of the `+`/`-` lines in both diffs;
- `npm run verify`: 148 files, 2272 passed and 2 skipped, lint 0 errors and 17 warnings;
- `check:intent`: the owed live check only;
- the four mutants above, each restored by copy;
- that what `/drain` now writes parses with `parseMetadata` and `parseAuto`, and that a stamp with no person is malformed;
- that the branch has no upstream.

**Coordinator, re-run:**
- `npm run verify` at 38253c4: 148 files, 2272 passed and 2 skipped (2274), lint 0 errors and 17 warnings. This matches.
- `npm run check:intent`: the owed live check only, with 60 files and 1910 lines. This matches.
- Mnull: killed (1 failed, 2271 passed) by the `queue.test.mjs` holder test. This matches.
- Mme: killed (2 failed) by the same two `server.test.mjs` tests. This matches.
- Both were restored by copy, and `git status --short` was clean.

**Taken on trust:**
- round 4's live-check result, which this round supersedes;
- the round 1–4 mutants whose target files have identical diffs.

# Round 4 (history) — §110 review: two co-owners; each person, gate and delivery is named, and each intent has a holder

verdict: escalate
tier: reviewed
reviewed-commit: 175a826
round: 4
sampled: no
run: manual
live-check: owed
diff-read: not-needed

- **Tier: Reviewed** (the path table: `REVIEW-POLICY.md`, `CLAUDE.md`, `.claude/skills/**`, `.claude/agents/**`, `.codex/agents/**`).
- **Verdict: `escalate`.** Round 3's findings are resolved and no finding is open. On the Reviewed tier, the maintainer reads this report, including `## Read before approving`, then merges. No diff read is needed.
- **A by-hand round.** `/auto` stopped at round 3 (`out of rounds`), and the maintainer said to take §110 by hand (owner, 2026-12-20: "R3-2 statement of the trade-off, take 110 by hand"). This round reviews only the two rework commits since ff22885: 4f61859 and 175a826.
- **`check:intent`** fails only on the owed live check.

### The change

Since ff22885 (round 3's reviewed commit):

- **4f61859, R3-1:** "the owner" becomes "a maintainer" or "the maintainer('s)" in the lines round 3 listed: `/live-check` 12, 17, 90, 129, 130; `/auto` 3, 20, 22, 25, 29, 129, 147, 219, 235, 293, 304-305, 308, 322, 337, 352; `/deliver` 3, 62, 70, 72, 76, 78; `CLAUDE.md` 82, 84, 88-89, 96, 165; both implementer agents (`.md` 34 and 39, `.toml` 9 and 16).
- **4f61859, R3-2** (the maintainer chose (a)): `/auto:83` and `/live-check:35` now end "; past a review, writing the old form avoids that)".
- **4f61859, Mmsg:** `scripts/check-intent.test.mjs:73` pins `set live_checked: <stamp> in`.
- **175a826:** `CLAUDE.md:86` ("The maintainer's `/auto <id>`") and `:182` ("A maintainer merges"), which 4f61859 missed. It also appends a line to plan.md's Progress section.

### Resolutions

| Round 3 | Resolution | Evidence |
| --- | --- | --- |
| R3-1 "owner" in the listed lines | resolved: every listed line, including the borderline ones | 4f61859 and 175a826; the reviewer's grep at 4f61859 found only 86 and 182 left, and those are fixed in 175a826 |
| R3-2 rebase note | resolved as the maintainer chose: (a), a statement of the trade-off | `/auto:83`, `/live-check:35` |
| Mmsg survives | resolved: killed | coordinator re-run below |

### Read before approving

Round 3's hunks and their second-reading answers still stand. The hunks below are new:

1. **`.claude/skills/auto/SKILL.md:83` and `.claude/skills/live-check/SKILL.md:35`:** "(a rebase since the review means a new review round, `REVIEW-POLICY.md` → "Merging" rule 1; past a review, writing the old form avoids that)". **Second reading: agrees.** Both options stay open, the note states the cost and removes neither, and the two skills say the same.
2. **`CLAUDE.md:86` and `:182`:** "The maintainer's `/auto <id>` is a request to record that intent's `plan_approved`" and "A maintainer merges (or asks the coordinator to, …)". **Second reading: agrees.** The authorisation is unchanged, and line 182 matches B12 (any maintainer).
3. **The other "owner" → "maintainer" replacements in 4f61859.** **Second reading: agrees.** No authorisation got wider or narrower. The implementer agent and its Codex twin change the same two sentences the same way.

### Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass: B8 is applied to every listed line |
| 2 | Type check | FAIL, on the owed live check only |
| 3 | Rulebook fidelity | not run: no game rule |
| 4 | Tests prove the rule | Mmsg is now killed |
| 5 | Boundary and conventions | pass |
| 6 | Numbers in prose | pass: 144 files and 2190 tests, unchanged from round 3 |
| 7 | Documentation | pass |
| 8 | Guardrails and hygiene | pass: lint 17 with the cap at 17 |
| 9 | Repository footguns | pass |
| 10 | Architecture | pass (no code module changed) |

### Type check

```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: FAIL (intent 110, feature)
  error: A live check is owed and not recorded. Do the steps in intents/110-two-people-two-computers/review.md → ## Live check, then set live_checked: <stamp> in intents/110-two-people-two-computers/metadata.yml.
  note:  59 file(s), 1903 line(s) changed outside intents/.
```

The only error is the owed live check.

### Findings

- **LOW nits (no action needed):**
  - `/live-check:37` still says "on the owner's behalf", about installing Chromium. That is not a gate or a delivery, so B8 does not cover it, and it was left on purpose.
  - The Codex implementer twin says "in the current conversation" where the Claude file does not. That gap predates this round.
  - Round 3's nits stand.

### Not checked

- The orchestrator page in a real browser, a real gate click, `npm run whoami` and `npm run hold` in a real clone: these are why the live check is owed.
- The B13 copy procedure: it is prose until the first live check.
- `npm run e2e`: not run, because no rule-1 path is touched.
- A full verify on 175a826 itself: it changes only two wording lines in `CLAUDE.md` and one Progress line. `npx vitest run scripts/` passed on it (29 files, 606 tests).

### Live check

**Owed** by rule 3. The setup and steps are those of round 3 (below, under `# Round 3 (history)` → `## Live check`), run on f1639f7 (175a826 plus the KonMari tidy-ups).

**Result (2026-12-21, commit f1639f7):** `result: pass pending owner`. The run was in a throwaway clone with its push URL set to `DISABLED`.

- 1 [agent]: pass.
  - `npm run whoami` prints `tester@desk` in the clone and in a linked worktree.
  - With `heraklios.computer` unset, both print the no-computer-name message and exit 1.
  - With the computer set to `kitchen`, it prints the unknown-computer message.
- 2 [agent, owner judges]: evidence recorded.
  - The confirm named the UTC time and `tester@desk`.
  - The server answered HTTP 200, and one commit set `intent_accepted: 2026-12-21T00:01Z tester@desk` and `status: accepted`.
  - The row still showed `draft` until the next page load.
- 3 [agent]: pass.
  - The row reads "main (held by tester@laptop)".
  - Auto is disabled, with the `npm run hold -- 991` tooltip.
  - Spawn is refused, and no branch, worktree or commit was made.
- 4 [agent]: pass.
  - The confirm reads "(not set up: it will refuse)", and accepting gives HTTP 409.
  - HEAD and the tree are unchanged.
  - Every Auto button is disabled.
- Noted:
  - the no-computer-name message's example is always `e.g. new-lenovo` (`scripts/maintainers-lib.mjs:79`);
  - the click after the row stayed draft is a refresh timing, not a gate fault.

**Coordinator, re-run:** steps 1 and 3 with the agent's `check.sh`, in the same clone (push URL `DISABLED`), with the same results: `tester@desk` twice, the no-computer-name message with exit 1, and the row "main (held by tester@laptop)" with no new branch. Port 5398 was free afterwards.

**Page (private):** https://claude.ai/artifact/GFp4zpCCSw4ry6JPGzbXEB

### Verified myself vs. taken on trust

**Reviewer** (a fresh `heraklios-reviewer`, given 4f61859 and round 3's finding list):
- Read `git show 4f61859` in full.
- `git grep -n -i owner` over the six files: only 86 and 182 were still to fix, plus the allowed uses.
- The reason strings still match `orchestrator-lib.mjs`'s `NEEDS_ANSWER` prefixes, and their tests are untouched.

**Coordinator, re-run:**
- `npm run verify` on 4f61859: 144 files, 2190 passed, 2 skipped; lint 17.
- Mutant Mmsg (`intent-check-lib.mjs:307`, `<stamp>` → `<date>`) on the full suite: **killed** by "check:intent and live checks, end to end > reads a committed review.md in branch mode, from another checkout" (1 failed, 2189 passed). Restored by copy, and `git status --short` was clean.
- `git grep -n -i owner -- CLAUDE.md` on 175a826: only 67, 73, 114 and 139 remain, all allowed.
- `npm run check:intent` on 175a826: FAIL on the owed live check only, 59 files and 1903 lines.

**Second reading:** a fresh reviewer, given only the spec, the plan and the hunks. Its answers are under each hunk above.

**Taken on trust:**
- the implementer's `npx vitest run scripts/` on 175a826;
- round 3's other mutant kills;
- the `maintainers.yml` hash being the maintainer's.

### KonMari check

The tidy-up (base 9fdf5b2) was **kept**: `konmari.md` (46ed642), with `outcome: kept`.
- 7ddea85: one `heldBy` for "the holder, or null when empty" (`holder-lib.mjs`, `holder-io.mjs`, `queue.mjs`).
- e620833: one `isUnset` for the holder and delivered checks (`intent-check-lib.mjs`).

**Coordinator, re-run:**
- `npm run verify`: 144 files, 2190 passed, 2 skipped. Lint 17. The test count did not fall, and the warnings did not rise.
- `npm run check:intent`: FAIL, on the owed live check only. 59 files, 1906 lines.
- `npm run e2e`: not needed. No `src/scenes/**`, `src/ui/**`, `src/main.ts` or `e2e/**` path changed.
- M28 (`queue.mjs:76`, now `heldBy(picked.metadata.holder)`) on the full suite: **killed** by "npm run queue and the holder > shows the holder main records, not the one the branch says".
- Mmsg (`intent-check-lib.mjs:310`, `<stamp>` → `<date>`) on the full suite: **killed**. My harness crashed printing the failing test's name, so it did not restore the file. I restored it by copy from the backup and checked that `<stamp>` is back.
- After both, `git status --short` was clean.
- No file the tidy-up touched is in `scripts/size-baseline.json`, so no ceiling was owed.

**Reviewer's read of the KonMari commits only:** "konmari read: within reach, no behaviour change".
- Every edited line is new in this intent.
- `heldBy` is the same expression as `mainHolder`'s, and equals `queue.mjs`'s old truthy test for every input (null, undefined, '', whitespace, non-strings).
- `isUnset` is the old guard moved verbatim.
- No test, dependency or `eslint-disable` changed.
- Principle 6 (one source of truth) is the point.
- `konmari.md` matches the commits.

**Proposed refactor** (from the record, not built): move the metadata line editors (`splitLines`, `endingOf`, `setKeys`, `insertAfterKey`) out of `deliver-lib.mjs` into a `metadata-edit-lib.mjs`, with one `PERSON_RE` in `maintainers-lib.mjs`.

# Round 3 (history)


verdict: rework
tier: reviewed
reviewed-commit: ff22885
round: 3
sampled: no
run: auto
live-check: owed
diff-read: not-needed

- **Tier: Reviewed.** The path table sets it, because the diff touches `REVIEW-POLICY.md`, `CLAUDE.md`, `.claude/skills/**`, `.claude/agents/**` and `.codex/agents/**`.
- **Verdict: `rework`.**
  - R3-1 is LOW and "Needs rework": "owner" is still left in lines about gates and deliveries, which B8 decides.
  - R3-2 is LOW and "Needs decision": the second half of the rebase note narrows the owner's F4 choice.
  - Every round-2 finding (R2-1 to R2-5) is resolved, and there is no HIGH or CRITICAL finding.
- **This was round 3, the last one `run: auto` allows.** `/auto` stops with `out of rounds`, and the intent continues by hand.
- **`check:intent`** fails only on the owed live check.
- **`sampled: no`:** it applies only once a round attests or escalates.
- **`main` has not moved since the rebase:** the merge base is `main` (81e028f), and `main...HEAD` is `0 16`.

## The change

Round 2's "The change" still stands. Since 104cb06, in cce2827:

- **`scripts/intent-check-lib.mjs:294` and `:307`:** `live_checked: <stamp>` (R2-2).
- **`scripts/sdlc-scan-people.test.mjs`** (new, 47 lines): runs `sdlc-scan.mjs --json` in a throwaway repo, with a gate by `bob@desk` and one by `eric@desk`, and expects exactly one problem (R2-4).
- **"owner" becomes "maintainer"** in the lines R2-1 listed: `/auto`'s resume table and the plan-approved subject; `/deliver` lines 26 and 32-33; both reviewer agents; `CLAUDE.md`'s merge and live-check bullets; the template comment; the `/live-check` step-6 heading.
- **B12's confirming yes** goes in `/live-check` step 6, `/deliver` step 1 and REVIEW-POLICY "Who records it" (R2-3).
- **R2-5:**
  - the rebase note after the F4 line;
  - rule 1 names §109's fallback page;
  - "rule 1";
  - the paths are replaced in the order `<worktrees>`, then `<home>`;
  - the template lists `/intent` among the holder's writers.

## Resolutions

| Round 2 | Resolution | Evidence |
| --- | --- | --- |
| R2-1 "owner" (the listed lines) | resolved for every listed line | other lines of the same kind remain: R3-1 |
| R2-2 `<date>` in the message | resolved | `check:intent` prints `<stamp>`. Mmsg survives because no test pins the text (LOW) |
| R2-3 confirming yes | resolved | the anchor `intents/README.md:121` exists |
| R2-4 the scan survivor | resolved | Mscan killed by `sdlc-scan-people.test.mjs` |
| R2-5.1 rebase note | first half resolved | the second half narrows F4: R3-2 |
| R2-5.2 to R2-5.5, heading nit | resolved | the order of the path replacements is needed, since the worktrees folder sits under `<home>` |

## Read before approving

These are the hunks changed since 104cb06. Round 2's 19 hunks and their second-reading answers still stand, and nothing below reverses one of them.

1. **`REVIEW-POLICY.md:199`, "Who records it":** adds "When another person holds the intent, say so and get a confirming yes before recording (`intents/README.md` → "Any maintainer, any gate")". **Second reading: agrees** (B12).
2. **`REVIEW-POLICY.md:233`, rule 1:** the note names "§109's fallback evidence page, which step 4 of `/live-check` commits there". **Second reading: agrees.** It matches `deliver-lib.mjs:101`.
3. **`CLAUDE.md:104` and `:112-116`:** "a maintainer explicitly asks", and "a maintainer approves it … by that maintainer … the maintainer's approval is the gate". **Second reading: agrees.** Lines 82, 84, 86, 88-89, 96, 165 and 182 of the same file still say owner (R3-1).
4. **`.claude/skills/auto/SKILL.md:83`:** "(a rebase since the review means a new review round, `REVIEW-POLICY.md` → "Merging" rule 1; past a review, write the old form)". **Second reading: objection.**
   - The first half restates rule 1.
   - The second half ("past a review, write the old form") turns a cost into an instruction, and so removes the owner's "rebase first" option once a review exists. In `/live-check`, which always runs after a review, that is every time.
   - This is R3-2.
5. **`/auto` resume table and `:161` subject:** "the maintainer's …" and `plan approved (auto: maintainer "/auto <id>")`. **Second reading: agrees.**
6. **`.claude/skills/deliver/SKILL.md:23-37`:** "the maintainer didn't name", `--live-checked "<the maintainer's words>"`, and the confirming yes. **Second reading: agrees.** The description at line 3 and lines 70 and 78 still say owner (R3-1).
7. **`.claude/skills/live-check/SKILL.md`:**
   - the precondition note: **objection**, the same as hunk 4 (R3-2);
   - replacements in the order `<worktrees>`, then `<home>`: **agrees, and needed**;
   - "rule 1": **agrees**;
   - the heading "Tell the maintainer": **agrees**;
   - the confirming yes: **agrees**.
   - Step 6's body (lines 129-130) still says "until the owner approves" under the new heading (R3-1).
8. **The reviewer agents (`.md:146`, `.toml:42`):** "the maintainer's to clear". **Second reading: agrees.** The twins match.
9. **`intents/_templates/metadata.yml:5` and `:21`:** `/intent` is added to the holder's writers, and the comment says "the stamp of the maintainer who typed". **Second reading: agrees** (B9, B4).

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | findings (1): R3-1 (B8 is not fully applied) |
| 2 | Type check | FAIL, on the owed live check only |
| 3 | Rulebook fidelity | not run: no game rule |
| 4 | Tests prove the rule | 4 mutants: 3 killed; Mmsg survives (message wording, LOW) |
| 5 | Boundary and conventions | pass |
| 6 | Numbers in prose | pass: 144 files and 2190 tests, one file and one test more than round 2, which is the new test |
| 7 | Documentation | findings (2): R3-1, R3-2 |
| 8 | Guardrails and hygiene | pass: lint 17 with the cap at 17; no dependency; email addresses only in test fixtures |
| 9 | Repository footguns | pass: the new test strips `GIT_*` and works under `tmpdir()` |
| 10 | Architecture | pass (round 2's nit stands) |

## Type check

```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: FAIL (intent 110, feature)
  error: A live check is owed and not recorded. Do the steps in intents/110-two-people-two-computers/review.md → ## Live check, then set live_checked: <stamp> in intents/110-two-people-two-computers/metadata.yml.
  note:  56 file(s), 1823 line(s) changed outside intents/.
```

The only error is the owed live check.

## Findings

- **R3-1, LOW. "Owner" still names the person who approves a gate or asks for a delivery** (B8; R2-1's list was incomplete). Some of these lines now contradict their neighbours: for example, `/live-check` step 6 says "until the owner approves", then "Any maintainer may approve it".
  - **Needs rework:** change "the owner"/"the owner's" to "a maintainer"/"the maintainer's" in the lines below. Leave the step tags (`owner only`, `owner judges`, `owner-only steps`, `pass pending owner`) and the frontmatter `owner:` fields as they are. Change the `auto_stopped` reason strings ("plan exists unapproved, owner decides" and "escalate, owner reads the diff") only together with `orchestrator-lib.mjs`'s prefix match, or leave them.
    - `.claude/skills/live-check/SKILL.md`: 12, 17, 129, 130 (and 90, if it reads better).
    - `.claude/skills/auto/SKILL.md`: 3, 20, 22, 25, 29, 129, 147, 219, 235, 293, 304-305, 308, 322, 337 (352 is borderline).
    - `.claude/skills/deliver/SKILL.md`: 3, 70, 78 (62, 72 and 76 are borderline).
    - `CLAUDE.md`: 82, 84, 86, 88-89, 96, 165, 182.
    - `.claude/agents/heraklios-implementer.md`: 34 and 39; `.codex/agents/heraklios-implementer.toml`: 9 and 16.
- **R3-2, LOW. The second half of the rebase note narrows the owner's F4 choice** (`/auto:83` and `/live-check:35`).
  - F4 (a) is "rebase it first, or write the old gate form", with no condition. The note's "past a review, write the old form" drops the rebase option whenever a review exists, which is always the case in `/live-check`.
  - Rule 1 makes such a rebase cost a review round, but does not forbid it.
  - **Needs decision:** keep the narrowing, or make the half descriptive: "(… rule 1; past a review, writing the old form avoids that)".
  - The coordinator filed R2-5.1 as mechanical in round 2. The second half went further than rule 1 does.
- **LOW, worth a look:** Mmsg survives. `check-intent.test.mjs:73` does not pin `live_checked: <stamp>` in the message.
- **LOW nits (no action needed):**
  - `/live-check` step 4 commits the fallback page, and step 5 commits it again "in one commit";
  - round 2's nits stand.

**Mutants** (each on the full suite, restored by copy):

| Mutant | Target | Reviewer | Coordinator, re-run |
| --- | --- | --- | --- |
| Mscan | `sdlc-scan.mjs:109`, no `people` | killed | killed (1 failed) |
| Mmsg | `intent-check-lib.mjs:307`, `<stamp>` back to `<date>` | survived | survived (2190 passed) |
| M28 | `queue.mjs:75`, holder from the branch | killed | killed (1 failed) |
| M46 | `hold.mjs:28`, whoami check removed | killed | killed (1 failed) |

## Not checked

- The orchestrator page in a real browser, and a real gate click with the real runner and whoami: these are why the live check is owed.
- `npm run whoami` and `npm run hold` in a real clone with `heraklios.computer` set.
- The B13 copy procedure: it is prose, unexercised until the first live check.
- The round-1 and round-2 mutants other than M28 and M46: their target lines did not change.
- A full audit of every "owner" in the repo. R3-1 lists the lines found by the reviewer's and the second reading's greps.
- `npm run e2e`: not run, because no rule-1 path is touched.

## Live check

**Owed** by rule 3. The setup and steps are unchanged from round 2, and the R3-1 rework does not change them.

**Setup** (agent, in a disposable clone):
- Clone to a temp folder, and set `git remote set-url --push origin DISABLED` first.
- Check out the reviewed commit as the clone's `main`, then run `npm ci`.
- Set `user.email tester@example.com` and `heraklios.computer desk`.
- Replace `maintainers.yml` with one line: `tester <hash> desk,laptop`, with the hash from `npm run whoami -- --hash`.
- Commit two probe intents:
  - `990-live-a`: a draft with an empty holder;
  - `991-live-b`: accepted, with `holder: tester@laptop`.

**Steps:**
1. **[agent] whoami:**
   - `npm run whoami` prints `tester@desk`, both in the clone and in a linked worktree;
   - with `heraklios.computer` unset, it prints the "no computer name" message and exits 1. Restore the setting afterwards.
2. **[agent, owner judges] A gate click:**
   - start `npm run orchestrator -- --port 5398`;
   - on §990, "Record intent_accepted" asks for confirmation naming the UTC time and `tester@desk`;
   - after accepting, `git log -1 -p` shows the stamp and `status: accepted` in one commit;
   - take screenshots.
3. **[agent] §991 held by someone else:**
   - the row reads "main (held by tester@laptop)";
   - Auto is disabled, with a reason naming `tester@laptop` and `npm run hold -- 991`;
   - Spawn is refused, and no branch is created.
4. **[agent] No computer name:**
   - restart only the orchestrator you started, with `heraklios.computer` unset;
   - the confirm says "(not set up: it will refuse)";
   - accepting gives a 409, and git is unchanged.
   - Never launch a Claude session; never press Auto, Implementer or Review.

## Verified myself vs. taken on trust

**Reviewer:**
- At HEAD ff22885, the ancestry was checked.
- `git diff 104cb06..HEAD` was read in full.
- `npm run verify`: 144 files, 2190 passed, 2 skipped, lint 17.
- `check:intent`: FAIL on the live check only.
- 4 mutants, as tabled above.
- Greps for "owner" and the anchors.
- `git status --short` was clean.

**Coordinator, re-run:**
- `npm run verify`: 144 files, 2190 passed, 2 skipped; lint 0 errors and 17 warnings.
- `npm run check:intent`: FAIL on the owed live check only, 56 files and 1823 lines.
- Mutants Mscan, Mmsg, M28 and M46, each on the full suite and restored by copy, with the results in the table above. They match the reviewer.
- `git status --short` was clean.

**Second reading:** a fresh reviewer, given only the spec, the plan and the hunks. Its answers are under each hunk above, and its "owner" line list is the one in R3-1.

**Taken on trust:**
- round 2's other mutant kills;
- round 2's rebase resolutions and second-reading answers;
- the `maintainers.yml` hash being the owner's.

# Round 2 (history)


verdict: rework
tier: reviewed
reviewed-commit: 104cb06
round: 2
sampled: no
run: auto
live-check: owed
diff-read: not-needed

- **Tier: Reviewed.** The path table sets it: the diff touches `REVIEW-POLICY.md`, `.claude/skills/**`, `.claude/agents/**` and `.codex/agents/**`.
- **Verdict: `rework`.** Findings R2-1 to R2-3 and R2-5 are all "Needs rework:", and all are wording that the spec (B8, B12, B13) or `REVIEW-POLICY.md` already decides. There is no HIGH or CRITICAL finding.
- **Mutants:** every round-1 survivor that the rework claimed to kill is killed, and so is every new behaviour line. One glue mutant survives (R2-4, worth a look).
- **`check:intent`** fails only on the owed live check, which is the owner's to clear.
- **`sampled: no`**, from `npm run sdlc:scan -- --sample-due auto --exclude 110` ("nth approved auto change = 44, every 3"). It applies only once a round attests or escalates.
- **The branch was rebased onto `main`** after §108 and §109, by the coordinator, on the owner's request ("yes rebase 110"). The pre-rebase head is kept as `backup/110-pre-rebase`. The four conflicted files were resolved so that §109's rules and §110's both stand (see "Rebase resolutions").

## The change

- **`maintainers.yml`** (new): `eric`, one `sha256:` email hash, and the computers `old-lenovo,new-lenovo`. It holds no address. (B1)
- **`scripts/maintainers-lib.mjs`, `maintainers-io.mjs`, `whoami.mjs`, `npm run whoami`:**
  - a list parser that refuses plain emails and bad labels;
  - `hashEmail` and `unionPeople`;
  - `resolvePerson`;
  - the UTC minute stamp and the B4 grammar. (B1–B4)
- **`scripts/intent-check-lib.mjs` and `check-intent.mjs`:**
  - `parseGate` accepts the two B4 forms and the two old forms;
  - `holderProblem`, `deliveredProblem` and `checkNamedFields`;
  - checks run against the union of `main`'s list and the checked tree's list. (B4, B5, AC2, AC7)
- **`scripts/scan-lib.mjs` and `sdlc-scan.mjs`:** "Metadata problems" now covers an unknown person, a bad `holder:` and a bad `delivered:`. (B5)
- **`scripts/deliver-lib.mjs` and `deliver.mjs`:** (B6, B14)
  - `insertAfterKey`;
  - `markMerged` writes `delivered: <stamp> <who>`, and `markLiveChecked` writes `<stamp> by-agent <who>`;
  - `parseShipArgs` moved into the lib;
  - whoami is resolved at `start`, and the bookkeeping subject ends `; delivered by <who>`;
  - `deliver.mjs` is 468 lines.
- **`scripts/holder-lib.mjs`, `holder-io.mjs`, `hold.mjs`, `npm run hold`, `spawn-intent.mjs` and the metadata template:** (B9–B11)
  - `holderVerdict` and `setHolder`;
  - `hold -- <id> [--check]`, where `--check` treats an intent with no folder on `main` as free, with a warning (F7 a);
  - spawn refuses an intent another person holds, and takes an empty holder after the "path exists" refusal (F9).
- **`scripts/queue.mjs` and `queue-lib.mjs`:** each row carries the holder `main` records. (B10)
- **`tools/orchestrator/*`:** (B7, B10)
  - gate buttons write a self-written B4 stamp, and refuse (409) without a whoami;
  - `autoLaunch` refuses an intent another person holds;
  - the page shows "(held by …)".
- **Docs, skills and agents:** the B4 forms, whoami, the holder, B12, the committed live-check copy (B13) and `delivered:`. Since round 1: the F4 old-form line, `/auto` items 1.5 (H7c) and 1.6 (F4), and `/intent` always committing on `main` (H11).
- **Tests:**
  - new files: `maintainers-lib`, `maintainers-io`, `intent-check-named`, `holder-lib`, `holder`, `gate-forms-docs` and `check-intent-union`;
  - round-1 additions: the queue holder, the scan `bob@desk` cases, `hold` without a computer name, `hold --check` with no folder, and spawn with an existing path.

## Rebase resolutions (checked against `backup/110-pre-rebase`)

- **`scripts/deliver-lib.mjs`:** only the `commitAccepted` comment changed; it now names §109's fallback page and §110 B14. The code line is §109's and is identical to §110's, so no behaviour was lost.
- **`scripts/deliver-lib.test.mjs`:** §109's `liveCheckFolders` block and §110's `insertAfterKey`, `live-check/` and `parseShipArgs` blocks are all kept, and all pass.
- **`.claude/skills/live-check/SKILL.md`:**
  - §109's step-0 precondition and step-4 fallback page stay;
  - step 5 commits `review.md`, the B13 copy and the fallback page in one commit.
- **`REVIEW-POLICY.md`:**
  - "What it records" keeps §109's deletion and fallback-page sentences beside §110's copy sentence;
  - Merging rule 1 keeps §109's text and adds §110's attribution.
- **Does the copy survive delivery?** Yes. The B13 copy is made at `/live-check` step 5, before delivery, inside the intent folder. §109's deletion only matches `../heraklios-wt/live-checks/<id>-r<n>`.

## Read before approving

Each hunk below is quoted as the reviewer gave it in full (`git diff main...HEAD`). Here it is summarised, with the second reading's answer.

1. **`REVIEW-POLICY.md:150-160`, "What it records":** the evidence folder is not committed as it is, but a copy is. Deliver deletes the folder. The fallback page lives under `live-check/`. **Second reading: agrees.** §110's and §109's sentences read as one paragraph, and nothing contradicts.
2. **`REVIEW-POLICY.md:171-181`, the committed copy (B13):** `result.md` with paths replaced; the fewest screenshots, at most 1280 px wide and 3 MB in all; no recordings; "private to the account that published it". **Second reading: agrees.**
3. **`REVIEW-POLICY.md:191-199`, "Who records it":** the B4 forms, and any maintainer may approve. **Second reading: agrees.** The reviewer notes B12's confirming "yes" is missing here (R2-3).
4. **`REVIEW-POLICY.md:210-214`, Merging:** "a maintainer explicitly asks". **Second reading: agrees.**
5. **`REVIEW-POLICY.md:229-233`, rule 1:** a file under the intent's own `live-check/` folder. **Second reading: agrees,** with one LOW: the note names only §110 B14, while the same folder also holds §109's fallback page (folded into R2-5).
6. **`REVIEW-POLICY.md:245-250`, bookkeeping:** `delivered: <stamp>`, with the subject naming the person (B6). **Second reading: agrees.**
7. **`.claude/skills/auto/SKILL.md:40-51`, preconditions:** whoami, then `hold --check`; the contradicting sentence is deleted (F1, H7b a). **Second reading: agrees.**
8. **`.claude/skills/auto/SKILL.md:59-83`, step 1:** item 2 writes the B4 stamp; item 5 takes an empty holder (H7c a); item 6 is the F4 line. **Second reading: agrees,** with one LOW: here `<stamp>` means the time part only, while elsewhere it means time plus person.
9. **`.claude/skills/auto/SKILL.md:131-161`, the spec and plan gates in B4:** **Second reading: agrees,** with one LOW: the commit subject at line 161 still says "owner" (R2-1).
10. **`build-plan/SKILL.md:76` and `spec/SKILL.md:73`:** `<stamp>` (F8). **Second reading: agrees.**
11. **`.claude/skills/deliver/SKILL.md`:** "a maintainer's request"; the new step 2 records who; steps renumbered 1–6. **Second reading: agrees,** with one LOW: lines 26 and 32-33 still say "owner" (R2-1).
12. **`.claude/skills/intent/SKILL.md:81-85, 102-104`:** the holder comes from whoami, and the draft is always committed on `main` (H11 a). **Second reading: agrees,** with one LOW: the template comment at `intents/_templates/metadata.yml:5` leaves `/intent` out of the holder's writers (R2-5).
13. **`.claude/skills/live-check/SKILL.md`:** the precondition (F10, F4 line), step 1, step 5 (the copy, the fallback page, one commit) and step 6. **Second reading: objection, MEDIUM.**
    - The F4 line "rebase it first" is not a real option inside `/live-check`. A rebase since the review means a new round (`REVIEW-POLICY.md` → "Merging", rule 1), so it would discard the review that made the check owed. The fix adds a note to that effect, here and in `/auto` item 6 (R2-5).
    - The coordinator files this as **Needs rework**, not a decision. Rule 1 already decides it, and the note only states that consequence beside the owner's chosen line. It changes no behaviour.
    - LOWs:
      - "rules 1 and the live-check files" is garbled;
      - the worktrees path must be replaced before the home folder, or it comes out as `<home>/src/heraklios-wt/…`;
      - the fallback page's screenshots and the copy have separate 3 MB budgets.
14. **`.claude/skills/spawn/SKILL.md:34-47`:** the holder refusal relays the script's message, and an empty holder is taken on `main` before the branch. **Second reading: agrees,** with one LOW: the older "uncommitted folder is moved into the worktree" sentence would carry a `holder:` onto the branch (worth a look).
15. **The live-checker agent files (`.md`, `.toml`):** a viewport of at most 1280 px. **Second reading: agrees.**
16. **The reviewer agent files (`.md`, `.toml`):** "a maintainer's approval". **Second reading: agrees,** with one LOW: "the owner's to clear" remains (R2-1).
17. **`CLAUDE.md`:** `whoami`, `hold`, the gate bullet in B4, the orchestrator bullet. **Second reading: agrees in part.** The merge bullet ("only when the owner explicitly asks") and the live-check bullet ("the owner approves it … by the owner") still say "owner" (R2-1).
18. **`intents/README.md`:** the Gates table, "Who edits what" (maintainers, B3, B12, the holder), "The marker" (four forms, B5, the F4 line), the auto fields. **Second reading: agrees,** with one LOW: a gate written in the old form by another maintainer would be credited to the original owner, so the person's `<handle>@<computer>` should go in the `#` comment (worth a look).
19. **`maintainers.yml`** (new): one item, `eric`, a `sha256:` hash and `old-lenovo,new-lenovo`. **Second reading: agrees.** It holds no email address.
- **Second reading, overall:** §109's and §110's rules give one consistent account across the policy, `/live-check`, `/deliver` and `commitAccepted`.

## Resolutions

| Round 1 | Resolution | Evidence |
| --- | --- | --- |
| F1, the contradicting `/auto` sentence | resolved (H7b a) | deleted |
| F2, the queue holder source | resolved | M28 killed |
| F3, the union | resolved | M6, M14, M14b and M58a–c killed |
| F4, gates on a pre-§110 branch | resolved (a) | the line is in `intents/README.md`, `/auto` and `/live-check`; its wording is qualified in R2-5 |
| F5, scan unknown person | resolved as prescribed | M26, M27a and M27b killed; the `sdlc-scan.mjs` call survives (R2-4) |
| F6, `hold` without a computer | resolved | M46 killed |
| F7, `hold --check` with no folder | resolved (a) | NH1–NH3 killed |
| F8, leftover `<date>` | resolved for the files listed | one more is in `check:intent`'s own message (R2-2) |
| F9, spawn ordering | partly | `claimHolder` now runs after the refusal (NS1 and NS2 killed); a failed holder commit still warns and spawns |
| F10, the live-check precondition | resolved | the text is identical to §109's |
| F11, wording | partly | renumbering, "private to the account" and the split are done; "owner" remains in several lines (R2-1) |
| H7c, empty holder on resume | resolved (a) | `/auto` item 1.5 |
| H11, uncommitted draft | resolved (a) | `/intent` step 3 |

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | findings (1): R2-3 |
| 2 | Type check | FAIL on the owed live check only |
| 3 | Rulebook fidelity | not run: no game rule |
| 4 | Tests prove the rule | findings (1): 17 mutants, 16 killed, 1 survived (R2-4) |
| 5 | Boundary and conventions | pass: no `src/` touched |
| 6 | Numbers in prose | pass. The Progress counts (135 files, 2131 tests) predate the rebase; today it is 143 and 2189 |
| 7 | Documentation | findings (3): R2-1, R2-2, R2-5 |
| 8 | Guardrails and hygiene | pass: lint 0 errors and 17 warnings, the cap unchanged, no dependency, email-like strings are test fixtures only |
| 9 | Repository footguns | not run |
| 10 | Architecture | pass. Nit: `holder-lib` imports `insertAfterKey` from `deliver-lib` |

## Type check

```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: FAIL (intent 110, feature)
  error: A live check is owed and not recorded. Do the steps in intents/110-two-people-two-computers/review.md → ## Live check, then set live_checked: <date> in intents/110-two-people-two-computers/metadata.yml.
  note:  55 file(s), 1732 line(s) changed outside intents/.
```

The only error is the owed live check.

## Findings

- **R2-1, LOW. "Owner" wording remains in the gate and delivery lines** (F11, partly done). B8 asks for "a maintainer".
  - Where:
    - `.claude/skills/auto/SKILL.md:161`, the plan-approved commit subject, and the resume table;
    - `.claude/skills/deliver/SKILL.md:26` and `:32-33`;
    - `.claude/agents/heraklios-reviewer.md:146-147` and `.codex/agents/heraklios-reviewer.toml:42`, "the owner's to clear";
    - `intents/_templates/metadata.yml:21`, "the date the owner typed";
    - `CLAUDE.md`, the merge bullet and the live-check bullet (second reading).
  - **Needs rework:** change "owner" to "maintainer" in those lines. In the template, say "the stamp of the maintainer who typed".
- **R2-2, LOW. `check:intent`'s own message** (`scripts/intent-check-lib.mjs:307`, and the doc comment at `:294`) still says `live_checked: <date>`.
  - **Needs rework:** change it to `live_checked: <stamp>`.
- **R2-3, LOW. B12's confirming "yes" is missing** where `live_checked` is recorded: `/live-check` step 6, `/deliver` step 1 and `REVIEW-POLICY.md` "Who records it".
  - **Needs rework:** one sentence in each, pointing to `intents/README.md` → "Any maintainer, any gate".
- **R2-4, LOW, surviving mutant, worth a look.** `scripts/sdlc-scan.mjs:109` without `people` passes all 2189 tests.
  - The script is glue with no test of its own, and `scan-lib`'s handling is pinned.
  - A regression would make the scan stop reporting an unknown person, while `check:intent` would still refuse it. That is a reporting gap, not a gate gap.
  - Option: one throwaway-repo `node scripts/sdlc-scan.mjs --json` test with a `bob@desk` gate.
- **R2-5, MEDIUM (second reading), with LOWs. The F4 line and the live-check text.**
  - **Needs rework:**
    1. In `.claude/skills/live-check/SKILL.md`'s precondition and in `/auto` item 1.6, add after the F4 line: "(a rebase since the review means a new review round, `REVIEW-POLICY.md` → "Merging" rule 1; past a review, write the old form)".
    2. In `REVIEW-POLICY.md` rule 1's note, name §109's fallback page beside the B14 copy.
    3. "rules 1 and the live-check files" becomes "rule 1".
    4. In the B13 copy step, replace the worktrees path with `<worktrees>` before the home folder with `<home>`.
    5. In `intents/_templates/metadata.yml:5`, list `/intent` among the holder's writers.
- **LOW nits (no action needed):**
  - `deliver-lib.mjs:100-103` has two parentheses in a row;
  - `/live-check` step 6 has the heading "Tell the owner";
  - B13 doesn't say whether a later round replaces the earlier `live-check/step-*.png` files;
  - the F9 remainder;
  - the spawn skill's legacy "moved into the worktree" sentence (second reading);
  - the old form crediting the wrong person (second reading).

**Mutants** (reviewer and coordinator; each run on the full suite and restored by copy):

| Mutant | Target | Reviewer | Coordinator, re-run |
| --- | --- | --- | --- |
| M28 | `queue.mjs:75`, the holder from the branch | killed | killed (1 failed) |
| M6 | `unionPeople`, first list only | killed | killed (3 failed) |
| M14 | `unionPeople`, last list only | killed | killed (4 failed) |
| M14b | the union key ignores computers | killed | not re-run |
| M58a | `check-intent.mjs`, `main`'s list only | killed | killed (2 failed) |
| M58b | the tree's list only | killed | killed (2 failed) |
| M58c | branch mode reads the cwd list | killed | not re-run |
| M26 | `parseGate` without `people` | killed | killed (1 failed) |
| M27a | `holderProblem` without `people` | killed | killed (1 failed) |
| M27b | `deliveredProblem` without `people` | killed | killed (1 failed) |
| Mscan | `sdlc-scan.mjs:109` without `people` | **survived** | **survived** (2189 passed) |
| M46 | `hold.mjs`, the whoami check removed | killed | killed (1 failed) |
| NH1 | the no-folder `--check` block disabled | killed | killed (1 failed) |
| NH2, NH3 | it exits 1 / gives no warning | killed | not re-run |
| NS1, NS2 | `claimHolder` before the refusal / after `worktree add` | killed | not re-run |

## Not checked

- `tools/orchestrator/public/app.js` in a real browser: the confirm text, "(held by …)", and Auto disabled. This is why the live check is owed.
- A real gate click through `npm run orchestrator` with the real runner.
- `npm run whoami` and `npm run hold` in a real clone with `heraklios.computer` set. It is not set on this machine yet.
- The B13 copy procedure: it is prose, unexercised until the first live check.
- `sdlc-scan.mjs` end to end (R2-4).
- `npm run e2e`: not run, because no `src/`, `e2e/` or other rule-1 path is touched.

## Live check

**Owed** by rule 3: the orchestrator page in a real browser, and a real gate click with the real runner and whoami.

**Setup** (agent, in a disposable clone):
- Clone to a temp folder, and set `git remote set-url --push origin DISABLED` first.
- Check out the reviewed commit as the clone's `main`, and run `npm ci`.
- Set `user.email tester@example.com` and `heraklios.computer desk`.
- Replace `maintainers.yml` with one line: `tester <hash> desk,laptop`, using the hash from `npm run whoami -- --hash`.
- Commit two probe intents:
  - `990-live-a`: a draft with an empty holder;
  - `991-live-b`: accepted, with `holder: tester@laptop`.

**Steps:**
1. **[agent] whoami:**
   - `npm run whoami` prints `tester@desk`, in the clone and in a linked worktree;
   - with `heraklios.computer` unset, it prints the "no computer name" message and exits 1; restore the setting afterwards.
2. **[agent, owner judges] A gate click:**
   - start `npm run orchestrator -- --port 5398`, and on §990 press "Record intent_accepted";
   - the confirm names the UTC time and `tester@desk`;
   - after accepting, `git log -1 -p` shows `intent_accepted: <YYYY-MM-DDTHH:MMZ> tester@desk` and `status: accepted` in one commit;
   - take screenshots.
3. **[agent] §991 held by someone else:**
   - the row reads "main (held by tester@laptop)";
   - Auto is disabled, with a reason naming `tester@laptop` and `npm run hold -- 991` (never click it);
   - Spawn is refused, and no branch is created.
4. **[agent] No computer name:**
   - restart only the orchestrator you started, with `heraklios.computer` unset;
   - §990's next gate confirm says "(not set up: it will refuse)";
   - accepting gives the 409, and git is unchanged;
   - never launch a Claude session, and never press Auto, Implementer or Review.

## Verified myself vs. taken on trust

**Reviewer:**
- At HEAD 104cb06:
  - `npm run verify`: 143 files, 2189 passed, 2 skipped, lint 17;
  - `check:intent`: FAIL on the live check only;
  - 17 mutants, as in the table above.
- A diff-of-diffs on the four conflicted files against `backup/110-pre-rebase`.
- `deliver-evidence.mjs` read for the deletion's reach.
- `wc -l`: `deliver.mjs` 468, `intent-check-lib.mjs` 460.
- A grep for email-shaped strings: test fixtures only.
- `git status --short` was clean at the end.

**Coordinator, re-run:**
- `npm run verify`: 143 files, 2189 passed, 2 skipped; lint 0 errors and 17 warnings.
- `npm run check:intent`: FAIL on the owed live check only, 55 files and 1732 lines.
- Mutants M28, M6, M14, M58a, M58b, M26, M27a, M27b, M46, NH1 and Mscan, each on the full suite, with the results in the table above. They match the reviewer.
- Partway through, Claude Code stopped the background run for low memory, leaving M27a applied to `scripts/scan-lib.mjs`.
  - I checked that the diff was exactly that mutant, then restored the file from its pre-mutation copy; the tree was clean.
  - I then re-ran M27a, M27b, M46, NH1 and Mscan in the foreground.
- `git status --short` was clean at the end.

**Second reading:** a fresh reviewer, given only the spec, the plan and the hunk list. Its answers are recorded under each hunk above.

**Taken on trust:**
- the Progress counts from before the rebase;
- the rebuilt M6/M14/M58/M27 matching round 1's intent;
- the `maintainers.yml` hash being the owner's (round 1 checked it).

# Round 1 (history)


verdict: rework
tier: reviewed
reviewed-commit: 96c2b3e5b999976063a3163d2cd3512e6d27f1ba
round: 1
sampled: (set by the round that attests or escalates)
run: auto
live-check: owed
diff-read: not-needed

- **Tier: Reviewed.** The path table puts the diff there: it touches `REVIEW-POLICY.md`, `.claude/skills/**`, `.claude/agents/**` and `.codex/agents/**`.
- **Verdict: `rework`.** Six findings are "Needs rework:". F4, F7 and the second reading's H7b, H7c and H11 are "Needs decision:", so the auto run stops for the owner.
- No finding is HIGH or CRITICAL.

## The change

- **`maintainers.yml`** (new): `eric` with one `sha256:` email hash and the computers `old-lenovo,new-lenovo`. No address appears anywhere. (B1)
- **`scripts/maintainers-lib.mjs`, `maintainers-io.mjs`, `whoami.mjs`, `npm run whoami`:**
  - the list parser, which rejects a plain email, a bad handle and a bad label;
  - `hashEmail`;
  - `resolvePerson`, with separate messages for each failure;
  - the UTC minute stamp and the B4 grammar. (B1–B4, AC1)
- **`scripts/intent-check-lib.mjs`, `check-intent.mjs`:**
  - `parseGate` accepts the two B4 forms beside the two old forms, and checks the person against the list;
  - new `holderProblem`, `deliveredProblem` and `checkNamedFields`;
  - the check uses the union of `main`'s and the tree's lists. (B4, B5, AC2)
- **`scripts/scan-lib.mjs`, `sdlc-scan.mjs`:** metadata problems now cover an unknown person, a bad `holder:` and a bad `delivered:`. (B5)
- **`scripts/deliver-lib.mjs`, `deliver.mjs`** (460 lines, down from 471): (B6, B14, AC3, AC6)
  - `insertAfterKey`;
  - `delivered: <stamp> <who>`, and a `by-agent <who>` live check;
  - `commitAccepted` takes the intent's own `live-check/` files;
  - whoami is resolved at `start`, and the subject reads `; delivered by <who>`.
- **`scripts/holder-lib.mjs`, `holder-io.mjs`, `hold.mjs`, `npm run hold`, `spawn-intent.mjs`, the metadata template:**
  - `holderVerdict` and `setHolder`;
  - `hold -- <id> [--check]`;
  - spawn refuses another holder's intent, and takes an empty holder on `main` first. (B9–B11, AC5)
- **`scripts/queue.mjs`, `queue-lib.mjs`:** each row carries `holder` as `main` records it. (B10)
- **`tools/orchestrator/*`:**
  - `gateWrite` takes only a self-written B4 stamp, and a gate write without whoami is refused with 409;
  - injectable `now` and `whoami`;
  - `autoLaunch` takes `holding`, so Auto is disabled and refused for another holder's intent;
  - the page shows the holder. (B7, B10, AC4, AC5)
- **Docs, skills and agents:**
  - "a maintainer" where the text said "owner";
  - the B4 forms, whoami, the holder, B12, the committed live-check copy, and `delivered:`. (B3, B8, B12, B13)
- **New tests:** `gate-forms-docs.test.mjs`, `intent-check-named.test.mjs` (with the AC7 fixture), and the `maintainers-lib`, `maintainers-io`, `holder-lib` and `holder` tests. Seven existing test files were updated.
- **§110's own metadata:** `status: in-review`, `auto_round: 1`, Progress. Its gates stay in the old form (AC7, as amended).

## Read before approving

Each hunk is quoted in the reviewer's words, then followed by the second reading's answer. The second reader was given only the spec, the plan and the hunk list.

1. `REVIEW-POLICY.md:150-156`: the evidence is "not committed as they are; the coordinator commits a copy". Right per B13. **Second reading: agrees.**
2. `REVIEW-POLICY.md:167-177`: the committed copy (`live-check/result.md` with paths scrubbed, the fewest screenshots ≤1280 px, ≤3 MB, no recordings). B13 word for word. **Second reading: agrees.** LOW: "A private claude.ai page cannot be shared between co-owners" is too strong; better "is private to the account that published it".
3. `REVIEW-POLICY.md:187-195`: who records `live_checked`, in the B4 forms, and any maintainer may approve (B12). **Second reading: objection.**
   - It omits B12's confirming yes when another person holds the intent.
   - It mixes "your approval" and "owner-only".
   - A branch cut before §110 rejects the B4 form (= F4).
4. `REVIEW-POLICY.md:206-212`: "a maintainer explicitly asks" for a merge or a push. Matches the intent's co-owner decision. **Second reading: agrees.**
5. `REVIEW-POLICY.md:225-232`: deliver accepts the intent's own `live-check/` files (B14), matching `deliver-lib.mjs:112`, with M30 and M31 killed. **Second reading: agrees on the hunk,** but the live-check skill's own precondition (`SKILL.md:28-30`) was not updated (F10).
6. `REVIEW-POLICY.md:241-247`: `delivered:`, and the subject names the person (B6). M38 and M35 are killed. **Second reading: agrees.**
7. `.claude/skills/auto/SKILL.md:39-56`: the whoami and hold preconditions, and the four forms. The last sentence contradicts the one before it (F1). **Second reading: objection.**
   - (a) The whoami-failure sentence and the hold check are joined as one precondition; split them.
   - (b) The same contradiction as F1 (H7b).
   - (c) `/auto` resuming an intent that was already spawned never takes an empty holder (H7c).
8. `.claude/skills/auto/SKILL.md:61-70`: the `auto_authorized` B4 form, as an example that parses. **Second reading: agrees on the form.** It is written on the branch after spawn, which runs into the pre-§110 branch risk (F4). "The owner's new message" is left over.
9. `.claude/skills/auto/SKILL.md:125-131, 147-155`: the B4 forms for `spec_accepted` and `plan_approved`, both written on `main`. **Second reading: agrees.** LOW: leftover "owner" wording.
10. `.claude/skills/deliver/SKILL.md:20-26, 38-53`: a maintainer's request, and who delivered. Matches `deliver.mjs:121-123`; M37 killed. **Second reading: agrees.** LOW: two steps are numbered "5", and "owner" is left over.
11. `.claude/skills/intent/SKILL.md:78-84, 97-103`: `/intent` sets `holder:` (B9). **Second reading: agrees, with one risk (H11).** A draft left uncommitted is moved into the branch by spawn, so the branch commits `holder:`, which the plan forbids.
12. `.claude/skills/live-check/SKILL.md:37-43, 96-116, 119-125`: B13's copy and its commit, and the `live_checked` form. **Second reading: agrees on B13.**
    - The `live_checked` form has the pre-§110 branch risk (F4).
    - It omits B12's yes.
    - The precondition at :28-30 is not updated (F10).
    - It doesn't say whether a rerun replaces the old `step-*.png` files.
13. `.claude/skills/spawn/SKILL.md:31-50`: spawn refuses another `<handle>@<computer>` and takes an empty holder (B10, B5). M47 and M48 are killed. **Second reading: agrees.** LOW: "the owner's explicit request".
14. The live-checker and reviewer agents (`.claude` and `.codex`): the 1280 px viewport, and "a maintainer's approval". **Second reading: agrees.** LOW: the reviewer files still say "the owner's to clear".

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | findings (1): F1 |
| 2 | Type check | pass (the branch's script and `main`'s script both PASS) |
| 3 | Rulebook fidelity | not run: a process change |
| 4 | Tests prove the rule | findings (4): 58 mutants, 48 killed, 10 survived (F2, F3, F5, F6; M5, M18 and M24 are near-equivalent) |
| 5 | Boundary and conventions | pass |
| 6 | Numbers in prose | pass |
| 7 | Documentation | findings (2): F8, F4 |
| 8 | Guardrails and hygiene | pass: lint cap 17; no `innerHTML`; Host and Origin checks untouched |
| 9 | Repository footguns | not run |
| 10 | Architecture | pass, with a nit: `holder-lib` imports `insertAfterKey` from `deliver-lib` |

## Type check

```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: PASS (intent 110, feature)
  note:  50 file(s), 1541 line(s) changed outside intents/.
```

`main`'s script run against the branch, from the main checkout, also gives PASS with 50 files and 1541 lines.

## Findings

- **F1, MEDIUM. A contradiction in `.claude/skills/auto/SKILL.md:46-48`.**
  - The sentence "If a maintainer other than the holder asked and the intent is held, … ask for a confirming yes" contradicts "If another person holds the intent, stop" and B10.
  - **Needs rework:** delete it. The second reading's H7b asks whether to delete it or narrow it; see the decisions below.
- **F2, MEDIUM. The holder source in `scripts/queue.mjs:75` is untested.**
  - M28 survives: taking the holder from the branch's metadata instead of `main`'s is not caught.
  - **Needs rework:** a test where `main` and the branch disagree, and the row shows `main`'s holder.
- **F3, MEDIUM. The union of the two maintainer lists is unpinned** (`scripts/check-intent.mjs:166-167`, `maintainers-lib.mjs:48`).
  - M6, M14 and M58 survive.
  - **Needs rework:** a `unionPeople` unit test, and a throwaway-repo `check-intent.mjs` run where `main` and the branch list different computers.
- **F4, MEDIUM. Gates written on a branch cut before §110.**
  - After the merge, the skills tell agents to write B4 values into a worktree's `metadata.yml`.
  - A branch cut before §110 (today §108 and §109) carries the old `GATE_RE`, so its own `check:intent` fails on them until it is rebased. `deliver` runs `main`'s script, so it is unaffected.
  - The second reading found the same.
  - **Needs decision:** (a) one line in "The marker", `/auto` and `/live-check`: on such a branch, rebase first or write the old form; (b) accept it, and rebase §108 and §109 right after the merge.
- **F5, LOW. The scan's unknown-person check is untested** (`scripts/scan-lib.mjs:25`, `sdlc-scan.mjs:109`).
  - M26 and M27 survive.
  - **Needs rework:** a `bob@desk` gate in the `metadataProblems` test.
- **F6, LOW. `hold` without a computer name is untested** (`scripts/hold.mjs:28`).
  - M46 survives.
  - **Needs rework:** a test with `heraklios.computer` unset, expecting exit 1, the message, and `main` unchanged.
- **F7, LOW. `hold --check` when `main` has no folder** (`scripts/hold.mjs:30` and the `/auto` precondition).
  - `hold --check` exits 1 in that case, so `/auto` stops; spawn warns and skips.
  - **Needs decision:** (a) treat it as free, with a warning, like spawn; (b) keep stopping `/auto`.
- **F8, LOW. Leftover `<date>` placeholders.**
  - `.claude/skills/spec/SKILL.md:73`, `build-plan/SKILL.md:76`, `CLAUDE.md:113` and `sdlc.md:22,97` still say `<date>`.
  - **Needs rework:** change them to `<stamp>`, and optionally add them to `OLD_FORM`.
- **F9, LOW, worth a look. `scripts/spawn-intent.mjs:118`.**
  - A failed holder take warns, and the branch is still created.
  - `claimHolder` runs before the "path exists" refusal.
- **F10, LOW (second reading). The live-check skill's precondition is not updated** (`.claude/skills/live-check/SKILL.md:28-30`).
  - It still lists only `review.md`, `metadata.yml` and `konmari.md`, so a second `/live-check` for the same round would fail its own precondition.
  - **Needs rework:** add "or files under its `live-check/`".
- **F11, LOW (second reading).** **Needs rework:**
  - renumber the deliver skill's two step 5s;
  - change the remaining "owner" wording to "maintainer" in the touched hunks (auto 61-70, 125-131, 147-155; deliver; spawn; the reviewer agents);
  - in `REVIEW-POLICY.md` hunk 2, change "cannot be shared" to "is private to the account that published it";
  - split the joined precondition sentence in `/auto` (H7a).
- **H7c, decision (second reading).** `/auto` resuming an intent that was already spawned never takes an empty holder. **Needs decision:** (a) `/auto` takes an empty holder itself (`npm run hold`); (b) leave it empty.
- **H11, decision (second reading).** `/intent` sets `holder:`, but a draft left uncommitted is moved into the branch by spawn, and the branch commits it. **Needs decision:** (a) `/intent` always commits the draft on `main`; (b) leave `holder:` empty when the draft stays uncommitted.
- **LOW, near-equivalent surviving mutants:** M5, M18 and M24. Worth a look.

## Not checked

- `tools/orchestrator/public/app.js` in a real browser: the confirm text, "(held by …)", and the disabled Auto with its reason. This makes the live check owed (rule 3).
- A real gate click through `npm run orchestrator`, with the real runner and `cloneWhoami`.
- `npm run whoami` in a linked worktree of a real clone.
- The live-check skill's B13 copy (scrubbing, scaling, the cap). It is prose, with no tool behind it.
- `sdlc-scan.mjs` reads only the tree's list, not the union.
- The "130 files, 2070" baseline.
- `npm run e2e`: not run, because no `src/` or `e2e/` path is touched.

## Live check

**Owed:** rule 3 (the orchestrator page and the real server, runner and whoami).

**Setup** (agent, in a disposable clone):
- Clone the repo to a temp folder and set its push URL to `DISABLED`.
- Check out `main` at the reviewed commit and run `npm ci`.
- Set a test email, and `heraklios.computer desk`.
- In `maintainers.yml`, list `tester <hash> desk,laptop`.
- Create two probe intents and commit them on the clone's `main`:
  - `990-live-a`: a free draft;
  - `991-live-b`: `holder: tester@laptop`, accepted.

**Steps:**
1. **[agent] whoami.**
   - `npm run whoami` should print `tester@desk`, in the clone and in a linked worktree.
   - With the computer setting unset, it should print the "no computer name" message and exit 1.
2. **[agent, owner judges] A gate click.** Run the orchestrator on port 5398. On §990, press "Record intent_accepted".
   - The confirm text should name the current UTC time and `tester@desk`.
   - The commit should read `intent_accepted: <YYYY-MM-DDTHH:MMZ> tester@desk` with `status: accepted`.
   - Take screenshots of the confirm and the row.
3. **[agent] §991 is held by someone else.**
   - Its row should read "main (held by tester@laptop)".
   - Auto should be disabled, with the reason "held by tester@laptop" and `npm run hold -- 991`. Do not click Auto.
   - Spawn should be refused, and no worktree or branch created.
4. **[agent] No computer name.**
   - Stop the orchestrator (only the one you started), unset `heraklios.computer`, then restart it and reload the page.
   - The gate's confirm should say "(not set up: it will refuse)".
   - Accepting should give the 409 "no computer name", with nothing written.
   - Never launch a Claude session.

## Verified myself vs. taken on trust

**Reviewer:**
- `npm run verify` exited 0: 134 files, 2122 passed, 2 skipped; lint 0 errors, 17 warnings.
- `check:intent` passed, with the branch's script and with `main`'s.
- An email search over the diff and every commit message found only test fixtures. The real address appears 0 times, and the hash matches.
- The branch's `parseGate`, `holderProblem` and `deliveredProblem` were run over every `metadata.yml` in main, §110, §108 and §109: 0 malformed.
- `deliver.mjs` is 460 lines, and whoami is resolved in `checkStart`.
- No Host or Origin line was touched.
- 58 mutants, each with backup and restore by copy, on the full suite: 48 killed, with the catching tests listed in the reviewer's run.
- A throwaway clone with the push URL set to `DISABLED` gave PASS for `eric@new-lenovo` and FAIL for `eric@nas`, and showed whoami's two outcomes.

**Coordinator, re-run:**
- `npm run verify`: 134 files, 2122 passed, 2 skipped; lint 0 errors, 17 warnings.
- `npm run check:intent`: PASS, 50 files, 1541 lines.
- Surviving mutants, each on the full `npx vitest run` and restored by copy: **M5, M6, M14, M58, M18, M24, M26, M27, M28 and M46 all survived** (2122 passed). This matches the reviewer.
- `git status --short` was clean afterwards.

**Second reading:** a fresh reviewer, given only the spec, the plan and the hunk list. Its answers are recorded under each hunk, and its new points are F10, F11, H7c and H11.

**Taken on trust:** the Progress baseline counts, and the order of the commits.
