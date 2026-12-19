<!-- generated-by: heraklios/review@0.3.0 -->
# §110 review: two co-owners; each person, gate and delivery is named, and each intent has a holder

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
