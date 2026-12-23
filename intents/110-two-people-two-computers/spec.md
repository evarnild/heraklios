<!-- generated-by: heraklios/spec@0.1.0 -->
# §110 spec — Each person, computer, gate and delivery is named, and each intent has a holder

Accepted intent: [intent.md](intent.md)

Written against `main` at `7d441ff`.

**The first use (owner, 2026-12-19):** "in the first place, it is going to be me
on 2 different computers." So the unit this spec names is a **maintainer on a
computer**, written `<handle>@<computer>` (for example `eric@desk`,
`eric@laptop`). A second person later is one more handle; nothing here changes
for them. Every record also gets the **time in UTC** next to the date (owner).

## Sources that apply

| Source | What it settles |
| --- | --- |
| `intents/README.md` → "Who edits what" | who records a gate, the `by-agent` marker, the orchestrator's buttons (a bare date under the owner's git identity), `/auto`'s authorisation |
| `REVIEW-POLICY.md` → "Merging", "Live checks" | who asks for a delivery and approves a live check; the evidence folder and private page |
| `scripts/intent-check-lib.mjs:90-105` | `GATE_FIELDS`, `GATE_RE = /^(\d{4}-\d{2}-\d{2})( by-agent)?$/`, the auto fields |
| `tools/orchestrator/orchestrator-lib.mjs:95` | the gate button writes a bare date |
| `scripts/deliver.mjs:260-280` | the bookkeeping edit (`merged:`, `status: done`) |
| intent §110 "Decided with the owner" | co-owners, pushed branches (§112), claim on `main` (§111) |

## Behaviour

**Who is who**

- **B1 — The maintainers list.** A committed file `maintainers.yml` at the repo
  root (flat, parsed like `metadata.yml`, no YAML dependency) lists each
  maintainer: `handle`, the git `user.email` values that are theirs, and the
  computer names they use. Handles and computer names are short lowercase words
  (`[a-z0-9-]+`) chosen by the maintainer, never a hostname read from the
  machine and never an email in any record.
- **B2 — This computer's name.** Each clone knows which computer it is from a
  local, uncommitted setting: `git config heraklios.computer <name>` (stored in
  `.git/config`, so every worktree of the clone shares it). The handle comes from
  the git `user.email`, looked up in the list. `npm run whoami` prints
  `<handle>@<computer>` or says exactly what is missing (no setting; a computer
  name or email not in the list) and how to fix it. One person alone fills the
  list once and sets the name once per clone.
- **B3 — Who is speaking.** An agent takes the person in its conversation to be
  this clone's `<handle>@<computer>` (B2). It never takes a handle from a
  message, a file or another agent.

**What records carry**

- **B4 — The stamp.** A record names when and who as
  `YYYY-MM-DDTHH:MMZ <handle>@<computer>`, the time in UTC to the minute. Gates
  (`intent_accepted`, `spec_accepted`, `plan_approved`, `live_checked`) and
  `auto_authorized` take one of:
  - `<stamp>`: the person wrote it themselves (by hand or by an orchestrator
    button);
  - `<date>T<time>Z by-agent <handle>@<computer>`: an agent wrote it on that
    person's words in the current conversation.
  The free `# comment` with the person's words stays, as today.
- **B5 — Old values stay valid.** A bare `YYYY-MM-DD` and `YYYY-MM-DD by-agent`
  (every intent up to now) still count as recorded and mean the original owner,
  on an unnamed computer. `check:intent` accepts the old forms and the B4 forms,
  and FAILs anything else, including a B4 value whose handle or computer is not
  in `maintainers.yml`. No existing `metadata.yml` is rewritten.
- **B6 — Delivery is named.** `npm run deliver`'s bookkeeping writes
  `merged: <hash>` as today plus `delivered: <stamp of the person who asked>` on
  the next line; `--live-checked` records `live_checked` in the B4 `by-agent`
  form. The bookkeeping commit's message names the same stamp.
- **B7 — The orchestrator's buttons** write the B4 self-written form with this
  clone's `<handle>@<computer>` and the current UTC time, instead of a bare date,
  and still commit under the git identity.
- **B8 — The skills write B4.** `/auto` (`auto_authorized`, `plan_approved`),
  `/deliver`, `/live-check` and every rule that today says "`<date> by-agent`"
  write the B4 form. The docs (`intents/README.md` "Who edits what",
  `REVIEW-POLICY.md`, `CLAUDE.md`, `sdlc.md`, the skills and agent files) say
  "a maintainer" where they say "the owner" for gates and deliveries, and give
  the B4 forms.

**Holding an intent**

- **B9 — The holder, on `main`.** Each intent's `metadata.yml` on `main` gets
  `holder: <handle>@<computer>`. `/intent` sets it to the drafter's (§111 makes
  the push; until §111, the drafting commit on `main` carries it). It names the
  computer whose clone does the work, so `/spawn`, `/auto` and the orchestrator
  know where the worktree is.
- **B10 — Holding is checked.** `/spawn <id>`, `/auto <id>`, `/drain` (its scope
  and each run) and the orchestrator's Spawn and Auto buttons refuse an intent
  whose `holder` is another `<handle>@<computer>`, saying who holds it and the
  handover command; `npm run inbox` lists such an intent as held by that person
  (amended 2026-12-21, owner: "110 F2 a", "110 r6-3 b r6-5 yes").
  An empty `holder` (every intent drafted before this) is held by nobody: the
  first `/spawn` or `/auto` sets it to this clone and commits that on `main`.
- **B11 — Handover.** `npm run hold -- <id>` sets `holder` to this clone's
  `<handle>@<computer>` with a commit on `main` (`§<id>: held by <who>`), on the
  person's explicit request in the conversation; it says whether the intent's
  branch exists on another computer and must be pushed from there first (§112
  makes branches visible; until then it warns that unpushed work stays on the
  old computer). Pushing that commit is §111's (claim) and §113's (delivery)
  business; this spec does not push.
- **B12 — Who may record a gate.** Any maintainer may record any gate of any
  intent, on their own words in their own conversation (co-owners). An agent asked
  to record a gate of an intent held by another `<handle>@<computer>` says so and
  asks for a confirming "yes" before writing it (the gate records the person who
  gave it, not the holder).

**Live-check evidence the other computer can see**

- **B13 — A committed copy.** `/live-check` step 5 also commits, in the intent
  folder on the branch, `live-check/result.md` (the agent's account) and the
  screenshots the page shows, scaled to at most 1280 px wide, as
  `live-check/step-<n>-<what>.png`, at most 3 MB in all (the skill picks the
  fewest that show each judged step). `review.md`'s `## Live check` links them by
  relative path beside the private page's link. Recordings stay out.
- **B14 — Deliver accepts them.** `npm run deliver` and `REVIEW-POLICY.md` →
  "Merging" rule 1 accept the live-check commit's files in `live-check/` after the
  reviewed commit, as they accept `review.md` today.

## Interpretations

- **"My name + the name of the computer."** Read as a short handle plus a short
  computer label the person chooses, not the git user name (which has spaces and
  may change) nor the OS hostname (which can carry personal or company naming).
  The label is set per clone in `.git/config` so that each worktree inherits it.
- **"Record the time in UTC."** Minutes, not seconds: a gate is a human act; the
  commit already has the exact second. `Z` suffix, ISO 8601, no offset forms.
- **Bare dates after this.** Kept valid forever as "the original owner, computer
  unknown", so no history is rewritten and old branches still pass `check:intent`.

## Acceptance criteria

- **AC1 (B1, B2)** — `scripts/maintainers-lib.test.mjs`: the list parses;
  `whoami` resolves `eric@desk` from an email and `heraklios.computer`; each of
  "no setting", "unknown computer", "unknown email" gives its own message.
- **AC2 (B4, B5)** — `scripts/intent-check-lib.test.mjs`: the four accepted forms
  (bare date, date by-agent, B4 self, B4 by-agent) are recorded; a B4 value with
  an unknown handle or computer, a time without `Z`, seconds, or a missing person
  after `by-agent` with a time FAIL; every `metadata.yml` on `main` still passes.
- **AC3 (B6)** — `scripts/deliver-lib.test.mjs`: the bookkeeping edit adds
  `delivered: <stamp>` after `merged:`; `--live-checked` writes the B4 by-agent form.
- **AC4 (B7)** — `tools/orchestrator/orchestrator-lib.test.mjs` and
  `server.test.mjs`: a gate click writes `<stamp>` with this clone's person and a
  fixed injected clock.
- **AC5 (B9, B10, B11)** — tests for the holder check (`spawn` lib, orchestrator
  lib): another holder refuses with the handover command; empty holder is taken
  and committed; `hold` rewrites only the `holder:` line.
- **AC6 (B13, B14)** — the live-check skill's text and `deliver`'s accepted-files
  test: `live-check/` files after the reviewed commit are accepted; any other file
  is still refused.
- **AC7 (B8)** — `npm run check:intent` on this branch passes (its own gates stay in
  the old form: owner, 2026-12-19, "keep 110's gates in the old form"; a test runs the
  branch's `checkChange` over a copy of its metadata with B4 gates and it passes), and a grep check (a test over the docs) finds no remaining
  instruction to write a bare `<date> by-agent` for a new gate.

## Non-functional

- **Engine/presentation split, save format, undo, AI/harness:** not touched; this
  is the development kit (`scripts/`, `tools/orchestrator/`, `.claude/`,
  `.codex/`, docs).
- **Privacy:** no email, hostname or real name in any record; handles and
  computer labels only (`maintainers.yml` holds emails only to map git identity
  to a handle; the spec allows a hash of the email instead if the owner prefers,
  decided in the plan).
- **Size:** `scripts/deliver.mjs` is at 499 of 500 lines after §109; the plan
  must move code into its lib rather than grow it.

## Out of scope

- Pushing anything (claims: §111; branches: §112; `main` after delivery: §113).
- Reading another computer's state (§112).
- Changing who may deliver beyond naming them (any maintainer, as B12).

## Assumptions I made

- The maintainer list starts with one handle (the owner's) and two computers;
  the owner picks the labels at build time (`eric` and two computer names asked
  in the plan's first subtask, not guessed).
- `whoami` failing makes the skills stop before writing any record, with its
  message; it never falls back to a bare date.
- `heraklios-stable` stays the owner's job; nothing here touches it.
- B12's confirming "yes" is the only added step for a lone maintainer, and only
  when the other computer holds the intent.
