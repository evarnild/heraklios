<!-- generated-by: heraklios/spec@0.2.0 -->
# §69 spec — /auto allows five review rounds by default

Accepted intent: [intent.md](intent.md)

Written against `main` at `1b68dd15`. §116, §126 and §128 are in review and
change some of the same files (`/auto`, `/drain`, `CLAUDE.md`, `sdlc.md`, and for
§116 `intents/README.md` and `intent-check-lib.mjs`). The behaviours are written
with the answer to Q1; a line that depends on it is marked *(Q1)*.

## Decisions

What you decide: nothing open; Q1 is answered below.

### Open questions

**Q1. May an intent that needed four or five rounds still deliver itself, once §116 is merged?** (B7) §116 lets an intent you set to `autonomy: deliver` deliver without you, if among other things `auto_round` is at most 3.
a) no: automatic delivery stays at three rounds or fewer; after round 4 or 5 the run ends at "ready: `/deliver <id>`", as for any other intent · b) yes: it follows the new cap of five
Recommend a: a change that needed a fourth review was harder than it looked, and that is when your eyes are worth most. It costs you one `/deliver` message. → taken: b

### Weak points

- The limit is repeated in texts that agents read. B5 leaves the number in as few of them as possible and B6 tests those; a new text that states it in other words would not be caught.
- Five is a judgement. The records show that three is often too few (8 of 64 runs), not that five is enough: §110 needed nine reviews.
- After round 4 or 5 an automatic delivery is as unattended as after round 1 (Q1 b). What still guards it: no open finding, every other condition of §116, and the sampled read afterwards.
- The three branches in review can add a sentence that says "three" after this spec was written. The plan searches again on the `main` it starts from.

### Answers and amendments

- 2026-12-22T22:42Z eric@new-lenovo: "accept 69, 69 all recommended, /auto 69" — the intent's three design questions, as suggested: no early stop (B9); a run already out of rounds goes on with round 4 (B4); no limit per run (B8).
- 2026-12-22T22:45Z eric@new-lenovo: "69 b, spec accepted 69 /auto 69" — Q1 b. Changes B7, B10 and AC5, and makes §116 a prerequisite (`blocked_by`), because B7 now edits code that only §116 has.

## Sources that apply

Kit tooling:

| Source | What it settles |
| --- | --- |
| §50 spec, B5 and B9 | "**The cap:** three review rounds per intent, counting every round of the run." and "If a round would be the fourth, the run stops instead". Both amended here. |
| `.claude/skills/auto/SKILL.md` step 5 item 1 | "If `n` would be 4, **stop** … `auto_round` stays at 3 (the most `check:intent` accepts): at this stop, step 9 writes 3, never 4." |
| `scripts/intent-check-lib.mjs` `AUTO_MAX_ROUND` | the one limit in code on `main`; `check:intent` refuses an `auto_round` above it |
| `scripts/stops-lib.mjs` `BY_HAND` | `out of rounds` is not resumed by `/drain` or the orchestrator's Auto button |
| §116 spec, B-list on eligibility (in review) | "`auto_round` ≤ 3 and the run is not stopped"; `AUTO_MAX_ROUND = 3` of its own in `scripts/autonomy-lib.mjs` |

## Behaviour

- **B1** A run may take five review rounds, counted as today: every round of the run, also those after a live-check defect and across resumed sessions.
- **B2** Rounds 4 and 5 start and run exactly like rounds 2 and 3: update from `main`, review, re-check, second reading on the Reviewed tier, and every stop. `/auto` and `/drain` start them without a new message.
- **B3** When a sixth round would start, the run stops with `out of rounds, open findings below`, writes `auto_round: 5`, and the intent continues by hand, as after the third today.
- **B4** An intent stopped at `out of rounds` with an `auto_round` below 5 has budget left. `/auto <id>` in the coordinator's terminal gives its open findings to the implementer and starts the next round. The stop's name and its place in the scripts do not change: `/drain` and the orchestrator's button still leave `out of rounds` alone, so only your own message restarts such a run.
- **B5** `AUTO_MAX_ROUND` is 5 and stays the only limit in code for `check:intent`: it accepts `auto_round` 1 to 5 and refuses 0, 6 and anything that is not a whole number, with the message naming 1 to 5. The number is written out in these texts only: `/auto` step 5 (heading and item 1), `CLAUDE.md` (the `/auto` paragraph), `sdlc.md` (the `/auto` steps, "At most three review rounds"), `intents/README.md` (`auto_round: <1-5>`) and the comment in `intents/_templates/metadata.yml`. The other texts say "the cap" without a number: `/auto` step 5a ("one of the three rounds"), `/auto` step 9 ("never above 3") and `/drain`'s introduction ("three-round cap").
- **B6** A test reads `AUTO_MAX_ROUND` and fails when a text of B5 gives another number, or when one of the old forms is still in a kit text ("three review rounds", "at most three rounds", "three-round cap", "`<1-3>`", "1 to 3" beside `auto_round`).
- **B7** Automatic delivery (§116) follows the same cap: an intent set to `autonomy: deliver` may deliver itself after one to five rounds, all its other conditions unchanged. `scripts/autonomy-lib.mjs` drops its own `AUTO_MAX_ROUND = 3` and uses the one of `intent-check-lib.mjs`, so there is one number. §116's text for this condition (`intents/README.md`, "`auto_round` is at most 3") refers to the cap and gives no number of its own. *(Q1)*
- **B8** There is no way to give one run another limit.
- **B9** A run does not stop early for lack of progress.
- **B10** §50's spec gets a dated amendment under B5 and B9 that names this intent, and §116's spec one at its condition "`auto_round` ≤ 3". The original texts stay. *(Q1)*

## Interpretations

- "Reviews" in "allow 5 reviews by default" is read as the review rounds of an `/auto` or `/drain` run. A by-hand review (`run: manual`) was never limited, and still is not.
- "By default" is read as "for every run, without asking", not as "unless told otherwise" (B8).

## Acceptance criteria

- **AC1** `check:intent` accepts 1, 2, 3, 4 and 5 and refuses 0, 6, `two`, `1.5` and `-1`, naming "1 to 5" (B5; `scripts/intent-check-lib.test.mjs`).
- **AC2** Each text of B5 gives the number of `AUTO_MAX_ROUND`; changing the constant, or one text, makes the test fail (B5, B6; new `scripts/auto-rounds-docs.test.mjs`).
- **AC3** No kit text holds an old form (B6; the same test, over the tracked `.md`, `.toml`, `.yml` and `.mjs` files outside `intents/<id>-*`, `plan-history.md` and `docs/research/`).
- **AC4** `/auto`'s resume row for `out of rounds` says what happens below the cap and at it (B3, B4; the same test pins the sentence). `stopKind('out of rounds, open findings below')` is still `by-hand`, `canMove` is false for it, and `autoLaunch` refuses it (existing tests, unchanged).
- **AC5** `auto_round` 3, 4 and 5 are eligible for automatic delivery when every other condition holds, and 6 is refused with a message that names the cap (B7, *(Q1)*; `scripts/autonomy-lib.test.mjs`). `AUTO_MAX_ROUND` is defined once in `scripts/` (B7; `scripts/auto-rounds-docs.test.mjs`).
- **AC6** §50's and §116's specs carry the amendments (B10; read in review).

## Non-functional

- **Git safety:** nothing new is written, pushed or deleted.
- **Records others read:** `auto_round` takes two more values. `sessions`, `queue`, `inbox` and the orchestrator print or parse the number without a limit of their own (searched at `1b68dd15`). Records from 1 to 3 stay valid. A branch cut before this merge refuses 4 until its next update from `main`, which comes before each round.
- **Size and lint:** `intent-check-lib.mjs` has 482 lines and gains none. The warning cap does not change.
- **Same words in several files:** the texts of B5, held together by B6.
- **Skill versions:** `/auto` takes the next minor version and `/drain` the next patch version after what `main` has when this is built (0.3.2 and 0.1.1 today; §128 brings `/auto` to 0.4.0).

## Out of scope

- An early stop, and a limit per run (answered above).
- `/drain`'s limit of five open runs and its one heavy step at a time.
- The copy of the kit in the `new-sdlc-project` skill, which is outside this repository.
- The intents in progress: §116's third round runs under today's limit.

## Assumptions I made

- **`blocked_by: 116`,** since the answer to Q1: B7 changes a condition that exists only on §116's branch.
- **B4 is a rule text, not code.** It is needed only for runs that stopped under the old limit.
- **No live check.** AC1 to AC5 are unit tests, and the rest is text that review reads.
- **Reviewed tier,** by the path table (`.claude/skills/**`).
