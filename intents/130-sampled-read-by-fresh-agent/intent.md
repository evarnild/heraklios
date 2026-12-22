<!-- generated-by: heraklios/intent@0.1.8 -->
# §130 — Sampled changes are read after merge by a fresh agent, and a maintainer judges its account

**Type:** feature
**Originator:** the owner: "for the sampling loop, replace the full diff read with a sampled read by a fresh agent, which I then judge"
**Source:** the review-pass survey of 2026-12-22 (in conversation); `REVIEW-POLICY.md` → "Against rubber-stamping"

## Problem

`REVIEW-POLICY.md` promises that every fifth approved manual change and
every third approved auto-run change "gets a full diff read by you after
merge", as the check on whether the checker can be trusted. It never
happens: 16 delivered intents carry `sampled: yes` and not one
`sample-result` has been written. Nothing asks for the read (it is in no
inbox), and a full diff read by a person is the step §104 removed at merge
because reports replaced it. So the policy's main protection against
rubber-stamping exists only on paper, and nobody learns whether reviews
miss defects.

## Outcome

- Each sampled change is read after its delivery by a fresh agent that has
  seen neither its review report nor its reviewer's reasoning, and that
  reports what the review missed (or that it found nothing), with evidence.
- A maintainer reads that account and records the result
  (`sample-result: clean` or `sample-result: found — <what>`), as today; the
  agent never records it.
- A sampled read that is due or waiting for a judgement shows in
  `npm run inbox` with the words that move it, so it cannot be forgotten.
- The scan shows how many sampled reads were done, clean and found.

## Constraints

- Changing `REVIEW-POLICY.md`, the skills and the agents is Reviewed tier.
- Independence, as for the live check (§104): the agent's brief holds the
  intent, the spec and the merged diff, not `review.md`, `konmari.md` or the
  review rounds; the policy must not claim it is a person's read.
- A found defect opens a fix intent with `follows_up: <id>`, as today; a
  sampled read is not a gate and blocks nothing.
- Records others read: `sampled:`, `sample-result:`, `sdlc:scan`, `/grid`,
  and deliver's sampling slot (§113 B9) keep their meaning.
- One heavy step at a time: a sampled read that runs mutants or the suite is
  a heavy step for `/drain`.

## Type-specific questions

### Feature
- **Users:** the maintainers (who judge), the coordinator (who launches), a new or existing fresh reader agent.
- **Rulebook basis:** kit tooling, no rule.
- **Known simplification it removes:** none.
- **Open design questions:**
  1. Who reads: the `heraklios-reviewer` agent with a post-merge brief, or a
     new `heraklios-sampler` agent?
  2. What it does: read only, or also a few mutants of its own choosing?
  3. When it runs: by itself after delivery, at the end of `/drain`, or only
     when a maintainer asks (`/sample <id>`)?
  4. Where its account is kept (a file in the intent folder, a private page
     like the live check, or both), and what the maintainer reads first?
  5. Does the 1-in-5 / 1-in-3 rate stay now that a read costs tokens, not
     the maintainer's time?
  6. The backlog: read all 16 owed changes, the most recent few, or start
     counting from this change?
  7. A HIGH found by a sampled read: does it also raise the rate or the tier
     of the path it came from, as the policy says today ("move the path to
     Reviewed")?

## Assumptions I made

- The maintainer still decides `sample-result`; the agent proposes.
- The sampling slot stays set by delivery (§113 B9); only what happens with
  the slot changes.
- No `blocked_by`: §129 edits the same policy section list; text overlap only.
