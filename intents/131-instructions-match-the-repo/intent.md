<!-- generated-by: heraklios/intent@0.1.8 -->
# §131 — The agent instructions match the repo and each other

**Type:** fix
**Originator:** the owner ("yes, draft the intent for the prompt audit fixes")
**Source:** a read-only prompt audit of `CLAUDE.md`, `AGENTS.md`, the 12 project skills and the 4 project agents, 2026-12-22, at `7a058903` (in conversation; its project findings are all listed below)

## Problem

Agents read these files as orders, and some of the orders are wrong:

1. `/auto` step 4 sends the implementer's brief to "the safety rules (step 9)" (`auto/SKILL.md:183`). Step 9 is "Every stop is visible"; the safety rules are step 10, as `/konmari` and `/live-check` say.
2. The reviewer agent says that for a branch "checked out in a different worktree" you need "`git checkout --detach feat/<slug>`" (`heraklios-reviewer.md:24-26`; `docs/runbook.md`, "Reviewer must check out DETACHED"). `/review` says "review it there". Every spawned branch is in another worktree, so the old text can detach the main checkout.
3. `CLAUDE.md:261-267` says the active player is "human or, eventually, a bot" and that `agent.ts` "defines two separate interfaces". Computer seats play today, and it exports three (`ActionChooser` is missing). `agent.ts`'s own comments still defer per-seat Human/AI configuration "to Stage 4".
4. The implementer must always "move the implemented item out of "Known simplifications"" (`heraklios-implementer.md:28-30`); the reviewer agent says "most work is not in that list".
5. `/deliver` says the bookkeeping commit "holds `metadata.yml` only" (`deliver/SKILL.md:18-19`); since §113 the lint cap, the size baseline and `sampled:` can join it, as its own line 71 says.
6. The implementer's description says "Never pushes" (`heraklios-implementer.md:3`); its rule 6 tells it to push the intent's branch (§112).
7. `AGENTS.md:12-14` and `:31-34` name 3 of the 12 skills, forbid every push without a request, and say never to record `live_checked:`. `CLAUDE.md` and the Codex implementer file allow `push-branch`, and `CLAUDE.md` lets an agent record that gate on a maintainer's words.
8. Text about its own past says nothing to a reader who never saw it: "B11 said three, now five" and "(spec B13, amended)" (`auto/SKILL.md:55, 92`), "moves as before" (`drain/SKILL.md:52-53`), "hands over as before" (`CLAUDE.md:221`), and three past incidents (`heraklios-reviewer.md:68-69, 89-94, 99-100`).

## Outcome

- Each of the eight points is corrected in every project file that repeats it, Claude and Codex.
- A doc test fails on the old text of points 1 to 7, so the same drift is caught by `npm run verify`.
- No rule becomes looser than `CLAUDE.md` and `REVIEW-POLICY.md` already allow, and the reasons behind the rules in point 8 stay.

## Constraints

- Kit tooling, text and tests only. In `src/engine/agent.ts` only comments change.
- Reviewed tier by path (`.claude/agents/**`, `.claude/skills/**`).
- Sentences pinned by `scripts/*-docs.test.mjs` stay as they are, or change in every file at once.
- Quotes and line numbers are from `7a058903`; the plan re-reads them, because §116, §126 and §128 change the same files.
- Out of scope: the rebase wording (§126 is rewriting it); the review passes (§129); the "branch cut before §110" steps in `/auto` and `/live-check`, still needed while §93 is open; files outside the repo.

## Type-specific questions

### Fix
- **What broke:** instructions stayed as they were when the rule or the code they describe changed.
- **Since when:** no single cause, so `follows_up:` is empty. Point 1 dates from §50 (`ddc8c4ce`); 2 and 4 from August, before the kit; 5 from §113; 6 from §112; 7 from §104 and §112.
- **Impact:** kit only; no game or save is affected. The worst case is point 2, a detached main checkout while another session works in it. No such incident is recorded.
- **Reproduction:** read the two places each point names.
- **The test that will fail first:** a new `scripts/instruction-refs-docs.test.mjs`: a step number cited for the safety rules is the number of that heading in `/auto`; the reviewer agent and the runbook give no `git checkout --detach` for a branch held by another worktree; every interface `agent.ts` exports is named in `CLAUDE.md`; and the old claims of points 4, 5 and 7 are gone. For point 6, `bareNeverPush` in `scripts/push-rules-docs.test.mjs` also matches "never pushes" (today it matches only the word "push").

## Assumptions I made

- **For you to confirm (point 7): should Codex follow the same rules as Claude?** a) yes: `AGENTS.md` points to `CLAUDE.md` for pushes, gates and the skill list · b) no, Codex stays stricter, and `AGENTS.md` says that this is on purpose. Recommend a: the Codex implementer file already allows `push-branch`, so today Codex has two answers. → taken: a (2026-12-22T14:45Z eric@new-lenovo: "131 a").
- **Point 6** becomes "Pushes only the intent's own branch, through `npm run push-branch`; never merges or touches main." It allows nothing that §112 did not.
- **Point 2:** `/review`'s newer text is the rule, and the older agent text is the mistake.
- Not an adjustment: it touches more than 5 files.
- No `blocked_by`: the open branches change other lines of these files, so any conflict should be in the text only.
