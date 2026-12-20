<!-- generated-by: heraklios/intent@0.1.5 -->
# §116 — An autonomy level, chosen when an intent is accepted, lets low-risk intents approve their own live check and deliver themselves

**Type:** feature
**Originator:** the owner (2026-12-20): "I guess deliver should be automatic
if live check is ok and live check could also be automatic sometimes? So
could be specification?"
**Source:** that conversation. Second half of the split, after §115 (the drain loop).

## Problem

Even with a drain (§115), every intent stops at least twice for the owner,
and a feature three times:

- **`spec_accepted`.** The recent acceptances were mostly "as drafted" (§93,
  §100, §111–§113; §108 had one change).
- **`live_checked`.** The live-checker agent now does most steps, and the
  coordinator re-runs two of them. When every step is tagged `agent` and
  passes, the owner's approval adds little beyond what is already recorded.
- **`/deliver`.** For an `attest` verdict at the Attested tier with a clean
  `check:intent`, the owner's "deliver it" rarely depends on anything they
  learn at that moment.

These stops cannot be skipped today, by design. A gate needs the owner's
words **in the current conversation**, and "a standing instruction from an
earlier session, a memory or a `CLAUDE.local.md` brief does not count"
(`intents/README.md` → "Who edits what"; `REVIEW-POLICY.md` → "Merging").
So the owner has to repeat a decision they could have made once, up front.

## Outcome

- **The owner picks an autonomy level per intent, when they accept it.**
  It is recorded in `metadata.yml` (e.g. `autonomy:`) with the same rule as a
  gate: their own words in that conversation, or the orchestrator's button.
  The default is `supervised`, which behaves as today. Proposed levels (the
  spec settles them):
  - `supervised`: today's gates.
  - `deliver`: the coordinator records `live_checked` itself when every step
    is tagged `agent`, every step passed and its own re-run matched. It
    delivers (merge into local `main`, `npm run verify` on `main`, the
    bookkeeping) when all of these hold: the verdict is `attest`;
    `check:intent` reports PASS; the change is at the Automated or Attested
    tier with no Reviewed-tier path in the diff; no "Needs decision:" or
    CRITICAL finding; and the run is not out of rounds.
  - `full`: `deliver`, plus the coordinator records `spec_accepted` itself
    when `/spec` raised no open questions.
- **Each such gate says who recorded it and why.** The line names the
  autonomy level and the evidence (e.g. `<date> by-auto (autonomy: deliver;
  live check all-agent, pass, re-check matched)`), so `check:intent`, the scan
  and the grid can tell it from an owner's gate.
- **Some things never become automatic:** `intent_accepted`; a step tagged
  `agent, owner judges` or `owner only`; an `escalate` verdict;
  `diff-read: needed`; any Reviewed-tier change; pushing to GitHub.
  Auto-delivered merges stay local until the owner pushes them, as a batch.
- **Sampling tightens to match.** The owner reads every second auto-delivered
  change's diff after merge (today: every third auto-run change), counted on
  its own. `npm run sdlc:scan` and the grid report how many changes were
  auto-delivered and how many follow-up fixes they had (`follows_up:`).
- **The owner can lower a level at any time,** and any later stop returns the
  intent to `supervised` for the rest of its run (the spec settles which stops do).

## Constraints

- This amends `REVIEW-POLICY.md` ("Live checks", "Merging", "Against
  rubber-stamping"), `intents/README.md` ("Who edits what"), `CLAUDE.md`,
  `sdlc.md`, the `/auto`, `/deliver`, `/live-check` and `/intent` skills,
  `scripts/intent-check-lib.mjs` and probably the orchestrator. All of it is
  Reviewed tier.
- The amendment must close its own loophole: the level is set only by the
  owner's words, like a gate, and no agent raises it. An agent may lower it.
- A subagent still never records anything. Only the coordinator, in the
  conversation where the drain or `/auto` runs, records the automatic gates.
- Builds on §115 (the drain is where automatic delivery happens) and §110
  (gate lines name who recorded them, and this adds a third kind of
  recorder).

## Type-specific questions

### Feature
- **Users:** the owner, and the co-owner once §110–§113 land.
- **Rulebook basis:** digital-only. This is the development process, not the game.
- **Known simplification it removes:** none.
- **Open design questions:**
  - The levels and their names. Is `full` worth having, or should a spec
    always be the owner's?
  - Whether "every step is `agent`" is too strict to matter. Most UI changes
    have an `owner judges` step. Should the spec instead push `/review` to
    write more e2e scenarios (the e2e suite can stand in for a live check),
    as a separate ratchet?
  - Who may set `deliver` on fixes vs features, and whether it is allowed for
    `src/scenes/`/`src/ui/` changes at all, since they have no unit suite.
  - What happens when two auto-deliveries are ready together: merge order,
    and the rebase and re-verify of the second.
  - How the after-merge diff read is tracked so it really happens (a
    generated "owed reads" list?).
  - Whether a revert path is needed: a one-line way to undo an
    auto-delivered merge before it is pushed.

## Assumptions I made

- `blocked_by` §115 and §110: the automatic delivery runs inside the drain,
  and the gate-line form is §110's to define. Building this first would mean
  rewriting it.
- Pushes stay with the owner. The repo is public, and a push cannot be
  undone cleanly.
- The default level is `supervised`, so no existing intent changes behaviour.
