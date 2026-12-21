<!-- generated-by: heraklios/spec@0.1.0 -->
# §124 spec — The intent, spec, plan and review templates fit the work as it is done now

Accepted intent: [intent.md](intent.md)

Written against `main` at `0c75a19`. §111, §112 and §113 are in review on
their branches; §116 and §123 are approved and unbuilt. "A maintainer" is any
person in `maintainers.yml`. The behaviours are written as if every
recommendation below is taken; a line that depends on one is marked *(Q<n>)*.

## Open questions

**Answered (2026-12-21, eric@new-lenovo: "124 all recommended"):** every recommendation below is taken.

One round. Answer with the letters (e.g. "124 Q3 b, rest recommended") or
"124 all recommended".

**Q1. Spec template: one file with a rule/tooling switch, or two files?** (B7)
a) one file, two "keep one" blocks for Sources and Non-functional · b) two
files, `spec.md` and `spec-tooling.md` · c) one generic block for both
Recommend a: the intent template already works this way ("keep only the block
for this type"), and one file is one thing for the test to check.

**Q2. Where do questions, answers and amendments live?** (B1-B5)
a) one `## Decisions` block, first heading of the spec and the plan, holding
questions, weak points, answers and amendments · b) questions at the top,
`## Amendments` at the end · c) as today, wherever the draft puts them
Recommend a: one place to look, and the one place `/auto`'s stops and the
inbox can point to.

**Q3. How is the plan's "Verified against the codebase" bounded?** (B10)
a) only entries a subtask or test cites, each tagged with its subtask, plus a
standard subtask 0 that re-reads them · b) a cap of about 40 entries · c) none
in the plan; the implementer's subtask 0 gathers them
Recommend a: the plan stays checkable at approval and carries nothing no step
uses; §123's re-read becomes the rule, not a one-off.

**Q4. Does the intent template change?** (B13)
a) no · b) prompts only (tooling constraints, prerequisites), headings kept ·
c) restructure, with its own decisions block
Recommend b: Problem / Outcome / Constraints hold up; only the prompts are
game-only, and keeping the headings leaves §111's skill edit untouched.

**Q5. A size guideline?** (B8, B12, B21)
a) none · b) a target in each template, not checked · c) a target and a check
in `sdlc:scan` or `check:intent`
Recommend b: a target nudges the drafter; a check would ROUTE big but sound
intents and adds a reader to keep.

**Q6. Where does a review's evidence go?** (B15)
a) last in `review.md`, after a fixed separator line · b) its own
`review-evidence.md` · c) where it is today
Recommend a: no reader changes, and `/konmari`'s "append" already lands at the
end, where the evidence now is.

**Q7. Where do earlier review rounds go?** (B17-B19)
a) `review-history.md`, newest first; `review.md` keeps one line per round ·
b) below `# Round N (history)` in `review.md`, as today · c) dropped (git keeps
them)
Recommend a: §110's report goes from 1604 lines to about 120; the cost is one
more file name in four allow-lists.

**Q8. Where does the review format live?** (B14)
a) `intents/_templates/review.md`; the policy keeps the rules and points to it
· b) the fenced example in `REVIEW-POLICY.md`, as today
Recommend a: the four templates sit together and the test can read all of them.

**Q9. Does the `new-sdlc-project` kit follow here?** (Out of scope)
a) later, its own intent · b) in this intent
Recommend a: the kit lives in `~/.claude/skills/`, outside the repo, which this
repo's agents never edit; it can copy the merged templates.

**Q10. The inbox's words for a stop that needs an answer.** (B23; found while drafting)
a) name the file by stop kind (spec or plan `## Decisions`, review
`## Findings`) · b) keep "answer in review.md" for all six
Recommend a: today a `spec questions` stop says "answer in review.md", where
the questions are not.

**Q11. The review's plain lines and the header fields: which first?** (B15; found while drafting)
a) plain lines, then the fields, still before the first `##` · b) the fields
inside an HTML comment, hidden when rendered · c) fields first, as today
Recommend a: the reader meets words first and every parser still finds the
fields; hidden fields get missed in a hand edit.

**Q12. How is a "Needs decision:" finding written?** (B15; found while drafting)
a) like a question: options a), b) and a one-line recommendation · b) free text
Recommend a: the maintainer answers a finding the same way as a spec question.

### Weak points

- The required-headings test (AC1) checks that names agree, not that a skill
  writes good content under them.
- Size targets (Q5 b) are unchecked; long artefacts may stay long.
- Moving history (Q7 a) adds `review-history.md` to the lists §123 B14 and
  §116 also edit in `deliver-lib.mjs`; whichever merges second rebases.
- The verdict words (B16) are a fixed table; a new verdict or stop needs the
  table edited too, and nothing but AC4 ties them.
- The intent's evidence for git safety (§112's incident, §111 round 1
  MEDIUM-3) was taken from the intent, not re-read: neither review is
  committed yet.

## Sources that apply

| Source | What it settles |
| --- | --- |
| `REVIEW-POLICY.md` → "The report" | the header block "Structured so `/grid` can count verdicts"; earlier rounds "move below a `# Round N (history)` heading with their header fields turned into list items, so the scan reads only the current verdict" |
| `REVIEW-POLICY.md` → "Merging" rule 1 | "every commit after it touches only that intent's `review.md`, `metadata.yml`, `konmari.md` or a file under its own `live-check/` folder" |
| `intents/README.md` → "Drafting an artefact" | one batched question round; Assumptions; the `main` commit; the stamp; "Report what is weak" |
| `scripts/intent-check-lib.mjs` `parseReviewHeader` | "the `key: value` lines before its first `## ` section"; stops at `^## \|^# Round\b` |
| `scripts/intent-check-lib.mjs` `liveCheckResult` | the first `result:` line in `## Live check`, before `# Round <n> (history)` |
| `scripts/scan-lib.mjs` `parseReviewFields` | `verdict`, `tier`, `round`, `sampled` by `^<key>:` anywhere; `run`, `diff-read`, `sample-result` from the header |
| `scripts/deliver-lib.mjs` `routeReasonStated`, `commitAccepted` | ROUTE reason read in the current round outside `## Type check`; the files allowed after `reviewed-commit` (`:112`) |
| `scripts/check-intent.mjs:179` | branch mode fails while `review.md` or `metadata.yml` is uncommitted |
| `scripts/inbox-io.mjs` `reviewPageLink` | the last URL in the first `## Live check` section |
| `scripts/inbox-lib.mjs` `answerWords` | `needs-answer` → "answer in review.md, then `/drain`" |
| `scripts/size-budget-lib.mjs:62` | `budget:` lines read only under `## Where this goes` |
| `scripts/gate-forms-docs.test.mjs` | scans every file in `intents/_templates/` for old gate forms; pins four identical sentences |
| `.claude/skills/konmari/SKILL.md` §5 | "Append (never rewrite) a section to the round's `review.md`" |
| §123 spec B17 | changes `/konmari` §2 and §4's diff to `git log -p --first-parent --no-merges base..HEAD`; this spec touches §5 only |
| §111 (branch) | bumps `/intent` to 0.1.6 |

Ground (grep of `##` headings on `0c75a19`): of 50 specs, 11 have a question
or decision heading in 6 forms ("Questions for the owner" ×5, "Open
questions" ×2, "Owner's decisions", "Decided by the owner", …); about 20
mention an amendment, 5 under a heading, the rest inline; 10 plans carry gaps
or spec changes under 5 headings ("Spec gaps" ×6, "Gaps for the owner", "Spec
change(s) this plan needs" ×2, …). All 82 `review.md` files have `verdict:`,
`tier:`, `reviewed-commit:` and `round:`.

## Behaviour

**The decisions block (spec and plan)** *(Q2)*

- **B1 — One place.** `spec.md` and `plan.md` have `## Decisions` as their
  first `##` heading, after the preamble ("Written against `main` at …",
  links). It holds, in this order: one line "What you decide"; `### Open
  questions` (spec, items Q1…) or `### Gaps` (plan, items G1…, from the spec
  or, for a fix or refactor, the intent); `### Weak points`; `### Answers and
  amendments`. An empty part says "None".
- **B2 — An item.** First line `**Q<n>. <question>** (<the B, AC or subtask
  it decides>)`; then the options, `a) … · b) …`, one line each where they
  fit; then `Recommend <letter>: <reason>` in one line. Lines that depend on
  it are marked *(Q<n>)* (*(G<n>)*) and written as if the recommendation is
  taken.
- **B3 — "What you decide".** One sentence naming the open items and the gate:
  "Answer Q1-Q4 (or say all recommended), then `spec_accepted`." With nothing
  open: "Nothing open: accept or say what to change."
- **B4 — An answer.** One bullet under `### Answers and amendments`:
  `- <YYYY-MM-DDTHH:MMZ> <handle>@<computer>: "<the words>" — Q1 a, Q2 b`.
  The person is the one who answered (`npm run whoami` when an agent writes it
  on their words). The item's Recommend line gains `→ taken: <letter>`. A
  non-recommended answer edits its *(Q<n>)* lines before the gate is
  recorded.
- **B5 — An amendment.** A change after the gate (a plan gap that changes the
  spec, a review's "Needs decision:", a maintainer's change) is a bullet `A<n>`
  in the same part: who, when, the words, the source (`plan G2`, `review r2
  F3`) and the B or AC changed. The changed line is edited in place and marked
  *(A<n>)*. No separate `## Amendment` heading.

**The spec template**

- **B6 — Sections.** `## Decisions`, `## Sources that apply`, `##
  Behaviour`, `## Interpretations`, `## Acceptance criteria`, `##
  Non-functional`, `## Out of scope`, `## Assumptions I made`, in that order.
- **B7 — Two forms** *(Q1)*. Sources and Non-functional each carry two blocks
  under `<!-- Keep one: game rule | kit tooling -->`. The game-rule blocks are
  today's. The tooling Sources: the policy or doc sections it amends (quoted),
  the earlier specs it builds on, the scripts and their readers
  (`path` `symbol`). The tooling Non-functional asks, each as one bullet:
  **Git safety** (what it may write, push or delete; tests in a temp dir,
  never the real repo or remote); **Records others read** (files, header
  keys, headings, stop reasons, gate forms it touches; old forms still
  accepted); **Size and lint** (files near 500 lines, `budget:` lines, the
  warning cap); **Same words in several files** (sentences a test pins, e.g.
  `gate-forms-docs.test.mjs`, and which copies change together); **Skill
  versions** (which stamps bump).
- **B8 — Size** *(Q5)*. A comment under the title: "Aim for 250 lines or
  fewer." Nothing checks it.

**The plan template**

- **B9 — Sections.** `## Decisions`, `## Goal`, `## Risks`, `## Verified
  against the codebase`, `## Where this goes` (unchanged; read by
  `size-budget-lib.mjs`), `## Subtasks`, `## Tests`, `## Validation`, `##
  Assumptions I made`, `## Progress` (the marker, unchanged).
- **B10 — Verified, bounded** *(Q3)*. "Re-read on `main` at `<hash>`", then
  `path:line — what is there (S<n>)`, one per reliance a subtask or test
  cites; an entry with no subtask tag is dropped. Subtasks start with a
  standard **0**: re-read every entry on the branch's base; a moved line is
  noted in `## Progress`; a changed meaning stops (`spec or plan amendment
  needed`).
- **B11 — Validation.** `npm run verify`; `npm run check:intent`; `npm run
  e2e` when the paths call for it; and one `Live check:` line: `owed (rule
  <1|2|3>)` with draft steps, each tagged `agent`, `agent, owner judges` or
  `owner only — <reason>`, or `not owed — <reason>`. "Manual browser check"
  is gone.
- **B12 — Size** *(Q5)*. "Aim for 350 lines or fewer, Verified included."

**The intent template** *(Q4)*

- **B13 — Prompts only.** Headings unchanged. Constraints' prompt adds "for
  kit tooling: the records other scripts read, git safety, sentences kept
  identical across files" and "hard prerequisites (they go in `blocked_by:`)".
  Feature's **Users** adds "maintainers, the skills and agents"; **Rulebook
  basis** adds "or kit tooling — no rule". "Aim for 80 lines or fewer."

**`review.md`**

- **B14 — A template file** *(Q8)*. `intents/_templates/review.md` is the
  layout. `REVIEW-POLICY.md` → "The report" keeps its heading, the meaning of
  each field and verdict, and the round rule, and points to the template; the
  fenced example leaves the policy (one copy).
- **B15 — Order** *(Q6, Q11, Q12)*:
  1. stamp; `# §<id> review, round <n> — <title>`;
  2. three plain lines, each starting with `**` (never `word:`, so no parser
     reads them as fields): `**What changed.** <one sentence>`,
     `**Verdict.** <B16's words>`, `**You.** <the next step, with the words to
     type>`;
  3. the header fields, names and values unchanged, before the first `##`;
  4. `## Findings`: `**F<n> · <SEVERITY>** \`file:line\` — <what is wrong>.`
     then `Needs rework: <fix>`, or `Needs decision:` with options `a) …`,
     `b) …` and `Recommend <letter>: <reason>`, or `Worth a look.`; "None"
     when there are none;
  5. `## The change`; 6. `## Read before approving` (Reviewed tier);
     7. `## Live check`; 8. `## Not checked`; 9. `## Earlier rounds` (round 2
     on);
  10. a line `---`, then `Evidence: what the verdict rests on.`, then `##
      Passes`, `## Type check`, `## Mutants` (one table row per mutant,
      survivors first), `## Verified myself vs. taken on trust` (re-runs
      marked **Coordinator, re-run**, unchanged), then `## KonMari check`
      last, appended by `/konmari` (unchanged); `/review` never writes that
      heading (*amended, review F1 a*).
- **B16 — Verdict words.** `attest`: "attest — no finding needs rework;
  approve if you agree (Attested tier: this report is the review)."
  `escalate`, `diff-read: not-needed`: "escalate — no finding needs rework;
  Reviewed tier: read `## Read before approving`, then approve." With
  `diff-read: needed`: "… and read the diff: <reason>." `rework`: "rework —
  <n> findings need rework, <m> of them your decision." The template holds
  the table.
- **B17 — Earlier rounds** *(Q7)*. When `/review` writes round n+1, round n
  moves to `review-history.md` (stamped by `/review`), newest first, under
  `# Round <n> (history)` with its header fields as list items (`- verdict:
  rework`) and its text verbatim. `review.md`'s `## Earlier rounds` has one
  line per round: `- r<n>: <verdict> — F1 fixed, F2 decided b (<who>)`. An
  old-layout `review.md` (rounds below `# Round N (history)`) is migrated the
  same way, verbatim, the first time a new round is written over it.
- **B18 — Allowed after `reviewed-commit`.** `review-history.md` joins
  `review.md`, `metadata.yml`, `konmari.md` and `live-check/**` in
  `commitAccepted` (`deliver-lib.mjs`), the branch-mode uncommitted check
  (`check-intent.mjs:179`), `REVIEW-POLICY.md` → "Merging" rule 1, `/live-check`
  §1's precondition and `intents/README.md`'s layout.
- **B19 — The ROUTE reason.** `routeReasonStated` skips `## Earlier rounds`
  as it skips `## Type check`, so an earlier round's reason never counts.
- **B20 — Readers otherwise unchanged.** `parseReviewHeader`,
  `parseReviewFields`, `liveCheckResult`, `reviewPageLink`, the orchestrator's
  reads and `/konmari`'s append read both layouts as they do today.
- **B21 — Size** *(Q5)*. "Aim for 200 lines or fewer, quoted hunks aside."

**Skills, inbox, test**

- **B22 — Skills follow.** `/intent`, `/spec`, `/build-plan` and `/review`
  name their template's sections and write them; stamps bump to
  `spec@0.2.0`, `build-plan@0.3.0`, `review@0.4.0`, and `intent` to one above
  `main`'s at build time (0.1.7 if §111 is merged first). `/spec` step 3 and
  `/build-plan` step 3 write their round into `## Decisions`. `/auto`'s stop
  reports point to `spec.md` or `plan.md` → `## Decisions` (spec questions,
  plan found the spec incomplete) or `review.md` → `## Findings` (decision,
  amendment, critical), and its re-check reads the previous round from
  `review-history.md` (or below `# Round` in an old file). `/live-check`
  takes B18. Each edited `SKILL.md` bumps `metadata.version`. Stop reasons,
  gates and `metadata.yml` fields do not change.
- **B23 — Inbox words** *(Q10)*. `answerWords` for `needs-answer` names the
  place by stop: `spec questions` → "answer in spec.md → Decisions, then
  `/drain`"; `plan found the spec incomplete` → "answer in plan.md →
  Decisions, then `/drain`"; `plan exists unapproved` → "approve plan.md
  (`plan_approved`) or say redraft, then `/drain`" *(settled G1 b)*; the
  others keep "answer in review.md", made "answer in review.md → Findings,
  then `/drain`".
- **B24 — Old artefacts stay valid.** No existing intent file is rewritten
  (B17's migration happens only when a new round is written).
  `check:intent`, `sdlc:scan`, `deliver`, `inbox`, `sessions` and the
  orchestrator give the same results on every committed artefact as before.
- **B25 — The agreement test.** A test fails when a template's `##` headings
  and its skill disagree, when the review template's header keys differ from
  the keys the readers parse, or when a template still says "Manual browser
  check".

## Interpretations

- "Opens with two or three plain lines" (intent Outcome) is read as three
  bold-led lines above the header fields; the fields stay visible (Q11).
- "Earlier rounds no longer bury the current one" is read as moving them out
  of the file (Q7), since the current round is already on top today.
- "The tooling one asks for git safety, size/lint, and identical-sentence
  documents": two more bullets are added (records others read; skill
  versions), because §110 and §104's reviews both found reader breakage.
- The policy's "header fields turned into list items" for history rounds is
  not what §110's file does (its history keeps `verdict: rework` lines);
  B17 writes list items, as the policy says.

## Acceptance criteria

- **AC1 (B6, B9, B13, B14, B22, B25)** — every `##` heading of each template
  is named in its skill, and every `## ` heading a skill names exists in its
  template; `REVIEW-POLICY.md` names `intents/_templates/review.md`. Test:
  `scripts/templates-docs.test.mjs`, with a planted mismatch shown to fail.
- **AC2 (B14, B25)** — the review template's header keys are exactly
  `verdict, tier, reviewed-commit, round, sampled, run, live-check,
  diff-read, sample-result`. Test: `scripts/templates-docs.test.mjs`.
- **AC3 (B15, B16, B20)** — a filled report in the new layout (fixture)
  gives the same values from `parseReviewHeader`, `parseReviewFields`,
  `liveCheckResult`, `routeReasonStated` and `reviewPageLink` as the same
  report in today's layout. Test: `scripts/review-layout.test.mjs`.
- **AC4 (B16)** — the template's verdict table has one line per verdict and
  the `diff-read: needed` case. Test: `scripts/templates-docs.test.mjs`.
- **AC5 (B24)** — every committed `intents/*/review.md` parses to a verdict in
  `attest | escalate | rework`, with `tier`, `reviewed-commit` and `round`.
  Test: `scripts/review-layout.test.mjs`.
- **AC6 (B18)** — a commit after `reviewed-commit` touching only
  `review-history.md` is accepted; one touching it and `spec.md` is not.
  Test: `scripts/deliver-lib.test.mjs`. Branch mode fails with an
  uncommitted `review-history.md`: `scripts/check-intent.test.mjs`.
- **AC7 (B19)** — a ROUTE reason only under `## Earlier rounds` is not
  stated; one in `## Findings` is. Test: `scripts/deliver-lib.test.mjs`.
- **AC8 (B23)** — `spec questions`, `plan found the spec incomplete` and
  `decision needed` stops get their file's words. Test:
  `scripts/inbox-lib.test.mjs`.
- **AC9 (B11)** — no template contains "Manual browser check"; the plan
  template's Validation has a `Live check:` line. Test:
  `scripts/templates-docs.test.mjs`.
- **AC10 (B1-B5, B15)** — readability, judged by a maintainer: the review
  shows §122's report and §110's round 9 rewritten in the new layout (under
  `## Read before approving`) and a spec `## Decisions` block filled from
  §123's questions. Manual, at review.

## Non-functional

<!-- kit tooling form (B7), used here on itself -->

- **Git safety:** the new tests read committed files and in-memory strings
  only; no git writes, no temp repo needed. `check-intent.test.mjs`'s
  existing temp-repo harness covers AC6's second half.
- **Records others read:** header keys, `## Live check`, `## Type check`,
  `## Where this goes`, `## Progress`, `# Round N (history)` (old files) and
  every stop reason are unchanged. New: `review-history.md` (B18), `##
  Earlier rounds` (B19), `## Decisions` (read by no script).
- **Size and lint:** `intent-check-lib.mjs` is 463 lines and untouched;
  `deliver-lib.mjs` 279, `inbox-lib.mjs` 153, `check-intent.mjs` 186 grow by
  a few lines. No budget line; the warning cap does not rise.
- **Same words in several files:** `gate-forms-docs.test.mjs`'s sentences
  are untouched; it scans the new `intents/_templates/review.md` for old gate
  forms, so the template uses only the stamp form.
- **Skill versions:** B22. The scan counts stamps by skill name, so old
  stamps stay counted (`artefactOrigins`).
- **Engine, save format, undo, harness:** none; no `src/` change.
- **Live check:** none owed by path (no `.claude/settings.json`, no UI);
  AC10 is read at review.

## Out of scope

- Rewriting existing intents' artefacts (B24).
- The `new-sdlc-project` kit's copies *(Q9)*: a later intent.
- New stop reasons, gates or `metadata.yml` fields.
- The agents' own report wording (`.claude/agents/`, `.codex/agents/`): they
  say "the report format in `REVIEW-POLICY.md` → 'The report'", which still
  resolves through B14's pointer.
- A check on artefact length (Q5 c).

## Assumptions I made

- The plan's block is named `### Gaps`, not "Spec gaps", because a fix or
  refactor plan's gaps are in the intent.
- Weak points move into `## Decisions` (B1); the skills still repeat them in
  their report.
- Earlier rounds' findings keep their F numbers; a new round numbers from F1.
- The verdict words in B16 are drafted here; the plan may tidy their
  wording, not their meaning.
- §116 and §123 edit `deliver-lib.mjs` and `/konmari` in other places; no
  blocker is recorded, only a rebase by whichever merges second.

## Amendments

- 2026-12-21, eric@new-lenovo: "124 G1 b" — the plan's gap G1: B23 gives a `plan exists unapproved` stop its own words (approve plan.md or say redraft).
- 2026-12-21, eric@new-lenovo: "124 F1 a" — review round 1, F1: in B15 item 10, `## KonMari check` moves after `## Verified myself vs. taken on trust`, last in the file, where `/konmari`'s append lands; `/review` never writes that heading.
