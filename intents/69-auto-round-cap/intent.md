<!-- generated-by: heraklios/intent@0.1.8 -->
# §69 — /auto allows five review rounds by default

**Type:** feature
**Originator:** the owner (2026-12-22): "allow 5 reviews by default". First asked on 2026-11-06: "Do you think a limit of 3 rounds is good? I think 5 would be ok too".
**Source:** those two conversations, and §50's spec (B5, B9). Rewritten on 2026-12-22 around the newer request; the first draft is in this file's git history.

## Problem

`/auto` stops a run after three review rounds, and the intent then "continues by hand". The runs that reach that point are usually nearly done, and the work goes on anyway, with more messages from the owner.

- **It happens often.** Of the 64 intents on `main` with a recorded round, 25 ended in round 3. Eight of them stopped with `out of rounds`: §52, §55, §61, §110, §111, §113, §123 and §125, five of these in December 2026.
- **None was dropped.** All eight were finished by hand and merged. §123 took one round more, §55 two, and §110 many more. §126 is at the same point today: three sentences in the rules needed a by-hand fix and a fourth review.
- **By hand costs more than a round.** The owner has to name each finding ("125 F1 by hand"), and the coordinator does the same fix and review without `/auto`'s steps to follow.

## Outcome

- A run may take **five** review rounds. `/auto` and `/drain` start rounds 4 and 5 by themselves, under the same rules as rounds 2 and 3, and stop with `out of rounds` only when a sixth would start.
- `check:intent` accepts `auto_round` 1 to 5 and refuses 6.
- Every place that states the limit says five, and a test fails if one of them says something else.
- Records made under the old limit stay valid.

## Constraints

- **The owner's gates and the other stops are unchanged.** A "Needs decision:" finding, a CRITICAL finding, a mismatch or a red the run cannot trace still stops it in any round. The live-check rework still counts against the same budget (§50 B9).
- **The number lives in one place in code:** `AUTO_MAX_ROUND` (`scripts/intent-check-lib.mjs:164`). The texts that repeat it: `/auto` step 5 (heading and item 1) and its description of the loop, `/drain` ("three-round cap"), `CLAUDE.md` (the `/auto` paragraph), `sdlc.md:148`, `intents/README.md:219` (`auto_round: <1-3>`), the comment in `intents/_templates/metadata.yml`, and §50's spec as a dated amendment. The spec searches again: this list was made on 2026-12-22.
- **It touches files that §116, §126 and §128 are changing now** (`/auto`, `/drain`, `CLAUDE.md`, and for §116 `intent-check-lib.mjs`). Not a blocker: the lines differ, and whichever merges second updates from `main`.
- **Reviewed tier** by the path table (`.claude/skills/**`). No game code. No live check expected: a unit test shows the check, and the rest is text.

## Type-specific questions

### Feature
- **Users:** the maintainers, the coordinator, the `/auto` and `/drain` skills.
- **Rulebook basis:** kit tooling, no rule.
- **Known simplification it removes:** none.
- **Open design questions** (for `spec.md`):
  1. **Should a run also stop early when it is not converging?** The first draft proposed it: a round with as many MEDIUM-or-higher findings as the one before, or a "fixed" finding that comes back. Suggested: no, leave it out. The request is only the number, the trigger is hard to define well, and two extra rounds are the most it could save.
  2. **What happens to an intent that is already at `out of rounds` in round 3 when this merges?** Suggested: `/auto <id>` takes it on with round 4, because its budget is now five.
  3. **Can the owner give one run a different limit?** Suggested: no. After five rounds the intent goes on by hand, as today.

## Assumptions I made

- **"Reviews" means the review rounds of an `/auto` run,** and "by default" means for every run, without asking for it each time.
- **The early stop is no longer part of the outcome.** It was in the first draft; the new request does not mention it. It is question 1, so nothing is lost.
- **A feature, not an adjustment:** it changes about nine files, more than an adjustment's five.
- **Cost:** each extra round is one more review, and a re-check by the coordinator, on a machine that runs one heavy step at a time.
- **Runs in progress keep today's limit** until this is merged. §116 starts its third round under the old rule.
