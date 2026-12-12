<!-- generated-by: heraklios/review@0.2.0 -->
# §85 review — A Unity shell hosts the engine through its supported entry, with a parity gate

verdict: escalate
tier: reviewed
reviewed-commit: 9529c863d7467f58080eba3b9ab4239ed05ff890
round: 4
sampled: no
run: manual
live-check: owed

Tier: Reviewed, set by input 2 (`review_tier: reviewed` in `metadata.yml`).
The path table alone gives Attested; no CRITICAL or HIGH finding.

Why a round 4: the owner asked for it by hand after the `/auto 85` ship
dry-run stopped on `unreviewed-changes: ffe488f (.gitignore)`. The auto run
had used its three rounds, so this round is `run: manual`. It covers
`8f85240..9529c86`. Besides `ffe488f`, those commits touch only this intent's
`review.md`, `metadata.yml` and `konmari.md`, or are the KonMari commits that
`konmari.md` lists and round 3's `## KonMari check` re-ran.

Verdict: escalate. No finding needs rework or a decision. Reviewed tier: the
owner reads the delta (the two `.gitignore` lines below). Round 1's 16-19 stay
open for that read, as in round 3. The live check is owed and already
recorded (`live_checked: 2026-12-12`, `c6433f8`), and the commit under review
predates it, so the check ran with the ignore line in place.

Sampling: `npm run sdlc:scan -- --sample-due manual --exclude 85` →
"nth attested manual change = 16, every 5, sampled: no".

## Passes
| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | findings (1). `ffe488f` adds `unity/Heraklios/ProjectSettings/PackageManagerSettings.asset` to `.gitignore`. That serves spec B4's sentence ("`git status` stays clean after setup, … a Play session"), and plan.md:162 assigns `.gitignore` "the B4 list". The file is not one of B4's listed entries, though: finding 22 |
| 2 | Type check | pass. `check:intent` PASS (below) |
| 3 | Rulebook fidelity | pass. No rule logic in the delta |
| 4 | Tests prove the rule, not only pass | pass. No behavioural line in the delta (a `.gitignore` entry and a comment), so no mutant to enumerate. Round 2's kills, re-run after KonMari in round 3, stand on unchanged code |
| 5 | Engine/presentation boundary and conventions | pass. No `src/`, `scripts/`, `unity/`, `e2e/` or config change besides `.gitignore` |
| 6 | Numbers in prose | pass. The comment's date (2026-12-12) is the live check's date, and the commit's author date matches |
| 7 | Documentation | pass. Nothing user-facing changed |
| 8 | Guardrails and hygiene | pass. Lint 17 warnings, cap 17; no dependency; the ignore rule matches exactly one path, the untracked file (`git check-ignore -v` → `.gitignore:35`); no tracked file is ignored by it |
| 9 | Repository-specific footguns | pass. `main` (c58068b) is an ancestor of HEAD; `git status --short` clean |
| 10 | Architecture | pass. No module change. `konmari.md` was checked in round 3 and is unchanged since |

## Type check
```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: PASS (intent 85, feature)
  note:  110 file(s), 7209 line(s) changed outside intents/.
```

## Findings

### New this round
22. **LOW** `.gitignore:35` (pass 1): the new entry is not in spec B4's list.
    It does what B4's sentence asks for (Unity writes the file the first time
    it opens the project, so without the entry `git status` is dirty after a
    Play session). The list is the spec's example of what to ignore, so this
    does not change what the spec means. Worth a look; no amendment needed
    unless you want the list to be exhaustive.

### Still open from round 1, for the owner's diff read (unchanged code, not rework)
16-19 as in round 3 (history below): the `EngineWorker.cs` main-thread
counter that cannot become non-zero (16), `save` skipping `ErrorOf` (17),
`RunParity` building script source from two integers (18), and the recorded
divergences from B1, assumption 8, the stamp and B16 (19). All are LOW and
"Worth a look".

### Resolution
Round 4 → escalate. Nothing to rework. Read the two-line delta and 16-19, then
`/deliver 85`.

### Mutants (pass 4)
None: the delta has no behavioural line. Survived: none.

## Not checked
- Whether Unity writes any other untracked file on a later open, an editor
  upgrade or a player build. Only the owner's live check (step 11:
  `git status --short` → nothing) covers this, and it ran once, on
  6000.6.12f1.
- e2e not run: the delta touches no `src/scenes`, `src/ui`, `src/main.ts` or
  `e2e/` path. Round 1's 81/81 stands.
- Unity parity gates not re-run: no bundle input, C# or engine source changed
  since round 3. The owner's live check ran `npm run unity:parity` (step 7).
- Round 1's and round 3's Not-checked items carry over unchanged.

## Live check
- owed: rule 1 (the branch diff touches `vite.config.ts`) and rule 3 (the
  Unity editor runtime), as in round 3.
- recorded: `live_checked: 2026-12-12 by-agent` (`c6433f8`), on the owner's
  word that all 11 steps of round 3's `## Live check` passed. That check ran
  after `ffe488f`, the only non-record change this round, so nothing is owed
  again. The steps are unchanged (round 3, below).

## Verified myself vs. taken on trust
Reviewer (this session, by hand; worktree `heraklios-wt/85-unity-shell`, HEAD 9529c86):
- `git log 8f85240..HEAD` with each commit's files: c0c44d6, 8968139 (review.md);
  eeb074b, 0533ccd (the KonMari tidy-ups that `konmari.md` lists); 3186d7e
  (konmari.md); eb20d52, e512a28, 35fba41, c6433f8, 23f3336, 9529c86
  (metadata.yml); ffe488f (.gitignore, +2). Nothing else.
- `git show ffe488f` → the comment line and the one path, as above.
- `git ls-files unity/Heraklios/ProjectSettings` → 23 tracked files, without
  `PackageManagerSettings.asset`. `git check-ignore -v` on it →
  `.gitignore:35`.
- `npm run verify` → exit 0; `Test Files 123 passed (123)`;
  `Tests 1968 passed | 2 skipped (1970)`; lint
  `✖ 17 problems (0 errors, 17 warnings)`. Same counts as round 3.
- `npm run check:intent` → exit 0, PASS (above).
- `git merge-base --is-ancestor main HEAD` → true. `git status --short` →
  empty.
- `npm run sdlc:scan -- --sample-due manual --exclude 85` → sampled: no.

Taken on trust: the owner's live check (recorded on their word), and
everything rounds 1-3 took on trust.

# Round 3 (history)

- verdict: escalate
- tier: reviewed
- reviewed-commit: 8f85240fb1931e0abaee508782e60388e5b7a5a3
- round: 3
- sampled: no
- run: auto
- live-check: owed

Tier: Reviewed, set by input 2 (`review_tier: reviewed` in `metadata.yml`).
The path table alone gives Attested; no CRITICAL or HIGH finding.

Verdict: escalate. Round 2's findings 20 and 21 are resolved, and nothing
changed behaviour this round: the only code change since 3af171c is
whitespace (`git diff -w 3af171c HEAD -- src` is empty). Verify is green with
round 2's counts. No finding needs rework or a decision; 16-19 stay open for
the owner's diff read. Reviewed tier with no rework: the owner reads the diff,
then runs the live check.

Sampling: `npm run sdlc:scan -- --sample-due auto --exclude 85` prints
"nth attested auto change = 24, every 3, sampled: yes", but it counts
`attest` verdicts only; this verdict is `escalate` and the owner reads the
diff, so `sampled: no`.

## Passes
| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass. Since 3af171c: spec.md B16 carries the owner's amendment (731a3d4, applied by the coordinator on the owner's "accept 6 hexes", quoted in the spec); plan.md only gains a Progress entry at its end (`plan.md:689-694`), below `## Progress` (`:536`); metadata.yml changes only `auto_authorized` and `auto_round`. 19 stays open for the owner |
| 2 | Type check | pass. `tsc -b` in `npm run verify` exits 0; `check:intent` fails only on the owed live check, the owner's to clear |
| 3 | Rulebook fidelity | pass. No rule logic in the delta |
| 4 | Tests prove the rule, not only pass | pass. The delta has no behavioural line (one whitespace-only test line), so no mutant to enumerate; round 2's 22 kills stand on unchanged code |
| 5 | Engine/presentation boundary and conventions | pass. No `src/`, `scripts/`, `unity/`, `e2e/`, `vite.config.ts` or `package.json` change besides the indentation |
| 6 | Numbers in prose | pass. "up to 6 hexes" reproduces (below) |
| 7 | Documentation | pass. Nothing changed; live check step 4 already said "up to 6 hexes" |
| 8 | Guardrails and hygiene | pass. Lint 17 warnings, cap 17, on branch and main; no new dependency |
| 9 | Repository-specific footguns | pass. main c58068b is an ancestor of HEAD; no remote branch |
| 10 | Architecture | pass. No change |

## Type check
```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: FAIL (intent 85, feature)
  error: A live check is owed and not recorded. Do the steps in intents/85-unity-shell/review.md → ## Live check, then set live_checked: <date> in intents/85-unity-shell/metadata.yml.
  note:  110 file(s), 7213 line(s) changed outside intents/.
exit: 1
```
The only error is the owed live check: the owner's to clear, not rework.

## Findings

### Round 2 findings, resolution
20. Resolved. Spec half: the owner's amendment (`spec.md:324-327`) reads "a
    listed move may cover up to 6 hexes (the light cavalry's movement
    allowance)", which is accurate: the demo (seed 1, 51 steps: landMove 9,
    endPhase 37, landAttack 3, answerAdvance 1, answerRetreat 1) has one
    mover, `p0u4` (`cavalerie-legere`), whose moves measure 6, 5, 5, 3, 6, 6,
    6, 2, 1, max 6, matching `src/data/units.ts:96` `movement: 6`; it ends on
    `answerRetreat` to (41,-10). Plan half: the appended Progress entry
    (`plan.md:689-694`) states the same; the earlier wrong sentence
    (`plan.md:661-662`) is left as written and corrected below it, as
    Progress entries are.
21. Resolved. `src/engine/hostJson.test.ts:49`: `);` is indented to match
    `return JSON.stringify(`; whitespace only.

### Still open from round 1, for the owner's diff read (unchanged code, not rework)
16. **LOW** `unity/Heraklios/Assets/Heraklios/Host/EngineWorker.cs:180-184`:
    the "main thread made 0" counter cannot become non-zero (`Invoke` is
    private and only the worker loop reaches it), so AC8's thread line always
    passes; the real guarantee is the encapsulation. Worth a look.
17. **LOW** `EngineWorker.cs:218`: `save` results skip `ErrorOf`, so a
    `{ok:false}` from `save()` would come back as a value. The shell never
    calls `save` today. Worth a look.
18. **LOW** `EngineWorker.cs:201`: `RunParity` builds script source from two
    formatted integers: safe, but against B10's "C# never builds script
    source from data". Worth a look.
19. **LOW** (pass 1) Divergences recorded in Progress, the owner's to accept:
    the project was opened with `-projectPath` rather than created with
    `-createProject` (B1 "created clean"); the Unity lookup tries the
    versioned path before `PATH` (assumption 8's reverse order); the stamp is
    prepended rather than `define`d; B16's "one step at a time" became
    multi-hex moves (its hex count now settled by 20). Worth a look.

### Resolution
Round 3 → escalate. No finding needs rework or a decision; 16-19 are for the
owner's diff read.

### Mutants (pass 4)
None run this round: the only changed `src/` line is whitespace and there is
no other code delta. Survived: none. Round 2's kill list (H5, H6, H8, H10,
H11, H12, B4, B6, D2-D6, D9, T6, G3-G5, N1-N4) stands on identical code.
Carried from round 1, not re-run: H9 (equivalent), S8 (contrived), G1 and G2
(not targeted).

## Not checked
- e2e: not needed this round, not run. `git diff --stat 3af171c HEAD`
  touches none of `src/scenes`, `src/ui`, `src/main.ts`, `e2e/`,
  `vite.config.ts`. Round 1's e2e (a6df068) passed 81/81, and the
  coordinator's re-run in round 1 passed 81/81.
- Unity parity gates not re-run (`npm run unity:parity`, `--unity`): no
  bundle input, C# or engine source changed; round 1's MATCH stands.
- Round 1's Not checked items carry over: the Unity editor runtime (AC12);
  `PlayStampHook`/`BuildStampHook` on a stale bundle; the dev server with
  `Library/` populated; AC9's full rebuild-then-run; a real `unity:setup`
  NuGet restore; `-createProject` versus the opened project; the licence note
  beyond its line count; whether `unit-status-markers.spec.ts:186` is flaky;
  the 2026-11-25 Unity 2020.3 compile.

## Live check
- owed: rule 1 (the branch diff touches `vite.config.ts`) and rule 3 (Not checked: the Unity editor runtime, the stale-bundle refusals, the dev server once `Library/` is populated). The smoke suite cannot stand in: the change is new and not browser code.
- steps, in `C:\Users\eric\src\heraklios-wt\85-unity-shell`, one heavy process at a time:
  - **A. The Unity shell (AC12)**
    1. Close any browser or dev server; run `npm run unity:setup` once.
    2. Unity Hub: Add → `unity/Heraklios`, open with 6000.6.12f1 (`D:\Unity\Editors\6000.6.12f1`), open `Assets/Scenes/Shell.unity`.
    3. Press Play.
    4. Click "Run demo".
    5. Click "New game", click a red unit, click a yellow hex, then "End phase".
    6. Exit Play. Append a comment line to `src/engine/hex.ts` without rebundling, press Play; then remove the line.
    7. Close Unity; `npm run unity:parity`. Optionally, with `HERAKLIOS_UNITY="D:\Unity\Editors\6000.6.12f1\Editor\Unity.exe"` set for that command, `npm run unity:parity -- --unity`.
  - **B. The web game is untouched**
    8. With Unity closed, `npm run dev` (worktree port 5285).
    9. Start a seeded test-mode game from the Menu and move a unit.
    10. Save any file under `unity/` unchanged (for example `unity/THIRD-PARTY.md`).
    11. Stop the server; `git status --short`.
- you should see: (3) no console errors; the panel shows the engine stamp, the protocol and "engine ready"; (4) the red light cavalry `p0u4` making nine moves east of up to 6 hexes each, two attacks on `p1u13`, an advance answer, an attack on `p1u2`, then a retreat question with its option hexes in orange for about 2 s, answered to (41,-10), and "demo finished after 51 steps"; (5) destinations in yellow, and during each call "Engine working… <method> <ms>" with clicks doing nothing; (6) Play refused with "Play refused. unity-bundle: engine bundle is stale: … Run: npm run unity:bundle"; (7) `PARITY OK`, and with `--unity` `PARITY OK (Unity player)`; (8) the menu at `/` and the map editor at `/map-editor.html`, no dependency-scan error in the terminal; (9) the unit moves; (10) no page reload; (11) nothing listed. Record `live_checked:` only if all of A and B behave so.

## Verified myself vs. taken on trust
Reviewer (`heraklios-reviewer`, worktree, HEAD 8f85240; main c58068b an ancestor, no remote branch):
- `git diff --stat 3af171c..HEAD` → 5 files (metadata.yml, plan.md, review.md, spec.md, `src/engine/hostJson.test.ts` 1+/1-); `git diff -w 3af171c HEAD -- src` empty. Read the spec, plan and metadata diffs in full; the plan edit is append-only below Progress.
- `npm run verify` → exit 0; `Test Files 123 passed (123)`, `Tests 1968 passed | 2 skipped (1970)`; lint `✖ 17 problems (0 errors, 17 warnings)`; cap 17 on branch and main.
- `npm run check:intent` → exit 1, FAIL on the owed live check only (above).
- Measurement (scratch script, vite `ssrLoadModule`, the real `findDemo`, replayed): seed 1, 51 steps, counts as above, one mover `p0u4:cavalerie-legere`, move lengths 6,5,5,3,6,6,6,2,1, max 6, last action answerRetreat to (41,-10); `src/data/units.ts:96` `movement: 6`.
- `git status --short` empty before and after; no mutants applied.

Coordinator, re-run (worktree, HEAD 8f85240):
- **Coordinator, re-run:** `npm run verify` → exit 0; `Test Files 123 passed (123)`; `Tests 1968 passed | 2 skipped (1970)`; lint `✖ 17 problems (0 errors, 17 warnings)`. Matches.
- **Coordinator, re-run:** `npm run check:intent` → exit 1, `type-check: FAIL (intent 85, feature)`, the owed live check the only error, `110 file(s), 7213 line(s) changed outside intents/`. Matches.
- **Coordinator, re-run:** `git diff -w 3af171c HEAD -- src` → empty (0 lines). Matches.
- **Coordinator, re-run:** the demo measurement → `seed 1 steps 51 {"landMove":9,"endPhase":37,"landAttack":3,"answerAdvance":1,"answerRetreat":1}`, `movers p0u4:cavalerie-legere`, `move lengths 6,5,5,3,6,6,6,2,1 max 6`, `last {"kind":"answerRetreat","hex":{"q":41,"r":-10}}`. Matches.
- No mutant surviving or newly claimed killed this round, so none re-run. `git status --short` empty.

Taken on trust: round 1's Unity parity, AC7, AC9 and e2e results, round 2's mutant kills (code unchanged since), and everything rounds 1-2 took on trust.

## KonMari check

KonMari ran on base c0c44d6 (§85's `plan_approved` 2026-11-23 is after §61's
merge 8190d41, 2026-11-10). `konmari.md` (3186d7e): `outcome: kept`, two
tidy-ups: eeb074b (`hostJson.ts` uses `hex.ts`'s `parseHexKey` instead of a
local `pair()` that duplicated it) and 0533ccd (`unity-demo-lib.mjs` drops a
one-use alias `const unit = leader`). No C# touched; no size-baseline file
touched (neither file is budgeted); no proposed refactor intent.

- **Coordinator, re-run:** `npm run verify` at 3186d7e → exit 0; `Test Files 123 passed (123)`; `Tests 1968 passed | 2 skipped (1970)`; lint `✖ 17 problems (0 errors, 17 warnings)`. Test count unchanged, warnings unchanged.
- **Coordinator, re-run:** `npm run check:intent` → exit 1, the owed live check the only error; `110 file(s), 7207 line(s) changed outside intents/` (7213 before: the tidy-up removed 6 lines).
- **Coordinator, re-run:** e2e not needed: the tidy-up touches no `src/scenes`, `src/ui`, `src/main.ts` or `e2e/` path.
- **Coordinator, re-run:** every killed mutant in a file the tidy-up changed, re-applied by its recorded text through the backup-and-restore harness: H5, H6, H8, H10, H11, H12 (`hostJson.ts`) and D2, D3, D4, D5, D6, D9 (`unity-demo-lib.mjs`), all still KILLED (targeted), by the same tests as round 2. `git status --short` empty, no `.mutbak` left.
- **Coordinator, re-run:** the demo measurement after the tidy-up → seed 1, 51 steps, same action counts, mover `p0u4:cavalerie-legere`, move lengths 6,5,5,3,6,6,6,2,1, last `answerRetreat` to (41,-10). Unchanged.
- **Coordinator, re-run:** size baseline: no ceiling changed, none went up.

Reviewer's read (`heraklios-reviewer`, `git diff c0c44d6..3186d7e`, read-only): keep. Both files are new in this intent, so every touched line is the intent's own diff; `pair()` and `parseHexKey` (`hex.ts:71-74`) parse identically and every call site destructures at once, so `flattenBoard`'s JSON (field order and values) is unchanged; `unit` was the same object as `leader`; no test file, dependency or `eslint-disable` changed; `hostJson.ts` already imported from `./hex`, so no new module edge (principles 1, 2; 6 improved, 7-12 untouched); `konmari.md` is alone in its commit, `outcome: kept` matches `deliver-lib.mjs:232`'s pattern and the `## Tidied` bullets match `konmariCommits`. No finding.

# Round 2 (history)

- verdict: rework
- tier: reviewed
- reviewed-commit: 3af171cfb2c8687395a28cd163905e9c0aa22659
- round: 2
- sampled: no
- run: auto
- live-check: owed

Tier: Reviewed, set by input 2 (`review_tier: reviewed` in `metadata.yml`).
The path table alone gives Attested; no CRITICAL or HIGH finding.

Verdict: rework. Round 1's findings 1-5 and 7-15 are resolved: the 18 targeted
mutants and 4 mutants on the rework's own lines are all killed, and verify is
green. One new finding remains, prose only: "a listed move may cover up to 5
hexes" in the amended spec B16 and in the Progress correction is wrong, the
maximum is 6 (finding 20). The number came from round 1's finding 19 and went
into the owner-accepted wording; its spec half is above the Progress marker, so
it is "Needs decision:".

## Passes
| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass on the delta: the rework changes only tests, docs, one C# comment and the `DTO_FILE` constant; plan.md changes only under `## Progress`; the spec B16 edit (609b287) is the owner's amendment. Finding 19 stays "Worth a look" |
| 2 | Type check | pass: `tsc -b` inside `npm run verify` exits 0; `check:intent` fails only on the owed live check (the owner's to clear, not rework) |
| 3 | Rulebook fidelity | pass: no rulebook passage involved; the delta has no rule logic |
| 4 | Tests prove the rule, not only pass | pass: 18 round-1 survivors and 4 delta mutants killed; the new tests are independent (below) |
| 5 | Engine/presentation boundary and conventions | pass: no `src/` code changed outside `hostJson.test.ts` |
| 6 | Numbers in prose | findings (1): finding 20 |
| 7 | Documentation | pass: findings 12-14 fixed and accurate |
| 8 | Guardrails and hygiene | pass: lint 17 warnings, cap 17 on branch and main; `package.json` unchanged; no new dependency; one cosmetic nit (finding 21) |
| 9 | Repository-specific footguns | pass: drift, `combatResolution` and harness untouched; main c58068b is an ancestor; nothing pushed |
| 10 | Architecture | pass: `DTO_FILE` declared once (`scripts/unity-dtos-lib.mjs:19`), imported by the bundle, the CLI and the test (finding 15 fixed) |

## Type check
```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: FAIL (intent 85, feature)
  error: A live check is owed and not recorded. Do the steps in intents/85-unity-shell/review.md → ## Live check, then set live_checked: <date> in intents/85-unity-shell/metadata.yml.
  note:  110 file(s), 7213 line(s) changed outside intents/.
exit: 1
```
The only error is the owed live check: the owner's to clear (review skill step 1), not a rework finding.

## Findings

### New in round 2
20. **LOW** (pass 6) `intents/85-unity-shell/spec.md:324` ("a listed move may cover up to 5 hexes") and `intents/85-unity-shell/plan.md:661-662` ("A listed move covers up to 5 hexes, so the demo moves up to 5 hexes per action"). The demo (seed 1, 51 steps) replayed through `createHostJson()`: the 9 moves of `p0u4` measure 6, 5, 5, 3, 6, 6, 6, 2, 1 hexes, maximum **6**, the light cavalry's `movement: 6` (`src/data/units.ts:96`). Plan half: Needs rework: append a Progress correction (up to 6 hexes, the light cavalry's movement allowance). Spec half: Needs decision: replace "up to 5 hexes" with "up to 6 hexes (the light cavalry's movement allowance)" in the 2026-12-05 wording note of B16 and in the policy sentence's measured figures, as an owner amendment.
21. **LOW** `src/engine/hostJson.test.ts:49`: the closing `);` of `pushScenarioSave()` sits at column 0 inside the function body. Cosmetic; lint passes. Worth a look.

### Round 1 findings, resolution
1. H10: resolved. "refuses any id but the current listing, while that listing is current" (`listingId - 1`, `+1`, 999; byte-equal `state()`) kills it.
2. H5/H6: resolved. "a new game invalidates the previous listing" and "a load invalidates the previous listing" kill both (in the load test the `listingId` inequality does the work, the actions being equal).
3. H8: resolved. "load uses its seed: play on through a land attack…" (seeds 5 and 6, compared with `host.ts` `load`, the two final states differ) kills it.
4. D2-D6, D9: resolved. "follows the B16 policy at every step, from the first seed that qualifies" kills all six; D9 by `expect(demo.seed).toBe(1)` (the `if (demo.seed > 1)` branch cannot run while seed 1 is pinned: harmless).
5. B6: resolved. "asks git about every input, for both the commit and the dirty flag" (a recording spy) kills it.
6. Resolved by the owner's amendment 609b287; 36-40, 14-16 and 51 steps reproduce; its "up to 5 hexes" is wrong (finding 20).
7. Resolved by the correction at `plan.md:655`; its 14-16 and 36-40 reproduce, its "up to 5 hexes" does not (finding 20).
8. B4: resolved. "refuses when only the rebuilt stamp disagrees with the DTOs (a type-only change)" kills it.
9. H11/H12: resolved. "refuses an index outside the listing" asserts "no action at index" for -1, `length`, 1.5, NaN.
10. T6: resolved. "reads the Windows spelling of the variable, Path" kills it.
11. G3/G4/G5: resolved by three fixture tests. G1 and G2 stay as round 1 left them (a later guard throws anyway).
12. Resolved. "UNITY_VERSION is the editor version the Unity project is saved with" (kills N3); `docs/runbook.md:293-294` names the constant.
13. Resolved: the stale sentence is gone from `docs/runbook.md`.
14. Resolved: `BuildWindows.cs:45` reads "applied by Build() before each player build"; the only caller is `:24`.
15. Resolved: one declaration at `scripts/unity-dtos-lib.mjs:19`; N1, N2, N4 killed.
16. Not acted on; still Worth a look.
17. Not acted on; still Worth a look.
18. Not acted on; still Worth a look.
19. Divergences unchanged; still Worth a look. Its "up to 5 hexes per action" is corrected by finding 20.

### Resolution
Round 2 → stop for the owner: finding 20's spec half is a decision. Its plan half is a mechanical Progress correction; 21 is cosmetic.

### Mutants (pass 4)
Killed (killing test): H5, H6 ["a new game invalidates the previous listing", "a load invalidates the previous listing"]; H8 ["load uses its seed: play on through a land attack matches host.ts load with that seed"]; H10 ["refuses any id but the current listing, while that listing is current"]; H11, H12 ["refuses an index outside the listing"]; B4 ["--check > refuses when only the rebuilt stamp disagrees with the DTOs (a type-only change)"]; B6 ["--check > asks git about every input, for both the commit and the dirty flag"]; D2, D3, D4, D5, D6, D9 ["follows the B16 policy at every step, from the first seed that qualifies"]; T6 ["findTool > reads the Windows spelling of the variable, Path"]; G3 ["refuses an index signature beside properties"]; G4 ["refuses one class name for two different types, and accepts two of the same shape"]; G5 ["refuses one union name for two different unions"]; N1 `unity-dtos-lib.mjs:20` (drop `'..'` from the `DTO_FILE` root), N2 `:21` (wrong `DTO_FILE` path), N4 `unity-bundle.mjs:73` (`DTO_FILE + '.x'`) ["the engine bundle > stamps the protocol hash of the committed DTOs" and the `--check` tests]; N3 `unity-tools-lib.mjs:11` (`'6000.6.12f2'`) ["UNITY_VERSION > is the editor version the Unity project is saved with"].

Survived: none of the 22. Carried from round 1, not re-run: H9 (equivalent), S8 (contrived), G1, G2 (not targeted).

Test independence: the demo policy test does not import `chooseIndex` or `bestCavalryStep`; it re-derives each choice from the replayed facade (leader from the initial state by `typeId`, distance from `H.distance`, strictly better step, first listed wins). It shares only the tie-break (first listed, strict `>`), which the spec does not fix. "load uses its seed" compares against a direct `host.ts` `load`, and `finals.size === 2` stops a seed-insensitive equality from passing. None of the new tests is tautological.

## Not checked
- e2e not run this round: `git diff --stat a6df068 3af171c` touches none of `src/scenes`, `src/ui`, `src/main.ts`, `e2e/`, `vite.config.ts`. Round 1's e2e at a6df068 passed 81/81 (reviewer and coordinator).
- Unity parity gates not re-run (`npm run unity:parity`, `--unity`): the delta changes no C# behaviour (one doc comment), no bundle input and no engine source, only the `DTO_FILE` constant (N1, N2, N4). Round 1's MATCH results stand.
- Round 1's Not checked items carry over: the Unity editor runtime (AC12); `PlayStampHook` and `BuildStampHook` on a stale bundle; the dev server with `Library/` populated; AC9's full rebuild-then-run; a real `unity:setup` NuGet restore; `-createProject` versus the opened project; the licence note beyond its line count; whether `unit-status-markers.spec.ts:186` is flaky; the 2026-11-25 Unity 2020.3 compile.

## Live check
- owed: rule 1 (the branch diff touches `vite.config.ts`) and rule 3 (Not checked: the Unity editor runtime, the stale-bundle refusals, the dev server once `Library/` is populated). The smoke suite cannot stand in: the change is new and not browser code.
- steps, in `C:\Users\eric\src\heraklios-wt\85-unity-shell`, one heavy process at a time:
  - **A. The Unity shell (AC12)**
    1. Close any browser or dev server; run `npm run unity:setup` once.
    2. Unity Hub: Add → `unity/Heraklios`, open with 6000.6.12f1 (`D:\Unity\Editors\6000.6.12f1`), open `Assets/Scenes/Shell.unity`.
    3. Press Play.
    4. Click "Run demo".
    5. Click "New game", click a red unit, click a yellow hex, then "End phase".
    6. Exit Play. Append a comment line to `src/engine/hex.ts` without rebundling, press Play; then remove the line.
    7. Close Unity; `npm run unity:parity`. Optionally, with `HERAKLIOS_UNITY="D:\Unity\Editors\6000.6.12f1\Editor\Unity.exe"` set for that command, `npm run unity:parity -- --unity`.
  - **B. The web game is untouched**
    8. With Unity closed, `npm run dev` (worktree port 5285).
    9. Start a seeded test-mode game from the Menu and move a unit.
    10. Save any file under `unity/` unchanged (for example `unity/THIRD-PARTY.md`).
    11. Stop the server; `git status --short`.
- you should see: (3) no console errors; the panel shows the engine stamp, the protocol and "engine ready"; (4) the red light cavalry `p0u4` making nine moves east of up to 6 hexes each, two attacks on `p1u13`, an advance answer, an attack on `p1u2`, then a retreat question with its option hexes in orange for about 2 s, answered to (41,-10), and "demo finished after 51 steps"; (5) destinations in yellow, and during each call "Engine working… <method> <ms>" with clicks doing nothing; (6) Play refused with "Play refused. unity-bundle: engine bundle is stale: … Run: npm run unity:bundle"; (7) `PARITY OK`, and with `--unity` `PARITY OK (Unity player)`; (8) the menu at `/` and the map editor at `/map-editor.html`, no dependency-scan error in the terminal; (9) the unit moves; (10) no page reload; (11) nothing listed. Record `live_checked:` only if all of A and B behave so.

## Verified myself vs. taken on trust
Reviewer (`heraklios-reviewer`, worktree, HEAD 3af171c; main c58068b an ancestor):
- `npm run verify` → exit 0; `Test Files 123 passed (123)`, `Tests 1968 passed | 2 skipped (1970)`; lint `✖ 17 problems (0 errors, 17 warnings)`; cap 17 on branch and main.
- `npm run check:intent` → exit 1, FAIL on the owed live check only (above).
- `git diff --stat a6df068 HEAD` → 14 files; no scenes, ui, `main.ts`, e2e or `vite.config.ts`.
- The 18 rework mutants and N1-N4 through the backup-and-restore harness: all killed (targeted), tests as above.
- Measurements (vite `ssrLoadModule`, from scratch, no tracked file touched): seeds 1-5 armies apart 14, 16, 15, 15, 14; `p0u4` to its nearest enemy 37, 40, 38, 38, 36; `findDemo` seed 1, 51 steps (landMove 9, endPhase 37, landAttack 3, answerAdvance 1, answerRetreat 1), ending `{"kind":"answerRetreat","hex":{"q":41,"r":-10}}`; `p0u4` move lengths 6, 5, 5, 3, 6, 6, 6, 2, 1 (finding 20); Progress test counts reproduce.
- Greps: `Configure()` called only at `BuildWindows.cs:24`; one `DTO_FILE =`; the stale runbook sentence absent; `ProjectVersion.txt` `6000.6.12f1`.
- `git status --short` empty, no `.mutbak` left.

Coordinator, re-run (worktree, HEAD 3af171c):
- **Coordinator, re-run:** `npm run verify` → exit 0; `Test Files 123 passed (123)`; `Tests 1968 passed | 2 skipped (1970)`; lint `✖ 17 problems (0 errors, 17 warnings)`. Matches.
- **Coordinator, re-run:** `npm run check:intent` → exit 1, `type-check: FAIL (intent 85, feature)`, the owed live check the only error, `110 file(s), 7213 line(s) changed outside intents/`. Matches.
- **Coordinator, re-run:** the 18 rework mutants (H5, H6, H8, H10, H11, H12, B4, B6, D2, D3, D4, D5, D6, D9, T6, G3, G4, G5) and N1-N4, each backed up, applied by single-occurrence replacement, checked with `git diff --quiet`, tested, restored by copy: all KILLED (targeted), each by the test the reviewer names. Matches. `git status --short` empty, no `.mutbak` left.
- **Coordinator, re-run:** `src/data/units.ts:96` gives the light cavalry `movement: 6` (finding 20's source).

Taken on trust: round 1's Unity parity, AC7, AC9 and e2e results (the delta does not touch them), and everything round 1 took on trust.

# Round 1 (history)

- verdict: rework
- tier: reviewed
- reviewed-commit: a6df0681bd538055db168fe014ce3182a54b7b58
- round: 1
- sampled: no
- run: auto
- live-check: owed

Tier: Reviewed, set by input 2 (`review_tier: reviewed` in `metadata.yml`).
The path table alone gives Attested (`src/engine/**`, `scripts/**`, build
config); no CRITICAL or HIGH finding raises it further.

Verdict: rework. Everything the implementer claimed reproduced (verify,
check:intent, e2e, the .NET and Unity-player parity gates, AC7, AC9), but pass 4
left 22 mutants alive, three of them named by the plan ("ignore `listingId`",
"seed ignored when loading", a stale listing after a game change). Finding 6 was
a "Needs decision:"; the owner answered it on 2026-12-05 (below).

## Passes
| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | findings (1): the recorded divergences, for the owner's read (finding 19) |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | pass: no rulebook passage involved (spec "Sources": digital-only); no C# file decides a rule, it draws, hit-tests, routes clicks and compares hashes; demo choices come from `demo.json` |
| 4 | Tests prove the rule, not only pass | findings (7): findings 1-5, 8-11 |
| 5 | Engine/presentation boundary and conventions | pass: `hostJson.ts` and `parity.ts` import only engine and data modules; `GameState` shape, save format and undo untouched |
| 6 | Numbers in prose | findings (2): findings 6, 7 |
| 7 | Documentation | findings (3): findings 12-14 |
| 8 | Guardrails and hygiene | pass: lint 17 warnings, cap 17 on main and branch; no new npm dependency; NuGet pinned exactly; no `innerHTML` or `eval` of user text |
| 9 | Repository-specific footguns | pass: drift and `combatResolution` untouched; harness traces unchanged (parity MATCH against the unbundled Node reference) |
| 10 | Architecture | findings (1): finding 15 |

## Type check
```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: PASS (intent 85, feature)
  note:  110 file(s), 7029 line(s) changed outside intents/.
exit: 0
```

## Findings
1. **MEDIUM** `src/engine/hostJson.ts:220`: B9's core check (an apply naming any listing but the latest is refused) is unproven. Mutant H10 (`if (!listing)`) survived: any `listingId` is accepted while a current listing exists; `hostJson.test.ts:73` tries the stale id only while no listing exists. The plan names this mutant. Needs rework: in `hostJson.test.ts`, call `legal()`, then `applyLegal(listingId - 1, 0)` and `applyLegal(999, 0)` while that listing is current; assert `ok:false` and a byte-equal `state()`. Kills H10.
2. **MEDIUM** `src/engine/hostJson.ts:188-189`: `newGame`/`load` invalidating the previous listing is untested. H5 (drop `revision += 1` in `replace`: the new game's listing reuses the old id, so a click from the previous game applies to the new one) and H6 (drop `listing = null`: `legal()` after `newGame` returns the previous game's actions) survived. Needs rework: `legal()`, `newGame(...)`, `legal()`; assert the new listing equals `newGame(CONFIG, seed).legalActions()`, has a different `listingId`, and the old id is refused. Kills H5, H6.
3. **MEDIUM** `src/engine/hostJson.ts:207`: H8 (`load(savedJson, 1)`, seed ignored) survived; the plan names it. `hostJson.test.ts:214` compares only the state right after the load, before any die roll. Needs rework: after `load(saved, 5)`, play on through a land attack in both the facade and a direct `load(saved, 5)` host and compare the steps. Kills H8.
4. **MEDIUM** `scripts/unity-demo.test.mjs:45`: the test "moves only seat 0 light cavalry, one hex at a time, and attacks" only checks that the demo has a `landMove`, a `landAttack` and ends on `answerRetreat`. Policy mutants (B16) D2 (leader = seat 0's first unit of any type), D3 (`gain >= best.gain`), D4 (last answer), D5 (seat 1 plays the policy), D6 (last offered `landAttack`) and D9 (seeds start at 4) survived. Needs rework: assert every `landMove` is by seat 0's first light cavalry (from the initial state), every `landAttack` is the first offered in seat 0's combat phase, every answer is index 0, and seeds below the found seed do not qualify; rename the test (the demo moves up to 5 hexes per action). Kills D2, D3, D4, D5, D6, D9.
5. **MEDIUM** `scripts/unity-bundle.mjs:135`: B6 (`gitFacts(inputs.slice(0, 1), runGit)`) survived: the injected `runGit` ignores its arguments, so nothing proves `engineCommit`/`dirty` cover the full input list, which the plan's Risks call "the most likely bug". Needs rework: in `unity-bundle.test.mjs:72`, have the spy record its arguments and assert both git calls receive every entry of `built.inputs`. Kills B6.
6. **MEDIUM** `intents/85-unity-shell/spec.md:317` (owner amendment c53108e) says the armies start "about 38 hexes apart". Measured with `newGame(defaultConfig(), seed)` and `hexDistance`, seeds 1-5: nearest seat-0 unit to nearest seat-1 unit is 14, 16, 15, 15, 14 (the original "14-16" holds); seat 0's light cavalry to its nearest enemy is 37, 40, 38, 38, 36. The same paragraph says "one step at a time", while the demo moves up to 5 hexes per action (finding 19). Needs decision: the amended B16 wording. **Owner's answer, 2026-12-05** ("/auto 85 re-check ok to run, accept your wording"): seat 0 moves one light cavalry unit (the first by id), each action taking the listed move that most shortens its distance to the nearest enemy (a move may cover several hexes); the cavalry starts about 36-40 hexes from that enemy, the armies 14-16 apart. The coordinator applies it to `spec.md` as an owner amendment.
7. **LOW** `intents/85-unity-shell/plan.md:590-591` (Progress, the implementer's text): "With the armies about 38 hexes apart … the spec's '14-16 hexes' no longer holds" is wrong for the same reason. Needs rework: correct the Progress entry (cavalry 36-40 hexes from the enemy, armies still 14-16 apart), as an appended correction.
8. **LOW** `scripts/unity-bundle.mjs:166`: B4 (drop `?? protocolMismatch(fresh.protocolHash, dtoHash)`) survived; this branch catches a type-only change absent from the bundle's module list. Needs rework: a `checkWritten` test where `written.protocolHash === dtoHash` but `fresh.protocolHash` differs, expecting the `npm run unity:dtos` message. Kills B4.
9. **LOW** `src/engine/hostJson.ts:223`: H11 (`index > length`) and H12 (no `Number.isInteger`) survived; a bad index is still refused because `host.apply(undefined)` throws inside `guarded`, but the guard the plan names ("`index <= length`") is unproven. Needs rework: assert the refusal message contains "no action at index" for -1, `length`, 1.5 and NaN. Kills H11, H12.
10. **LOW** `scripts/unity-tools-lib.mjs:134`: T6 (`env.PATH ?? ''`, dropping `env.Path`) survived; on Windows `{ ...process.env }` carries `Path`, so this is the branch real runs take. Needs rework: a lookup test with `env: { Path: 'C:\\tools\\dotnet' }`. Kills T6.
11. **LOW** `scripts/unity-dtos-lib.mjs:120, 147, 162` (and `:82`, `:117`): G3 (index signature beside properties), G4 (class-name collision), G5 (union-name collision) survived, no fixture; G1 (tuple) and G2 (mapped type) survived because a later guard throws anyway. Needs rework: fixtures for an index signature beside properties and for two different types under one name. Kills G3, G4, G5.
12. **LOW** `docs/runbook.md:293`: says Unity is looked up by "the project's version (`ProjectSettings/ProjectVersion.txt`)"; the code uses the constant `UNITY_VERSION` (`scripts/unity-tools-lib.mjs:11`) and nothing ties the two. Needs rework: a test that `UNITY_VERSION` equals `m_EditorVersion` in `ProjectVersion.txt`, and reword the runbook to name the constant.
13. **LOW** `docs/runbook.md:322`: "The first open writes the rest of `ProjectSettings/` and any `.meta` file the project did not ship; commit those once" is stale since 0659010 committed them. Needs rework: drop or reword it.
14. **LOW** `unity/Heraklios/Assets/Heraklios/Editor/BuildWindows.cs:45`: the doc comment says `Configure()` is "also applied when the project opens"; its only caller is `Build()` (`:24`). Needs rework: fix the comment.
15. **LOW** `scripts/unity-bundle.mjs:105` and `scripts/unity-dtos.mjs:9`: `DTO_FILE` is declared twice (principle 6). Needs rework: export it from `unity-dtos-lib.mjs` and import it in both. (`STAMP_GLOBAL`, duplicated in `hostJson.ts:63` and `unity-bundle.mjs:103`, is guarded by the bundle test and can stay.)
16. **LOW** `unity/Heraklios/Assets/Heraklios/Host/EngineWorker.cs:180-184`: the "main thread made 0" counter cannot become non-zero (`Invoke` is private, reached only from the worker loop; in the batch run the caller is the "Heraklios batch parity" thread). The AC8 thread line always passes; the guarantee is the encapsulation. The scene's discipline (no `legal` per frame; `Update`/`OnGUI` never post on their own) was read in `ShellBoard.cs`/`ShellGui.cs` and holds. Worth a look.
17. **LOW** `EngineWorker.cs:218`: `save` results skip `ErrorOf`, so a `{ok:false}` from `save()` with a question open would come back as a value. The shell never calls `save` today. Worth a look.
18. **LOW** `EngineWorker.cs:201`: `RunParity` builds script source from two formatted integers: safe, but against B10's wording "C# never builds script source from data". Worth a look.
19. **LOW** (pass 1) Divergences recorded in Progress, the owner's to accept: subtask 12 opened the hand-written project with `-projectPath` instead of `-createProject` (B1 "created clean"; `ProjectSettings/` is Unity-written, not copied from the probe; `manifest.json` lists 4 built-in modules, which Non-functional allows; the hand-written `.meta` GUIDs were kept by Unity); the Unity lookup checks the versioned path before `PATH` (reverse of the spec's assumption 8 order); the stamp is prepended rather than `define`d; "one step at a time" in B16 vs multi-hex moves (settled by finding 6's answer). All reasoned in Progress and harmless as far as tested. Worth a look.

### Resolution
Rework round 1 → round 2: findings 1-5 and 7-15 to the implementer; finding 6 applied by the coordinator from the owner's answer; 16-19 are "Worth a look", for the owner's diff read.

### Mutants (pass 4)
Survived (full suite green): H5 `hostJson.ts:188`, H6 `:189`, H8 `:207`, H9 `:211` (`if (true)`, no caching: equivalent), H10 `:220`, H11 `:223` (`>`), H12 `:223` (no `isInteger`), S8 `unity-stamp-lib.mjs:66` (first 12 characters of each hash: contrived), B4 `unity-bundle.mjs:166`, B6 `:135`, D2 `unity-demo-lib.mjs:33`, D3 `:44`, D4 `:50`, D5 `:53`, D6 `:55`, D9 `:82`, T6 `unity-tools-lib.mjs:134`, G1 `unity-dtos-lib.mjs:82`, G2 `:117`, G3 `:120`, G4 `:147`, G5 `:162`.

Expected killed by the rework: H5, H6, H8, H10, H11, H12, B4, B6, D2, D3, D4, D5, D6, D9, T6, G3, G4, G5.

Killed (killing test): P1 `parity.ts:28`, P2 `:31` [parity.test "equals the string built by hand"]; P3 `:24`, P4 `:23` [parity.test "depends on the turn cap and on the seed"]; H1 `hostJson.ts:136` ["turns a refused placement into data"]; H2 `:146`, H3 `:161` ["flattens the board"]; H4 `:170` ["defaults to two seats on edges W and E"]; H7 `:206` ["plays the same game as host.ts"]; H13 `:227` ["refuses a stale listing id"]; H14 `:228` ["plays the same game", unity-demo]; H15 `:213` ["describes every action by its JSON text"]; H16 `:236` ["measures distance"]; H17 `:237` [stamp tests]; H18 `:238` [parity tests]; H19 `:231` ["lists exactly the answers"]; E0 `unity-engine-entry.ts:6` [unity-bundle]; S1-S3 `unity-stamp-lib.mjs:24-25`, S4 `:33`, S5-S7 `:45-49`, S9-S10 `:79-80` [stamp and gitFacts tests]; B1 `unity-bundle.mjs:126`, B2 `:128`, B3 `:139`, B5 `:165`, B7 `:149` [unity-bundle tests]; D1 `unity-demo-lib.mjs:25`, D7 `:74`, D8 `:98` [unity-demo tests]; T1-T5, T7, T8 `unity-tools-lib.mjs` [tools tests]; C1 `eslint.config.js`, C2-C3 `vite.config.ts`, C4 `vitest.config.ts` [unity-exclusion tests]; G6-G10 `unity-dtos-lib.mjs` [dtos and bundle tests].

What covers the C#: no C# unit tests. The .NET parity console (`net11.0`, `LangVersion` 9.0), the Unity player build and its batch `-parity -demo` run, and AC7/AC9 by hand. Not covered: `ShellBoard`/`ShellGui` interaction, `PlayStampHook`, `BuildStampHook`'s stale path, `ShellSceneCreator` on an existing scene.

## Not checked
- Unity editor behaviour (AC12): entering Play, the "engine ready" panel, "Run demo" at visible pace with the 2 s retreat highlight, click-to-move, "Engine working…" swallowing clicks, Play refused on a stale bundle (`PlayStampHook`: does `isPlaying = false` during `ExitingEditMode` stop Play in 6000.6.12f1, and is `node` on the PATH of a Hub-launched editor?), and "Run parity" in the scene.
- A player build with a stale bundle (`BuildStampHook`): `unity:parity` always rebundles first.
- The dev server after Unity has filled `Library/` (live check part B): watcher ignore and dependency scan in a real `npm run dev`; the unit test checks the config only.
- AC9 "rebuilt from an edited engine file with DTOs not regenerated": the protocol-hash refusal (exit 3) and the `--check` stale path were proved, not the full rebuild-then-run sequence.
- A real `npm run unity:setup` NuGet restore: the plugins already present were used; restore and idempotence taken on trust.
- `-createProject` versus the opened project: whether a created project would differ (packages, settings) is not assessed.
- The licence note against ClearScript's `License.txt` beyond its line count (1627); no legal review.
- Whether `e2e/unit-status-markers.spec.ts:186` is flaky: it failed once in the implementer's full run and passed in the reviewer's and the coordinator's.
- The 2026-11-25 Unity 2020.3 reference-assembly compile (superseded by the 6000.6.12f1 batch compile).

## Live check
- owed: rule 1 (the diff touches `vite.config.ts`) and rule 3 (Not checked items 1, 2 and 3: the Unity editor runtime, the stale-bundle refusals, the dev server once `Library/` is populated). The smoke suite cannot stand in: the change is new and not browser code.
- steps, in `C:\Users\eric\src\heraklios-wt\85-unity-shell`, one heavy process at a time:
  - **A. The Unity shell (AC12)**
    1. Close any browser or dev server; run `npm run unity:setup` once.
    2. Unity Hub: Add → `unity/Heraklios`, open with 6000.6.12f1 (`D:\Unity\Editors\6000.6.12f1`), open `Assets/Scenes/Shell.unity`.
    3. Press Play.
    4. Click "Run demo".
    5. Click "New game", click a red unit, click a yellow hex, then "End phase".
    6. Exit Play. Append a comment line to `src/engine/hex.ts` without rebundling, press Play; then remove the line.
    7. Close Unity; `npm run unity:parity`. Optionally, with `HERAKLIOS_UNITY="D:\Unity\Editors\6000.6.12f1\Editor\Unity.exe"` set for that command, `npm run unity:parity -- --unity`.
  - **B. The web game is untouched**
    8. With Unity closed, `npm run dev` (worktree port 5285).
    9. Start a seeded test-mode game from the Menu and move a unit.
    10. Save any file under `unity/` unchanged (for example `unity/THIRD-PARTY.md`).
    11. Stop the server; `git status --short`.
- you should see: (3) no console errors, the panel showing the engine stamp and protocol and "engine ready"; (4) the red light cavalry `p0u4` moving east over about 7 turns, two attacks on `p1u13`, an advance answer, an attack on `p1u2`, then a retreat question with its option hexes in orange for about 2 s, answered to (41,-10), and "demo finished after 51 steps"; (5) destinations in yellow, and during each call "Engine working… <method> <ms>" with clicks doing nothing; (6) Play refused with "Play refused. unity-bundle: engine bundle is stale: … Run: npm run unity:bundle"; (7) `PARITY OK`, and `PARITY OK (Unity player)`; (8) the menu at `/` and the map editor at `/map-editor.html`, no dependency-scan error in the terminal; (9) the unit moves; (10) no page reload; (11) nothing listed. Record `live_checked:` only if all of A and B behave so.

## Verified myself vs. taken on trust
Reviewer (`heraklios-reviewer`, HEAD a6df068; main c58068b is an ancestor):
- `npm run verify` → exit 0; 123 files; 1957 passed, 2 skipped; lint 17 warnings, cap 17 on branch and main.
- `npm run check:intent` → PASS (above).
- `npm run e2e` → exit 0, 81 passed, including `unit-status-markers.spec.ts:186`.
- `npm run unity:parity` → exit 0: `parity seed7: MATCH b9e09c4a94656ad1`, `seed42: MATCH a2efd90add83b61f`, `seed2026: MATCH dd43208123abf930`, `demo: legal calls = state changes + 1 (52 = 51 + 1): OK`, `parity demo: MATCH 1d068e9a7542486d`, `PARITY OK`, `all 109 engine calls on the worker thread (main thread made 0)`, `unity-parity: PARITY OK (.NET)`.
- AC7: reference copied, seed42 `trace[5]` edited and hash recomputed, `npm run unity:parity -- --reference <copy>` → exit 1, `parity seed42: MISMATCH`, `first differing trace index 5`, `PARITY FAILED`. The comparison is on the reference's `hash` field (a payload-only edit would MATCH, by design).
- AC9, protocol side: stamp `protocolHash` set to `0000…` in a copy, `dotnet Parity.dll <copy> <reference> --demo` → exit 3, `REFUSED: engine bundle and C# DTOs disagree (bundle protocol 0000ef27272d, DTOs cf33ef27272d). Run: npm run unity:dtos, then npm run unity:bundle`.
- Stale check: a line appended to `src/engine/hex.ts` → `node scripts/unity-bundle.mjs --check` exit 1 "engine bundle is stale: … sourceHash differs … dirty differs"; to `README.md` → exit 0 "bundle is fresh". Restored by copy.
- `HERAKLIOS_UNITY=… npm run unity:parity -- --unity`, alone → exit 0: player built; the same four MATCH lines, `PARITY OK`, the worker-thread line, `unity-parity: PARITY OK (Unity player)`; 51 demo steps ending `{"kind":"answerRetreat","hex":{"q":41,"r":-10}}`.
- AC10: `git status --short` empty after every run, including the player build.
- AC11 grep: no `JsonUtility` or `Jint`; `V8ScriptEngine` only in `Host/EngineWorker.cs`; no `SerializeObject`/`JsonConvert.Serialize`.
- Numbers: 51 steps ✓; seed 4 at 57 ✓; 109 calls ✓; 70 classes ✓ (64 model + 5 converters + `HostProtocol`); `License.txt` 1627 lines ✓; bundle 244 KB ✓; test counts ✓; "38 hexes apart" ✗ (findings 6, 7).
- All 75 mutants above; `git status --short` empty at the end.

Coordinator, re-run (worktree; HEAD a6df068 plus metadata-only commits 53d98ee, 5c71fb5):
- **Coordinator, re-run:** `npm run verify` → exit 0; 123 files; 1957 passed, 2 skipped (1959). Matches.
- **Coordinator, re-run:** `npm run check:intent` → `type-check: PASS (intent 85, feature)`, `110 file(s), 7029 line(s) changed outside intents/`, exit 0. Matches.
- **Coordinator, re-run:** `npm run e2e` → exit 0, 81 passed (3.1 m), `unit-status-markers.spec.ts:186` ✓. Matches. (A first attempt, run back to back with the mutants, was killed by the machine's low-memory reaper with browser "Target crashed" errors; it says nothing about the code and was rerun alone.)
- **Coordinator, re-run:** the 22 surviving mutants, each backed up, applied by single-occurrence replacement, checked with `git diff --quiet`, targeted tests then the full suite, restored by copy: H5, H6, H8, H9, H10, H11, H12, S8, B4, B6, D2, D3, D4, D5, D6, D9, T6, G1, G2, G3, G4, G5 all SURVIVED (full suite green). Matches. `git status --short` empty, no `.mutbak` left.

Taken on trust: the 2026-11-25 Unity 2020.3 reference-assembly compile; the `unity:setup` NuGet restore from nuget.org and its idempotence; the replacement of the hand-written `Shell.unity` by the Unity-written one as the Progress entry describes (the scene's `m_Script` GUID matches `ShellBoard.cs.meta`, and the player ran the scene).
