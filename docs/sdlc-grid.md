<!-- generated-by: heraklios/grid@0.1.3 -->
# Heraklios — AI-native SDLC grid

One area: the whole repository (game, engine, map editor). Owner: Eric.
Refresh with `/grid` at the start of each quarter or after a pilot change;
the numbers come from `npm run sdlc:scan`, not from memory.

Model and levels: *AI-Native SDLC — strategy (v2)* and *implementation (v2)*,
September 2026. Six stages, each ending in an artefact the next one reads;
humans at the gates.

## The grid — 2026-12-22

| Stage | Level | Evidence | Gap to next level |
| --- | --- | --- | --- |
| **Intent** | **L2**, every type | 106 intents, all stamped by `/intent`: 61 feature, 25 fix, 12 adjustment, 6 refactor, 2 experiment. **The fix path now runs**: 22 fixes delivered, and all 25 fix plans name a test that fails first. 92% of changes on `main` name their `§` | L3: a fuzz or e2e failure drafts the intent itself |
| **Design** | **L2** (was L1) | 46 specs made by `/spec`, every one since §46; the 9 older ones were written by hand and stay L1. The owner accepts each at a gate | L3: accepting an intent fires the spec. `/auto` does it, but a person starts `/auto` |
| **Build** | **L2 for the work, no guard hooks** (was L1/L2) | 68 plans made by `/build-plan`, every one since §46, and `check:intent` fails code that precedes the gate. `heraklios-implementer` and `heraklios-konmari` agents. **Still no hook blocks an unsafe action**: the five hooks only log session state. Pushes, merges and deletions are limited by scripts that refuse (`push-branch`, `deliver`) and by written rules | Hooks that refuse a raw push to `main`, `git checkout --` on changed files and worktree removal |
| **Test** | **L1 (partial)**, unchanged | `npm run verify` (176 unit test files) on every review; mutants on changed lines; `npm run e2e` grew from 4 to 80 scenarios, and may stand in for a live check (`REVIEW-POLICY.md`). One-off coverage on 2026-12-22: engine 98% of lines, rule data 100%, server 98%, `src/ui` 45%, `src/scenes` 0% (§132 makes this a command). **Still no dependency check**: `npm audit` lists 2 critical advisories (`vite`, `cross-spawn`) and others in the lint tools, all development only, and nothing in the kit reported them | L1 complete: a dependency check that runs without being asked. L2: test files protected during a fix |
| **Deploy** | **L2** (gates enforced by script, not hook) | 88 intents reviewed with a stamped report: 49 attested, 37 reviewed, 2 automated. `npm run deliver` checks the gates and does the merge and the clean-up; an agent runs live checks and the owner approves them (61 recorded). DORA: 5.25 deliveries per week, lead time median 6.8 h (n=94), change failure 10 of 95 (11%). **Sampling is not done: 18 changes were marked for a full read after merge, 0 have a result** | L3: a finished build fires `/review` without a person. Inside `/auto` it does (56 of the 88), but a person starts each run |
| **Maintain** | **L1, now in practice** | Findings become fix intents: 10 of the 22 delivered fixes name the change that caused them, and so do 2 that are open. Time to restore: proxy median 12.2 h from drafting (n=22); no fix with a `found:` time is delivered yet. No scheduled run. No monitoring by choice (no server) | L2: a scheduled fuzz/soak run and dependency check |

**Production release stays human by design**: pushing `origin/main` and
`scripts/update-stable.sh` remain manual gates at every level.

**Declared choices** (the scan can't see these — keep them on refresh):
- Maintain has no monitoring dimension: there is no server.
- Merges are local; the review report is a committed `review.md`, not a PR comment.
- Gates may be recorded by an agent on the owner's "yes" (§31), marked
  `by-agent`. Of 298 gates recorded so far, 291 were: the gate is
  your decision, the typing is the agent's.

### Last quarter's two moves — outcome

1. **The fix path, widen:** done. It started with the e2e flakes (§38, §41,
   §86) and has delivered 22 fixes.
2. **e2e in place of live checks, climb:** half done. The policy lets a named
   scenario stand in, and the suite grew from 4 to 80 scenarios. Live checks
   are still owed on 61 of 86 reports; since §104 an agent runs them and the owner
   approves the result. **`npm audit` did not go into `verify`**: advisories
   were cleared by hand three times (§56, §63, §91), and new ones are open.

## The two we move — from 2026-12-22

1. **Test → a dependency check, climb.** This gap has been in the grid since
   October, and advisories keep being found by chance. First step:
   `/intent --fix` to clear today's advisories (`vite` 8.3.4 → 8.3.8 first) and
   add a check that reports new ones; the plan settles where it runs, since it
   needs the network and `verify` does not.
2. **Deploy → read the samples, widen.** The owner now approves from the report
   and rarely reads a diff, and the sampled read is what tests that choice. 18
   are due and none is done. First step: deliver §116, then §130, which has a fresh agent
   read each sample and the owner judge it; then work through the 18.

**Infrastructure owed underneath:** `src/scenes/**` still has no unit tests
(0% coverage), so the e2e suite and live checks are the only cover there.

## Measures

Progress and outcome, never one without the other. Throughput is never read
without the revert rate beside it.

| Date | Window | Changes on main | Per week | Reference an intent/§ | Reverts | Intents (stamped) | Attested / reviewed |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-10-07 | 2026-07-16 (repo start) → 2026-10-07 | 74 | 6.2 | 20% | 0 (0.0%) | 0 (0) | — |
| 2026-10-20 | 2026-07-16 → 2026-10-20 | 104 | 7.5 | 42% | 0 (0.0%) | 10 (10) | 3 / 5 (0 follow-up fixes either tier) |
| 2026-12-22 | 2026-07-16 → 2026-12-22 | 814 | 35.7 | 92% | 0 (0.0%) | 106 (106) | 49 / 37 (2 / 10 follow-up fixes), 2 automated |

**Do not read 7.5 → 35.7 per week as speed.** Every intent now commits its
drafts, gates and run records on `main`, and the scan leaves out plan-only
commits only. Deliveries, in the table below, are the throughput to read.

The baseline is history before the kit existed. Expect throughput to dip
while the kit is adopted; that is the investment, not a failure. Reverts
under-count the failure class that matters most here — wrong rules that
surface weeks later as a follow-up fix — so also read the number of
follow-up fix intents linked to an earlier intent.

### DORA (from sdlc:scan)

| Date | Window | Deliveries per week | Lead time (median) | Change failure | Time to restore (median, group) |
| --- | --- | --- | --- | --- | --- |
| 2026-12-22 | 2026-08-18 → 2026-12-22 | 5.25 (95 deliveries) | 6.8 h (n=94) | 10 of 95 (11%) | found → fixed: none (n=0) · drafted → fixed, proxy: 12.2 h (n=22) |

Change failure by review tier: attested 2 of 49 (4%), reviewed 8 of 37 (22%),
automated 0 of 2. The Reviewed tier takes the riskier changes, so this does not
say the review is worse. 38 deliveries are under 28 days old and have had less
time to show a failure.

### Coverage (from npm run coverage)

Lines / branches that the unit tests ran, in the watched areas.

| Date | Commit | `src/engine` | `src/data` | `server` |
| --- | --- | --- | --- | --- |

## What each level means here

| Stage | L1 · by hand | L2 · codified | L3 · triggered | L4 · closed loop |
| --- | --- | --- | --- | --- |
| Intent | `intents/<id>/intent.md` written with an assistant, type declared, accepted in metadata | `/intent` drafted and validated it (stamp) | a fuzz failure or issue drafts the intent itself | intents drafted, deduplicated and ranked unattended |
| Design | `spec.md` written by hand for features | a `/spec` skill loads rulebook + conventions | accepting an intent fires the spec pass | specs produced unattended; only flagged concerns reach you |
| Build | context file; plan approved before code | shared skills/agents for plan, implement, verify; hooks block unsafe actions | an accepted spec fires plan generation | approved plans implemented unattended where the checks carry it |
| Test | `npm run verify` with a fresh context; failing test first for fixes; security check | test files protected during fixes; a verification skill | a new change fires verification automatically | verification repairs its own failures within limits |
| Deploy | written review policy; agentic review on every change | tiers applied automatically from the policy; gates enforced as hooks | a verified change fires review; you act on the report | everything up to the release gate unattended (ceiling) |
| Maintain | findings written as fix intents | a scheduled soak/fuzz run, deterministic checks | a failure fires diagnosis; you triage | findings written back as intents unattended |

Don't skip L1, and don't automate a stage past the point where its output
can be checked.

## Changelog

- 2026-10-07 — first fill, alongside §26 (the SDLC kit).
- 2026-10-20 — refresh after §26–§34 merged: Intent and Deploy reached L2; Design's spec stamps found to overstate; moves are the first fix intent and e2e in place of live checks.
- 2026-12-22 — refresh after §35–§125 merged: the fix path runs, Design reached L2, Build is L2 but for guard hooks; Test stays at L1 for want of a dependency check; first DORA row; moves are the dependency check and reading the 18 samples.
