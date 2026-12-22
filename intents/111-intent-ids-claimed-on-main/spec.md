<!-- generated-by: heraklios/spec@0.1.0 -->
# §111 spec — Drafting an intent claims its id on main, so two computers never draft the same id

Accepted intent: [intent.md](intent.md)

Written against `main` at `69c04b1`.

**Decided with the owner (2026-12-19, "all recommended, public work in progress is fine"):** 1. `/intent` covers the claim push, as a named exception, with `--no-claim` (B7). 2. Unpushed commits touching only `intents/` go along and are listed; anything else refuses (B6). 3. `claim` also pushes §110 hold, first-take and abandon records, on request (B13, B14).

**Binding from §110's accepted spec** ([../110-two-people-two-computers/spec.md](../110-two-people-two-computers/spec.md)):
the first use is one person on two computers; a record names its person as
`<handle>@<computer>` with a UTC stamp `YYYY-MM-DDTHH:MMZ` (§110 B2, B4);
`holder:` lives in `metadata.yml` on `main` and `/intent` sets it (§110 B9);
§110 does not push ("Pushing that commit is §111's (claim) and §113's
(delivery) business; this spec does not push", §110 B11). This spec makes the
claim push.

## Sources that apply

| Source | What it settles |
| --- | --- |
| `scripts/queue-lib.mjs:162-174` `nextId` | "One more than the highest `§N` in the given texts (plan-history.md, OVERVIEW.md) and the highest id in `ids` (the intent folders on main and on every local branch, B6). `§6.13` counts as 6." |
| `scripts/queue.mjs:78-90` `allIntentIds` | counts `main`, every `refs/heads` branch and the `intents/` folders on disk; no remote ref, no fetch |
| `.claude/skills/intent/SKILL.md` §4 step 1 | the id is taken from `npm run queue -- --next-id`; the skill writes the folder, leaves every gate empty |
| `CLAUDE.md` "How work flows" | "An agent merges, pushes, deletes a branch or removes a worktree only when the owner explicitly asks for that action in the current conversation, never on its own initiative" |
| `REVIEW-POLICY.md` → "Merging" | "A request covers the change it names and does not carry over to the next one"; a standing instruction, memory or `CLAUDE.local.md` brief does not count |
| `intents/README.md` → "Status values" | `draft` → … `done` (or `abandoned` / `deferred`); `queue-lib.mjs` `TERMINAL_STATUSES = ['done', 'abandoned', 'deferred']` |
| §110 spec B2, B4, B9, B11 | `whoami`, the stamp, `holder:` on `main`, the hold commit |
| git state at `69c04b1` | `main...origin/main [ahead 7]`: local `main` routinely carries unpushed record commits (drafts, gates) |

## Behaviour

**Counting ids across both computers**

- **B1 — `--next-id` fetches first** (*amended, fetch a*). `npm run queue -- --next-id`
  fetches through §112's fetch (B7 of §112: `git fetch --prune --quiet origin`,
  15 s cap, never a push) before counting, unless given `--no-fetch`; §111 has no
  fetch of its own. stdout stays one bare number; every warning goes to stderr.
- **B2 — It counts the remote.** On top of today's sources it counts the
  `intents/` folders on `origin/main` and on every remote intent branch
  (`refs/remotes/origin/feat/*`, `fix/*`, `refactor/*`, `adjust/*`, `exp/*`),
  and the `§N` in `origin/main`'s `plan-history.md` and `OVERVIEW.md`.
- **B3 — `OVERVIEW.md` and `plan-history.md` still count.** Their `§N` keep
  counting (local `main`, working copy, and now `origin/main`), with the
  existing `§6.13` → 6 rule: ids from before `intents/` live only there.
- **B4 — No remote, or offline** (*amended, F4 a*). When there is no `origin` remote or the fetch
  fails, `--next-id` still prints the local count and writes to stderr one line:
  `not fetched (<reason>): §<n> is unclaimed until npm run claim -- <n> succeeds`.
  The listing modes (`npm run queue`, `--json`) fetch through §112's fetch
  (§112 B7), not one of §111's own; `--no-fetch` skips it.

**The claim**

- **B5 — `/intent` commits and claims at once.** After writing the folder
  (status `draft`, every gate empty, `holder:` this clone's `<handle>@<computer>`
  from §110's `whoami`), `/intent` commits the folder alone on `main` in the main
  checkout with the message
  `§<id>: intent drafted (by /intent; claimed by <handle>@<computer> <stamp>)`
  and runs `npm run claim -- <id>` before it writes anything else that cites
  the id (no other file, no branch, no worktree). If `whoami` fails, `/intent`
  stops before writing the folder (§110 assumption).
- **B6 — `npm run claim -- <id>`.** A new script (`scripts/claim.mjs`, logic in
  `scripts/claim-lib.mjs`). It runs only in the main checkout with `main`
  checked out, and:
  1. fetches `origin`;
  2. checks what it would push: every commit in `origin/main..main` touches
     only files under `intents/` (records: drafts, gates, holders, statuses),
     and the commit for `<id>` adds files in one folder `intents/<id>-<slug>/`
     only. Anything outside `intents/` makes it refuse, naming the commits
     (that is code on `main`, §113's business);
  3. if `origin/main` moved, rebases those unpushed record commits onto it
     (`git rebase origin/main`; they are local-only, so no pushed history is
     rewritten);
  4. pushes with `git push origin main` (never `--force`, `--force-with-lease`
     or a `+` refspec, never another ref), and reports the commits it pushed.
- **B7 — The request covers the push.** Asking for `/intent` is the explicit
  request for its claim push, and for nothing wider: the push of `main` that
  B6 allows, once, for that intent. `CLAUDE.md` "How work flows",
  `REVIEW-POLICY.md` → "Merging" and `intents/README.md` → "Who edits what" name
  this as the one exception, in these words: "`/intent` claims its id: asking
  for `/intent` is the request to commit the new intent's folder on `main` and
  push `main` once, without force, under `npm run claim`'s checks (§111)." A
  person can opt out with `/intent --no-claim …` (the folder is committed but
  not pushed, and the report says how to claim later). Any later
  `npm run claim` by an agent needs the person's explicit request naming it.
- **B8 — The draft stays a draft.** `claim` refuses an intent whose
  `metadata.yml` (as committed) has a gate recorded or a `holder:` that is not
  this clone's, when that folder is new to `origin/main`. A claim never writes
  a gate, `status`, `auto_*` or any other field.

**The race**

- **B9 — Rejected push → renumber.** When the push is rejected as
  non-fast-forward, `claim` fetches again and goes on as below only if
  `origin/main` (or a remote intent branch) now holds an `intents/<id>-*`
  folder that is not this one; otherwise it pushes again with the same id
  (amended 2026-12-19, owner: "111b"). When the fetch in step 1, or that
  fetch, shows such a folder, `claim` renumbers the unclaimed draft to the new `nextId` (B2 sources, after a
  fresh fetch) and pushes again. Renumbering changes exactly: the folder name
  (`<new>-<slug>`), `id:` in `metadata.yml`, the `§<old>` in `intent.md`'s title
  line and any other `§<old>` inside that folder's two files, and the claim
  commit's message; it rewrites that one local commit (it was never pushed). It
  tries at most 3 times, then stops with the draft committed locally, unclaimed.
- **B10 — Other rejections stop.** A rejection that is not non-fast-forward
  (authentication, protection rule, network) stops at once: nothing is
  renumbered or rewritten; the report quotes git's message and says the draft is
  committed locally, unclaimed, and the command to retry.
- **B11 — The person hears the final id.** `/intent`'s report starts with the
  claimed id, and says `renumbered §<old> → §<new> (§<old> was claimed from
  <other holder> first)` when B9 happened, reading the other folder's `holder:`.

**Claims made later**

- **B12 — No remote, offline, or `--no-claim`.** The folder is committed on
  `main` and not pushed; `/intent` says `§<id> is unclaimed: the other computer
  may take the same id. Claim it with npm run claim -- <id> before you start its
  spec or plan.` A later `npm run claim -- <id>` follows B6-B10, renumbering if
  the id was taken meanwhile; since it runs before anything cites the id, the
  folder is the only thing renamed. `/spec` and `/build-plan` warn (not refuse)
  when the intent's folder is not on `origin/main`.
- **B13 — Holder and status records ride the same command.** A §110 hold
  commit (`npm run hold`, or the first-take holder commit of `/spawn`/`/auto`,
  §110 B10-B11) touches only `intents/`, so `npm run claim -- <id>` pushes it
  under B6 when the person asks; `hold` says so in its output. It never
  renumbers an intent already on `origin/main`.
- **B14 — An abandoned claim.** A claimed draft that will not be pursued gets
  `status: abandoned` on `main` with a `# <reason>` comment (written by the
  person, or by an agent on their request), and its folder stays forever: the
  id is never reused, because `nextId` counts every folder whatever its status.
  The queue already lists it as `stopped`. Pushing that record is a
  `npm run claim -- <id>` on request (B13). A claimed folder is never deleted
  from `main`.

## Interpretations

- **"The push is of main only and only the new intent folder"** (intent,
  Constraints). Read as: the claim pushes `main` and no other ref, and carries
  no change outside `intents/` and no edit of another intent's `intent.md`,
  `spec.md` or `plan.md`; record commits already sitting unpushed on local
  `main` (gates, holders, earlier drafts) may ride along and are listed. Strictly
  "only the folder" would refuse every claim while `main` is ahead with gate
  records (it is ahead 7 at `69c04b1`), or require building the commit on
  `origin/main` beside a diverged local `main`. Owner question 2.
- **"Nothing else exists yet"** (intent, Outcome, on renumbering). Read as: the
  claim runs before any file outside the folder cites the id, so renumbering
  touches only the folder and its one commit. A draft that already has a spec,
  plan or branch is past claiming; `claim` refuses to renumber it and says so.
- **"Remote intent branches"** (intent, Outcome). The branch prefixes of
  `intents/README.md` (`feat/`, `fix/`, …) on `origin`, which §112 pushes; until
  §112 lands there are none, and counting them costs nothing.
- **Which remote.** `origin` only, the one remote today; a clone with another
  remote name is "no remote" (B4).

## Acceptance criteria

- **AC1 (B1-B4)** — `scripts/queue-lib.test.mjs`: `nextId` with an
  `origin/main` text and remote-branch ids counts them; `§6.13` still 6;
  `OVERVIEW.md`/`plan-history.md` ids still count. `scripts/queue.test.mjs`:
  `--next-id --no-fetch` never calls `fetch`; with a failing fetch stdout is one
  number and stderr has the "not fetched" line.
- **AC2 (B6, B8, B10)** — `scripts/claim-lib.test.mjs`: the push plan accepts
  intents-only commits and refuses one touching any path outside `intents/`;
  refuses a new folder with a gate set or another holder; the push arguments are
  exactly `push origin main` (no force flag, no `+`, no other ref); a
  non-fast-forward is told apart from other rejections by git's message.
- **AC3 (B9)** — `scripts/claim-lib.test.mjs`: renumbering rewrites the folder
  name, `id:`, the title line and in-folder `§<old>`, and nothing else (a
  `§<old>` inside a quoted older id such as `§1110` is left alone).
- **AC4 (B9, B11) — the race with two clones.** `scripts/claim.test.mjs`
  (real git in a temp dir, no network): a bare origin, clones A and B, both
  draft id N with different holders; A claims; B's claim is rejected, renumbers
  to N+1 and pushes; origin `main` then has both folders with distinct ids, B's
  title line reads `§N+1`, no forced update appears in the bare repo's reflog,
  and B's output names A's holder.
- **AC5 (B4, B12)** — `scripts/claim.test.mjs`: a clone with no `origin`
  commits and does not push, and prints the unclaimed message; a later claim
  after the other clone took the id renumbers.
- **AC6 (B5, B7, B11, B12, B13, B14)** — a docs test (beside §110's AC7 grep):
  `.claude/skills/intent/SKILL.md` names `npm run claim` and `--no-claim`; the
  exception sentence of B7 appears in `CLAUDE.md`, `REVIEW-POLICY.md` and
  `intents/README.md`; `intents/README.md` "Status values" says an abandoned
  claimed folder stays.
- **AC7 (manual, the owner on the second computer)** — after `/intent` on one
  computer, `npm run queue -- --next-id` on the other prints the following id.

## Non-functional

- **Engine/presentation split, save format, undo, AI/harness:** not touched; the
  development kit only (`scripts/`, `.claude/skills/intent`, docs, `package.json`).
- **Size:** `scripts/queue.mjs` is 100 lines; the remote-ref listing goes in
  `session-io.mjs` or `claim-lib.mjs`, not a new copy in each script.
- **Privacy:** the claim message and output name `<handle>@<computer>` only.
- **No live check:** nothing under the live-check paths changes.

## Out of scope

- Pushing intent branches (§112), and pushing `main` after a delivery or any
  commit outside `intents/` (§113).
- The queue listing showing drafts that are on `origin/main` only (the listing
  reads local `main`; after a fetch and `git pull` they appear).
- Pulling or merging `origin/main` into local `main` beyond B6 step 3's rebase of
  unpushed record commits.
- Renumbering an intent that already has a spec, plan, branch or worktree.

## Assumptions I made

- **The `/intent` request covers the push (B7)**, with a named exception in the
  rules and a `--no-claim` opt-out, because the intent wants the push "at once,
  before anything else references the id" and an extra "yes" each time is a
  window the other computer can use. Owner question 1.
- **Record commits ride along (B6, Interpretations).** Owner question 2.
- **The claim command also pushes hold and abandon records (B13, B14)**, since
  §110 B11 hands the hold push to this spec and a hold that stays on one
  computer protects nothing. Owner question 3.
- Three renumber tries are enough: the intent's own assumption is that two
  drafts in the same minute are rare.
- `/intent` runs in the main checkout with `main` checked out (today's
  practice: `8a1b051 §110: intent drafted (by /intent)` is on `main`); `claim`
  refuses elsewhere rather than committing to `main` from a worktree.
- The fetch is `git fetch origin` with git's own credentials; no token or
  `gh` call is added.

## Amendments

- 2026-12-21, eric@new-lenovo: "111 fetch a, merge main into 111 and 113" — with §112 on `main`, B1 uses §112's single fetch (with `--prune`) instead of its own fetch without `--prune`. An id only on a remote branch deleted from origin is no longer counted; `deliver` deletes a branch only after merging it, so its folder is on `main` and still counted. `main` is merged into the branch (not rebased).
- 2026-12-22, eric@new-lenovo: "111 F1 F2 F5, F3 a F4 a" (answered "yes") — B4: the listing modes no longer "never fetch". Since §112, `npm run queue` and `--json` fetch through §112's fetch, the same one `--next-id` and the claim use; §111 adds no fetch of its own.
