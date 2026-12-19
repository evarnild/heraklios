<!-- generated-by: heraklios/intent@0.1.5 -->
# §111 — Drafting an intent claims its id on main, so two computers never draft the same id

**Type:** feature
**Originator:** the owner (see §110)
**Source:** split from the first draft of §110 (owner: "Should we already create the sub intents? if yes, create all of them now", 2026-12-19)

## Problem

`npm run queue -- --next-id` (`scripts/queue-lib.mjs` `nextId`) counts the ids in
`plan-history.md`, `OVERVIEW.md` and the `intents/` folders on `main`, on local
branches and on disk. A draft on the other computer that is not on `main` yet is
invisible to it, so both people can draft the same §N; the clash shows only at
merge, after specs, plans and commits already cite the id.

## Outcome

- `/intent` (and `npm run queue -- --next-id`) fetches first and counts
  `origin/main` and the remote intent branches too.
- Drafting an intent commits its folder to `main` and pushes it at once, with its
  holder (§110), before anything else references the id; the draft stays a draft
  (no gate).
- When that push is rejected because the other computer pushed first, the draft
  is re-numbered (folder, title line, metadata, nothing else exists yet) and
  pushed again; a test drives this race with two clones.
- With no remote (or offline), `/intent` says the id is unclaimed and how to claim it later.

## Constraints

- Never a forced push; the push is of `main` only and only the new intent folder.
- The claim is an agent pushing to `main` on the person's `/intent` request; the
  spec says whether that request is enough or the person confirms the push
  (today an agent pushes only on an explicit request, `CLAUDE.md` "How work flows").

## Type-specific questions

### Feature
- **Users:** both co-owners drafting intents.
- **Rulebook basis:** digital-only.
- **Known simplification it removes:** none.
- **Decided with the owner (2026-12-19), for the whole §110–§113 set:**
  co-owners (either may record any gate and deliver; each intent names its
  holder, who approves its gates by default, the other on request); intent
  branches are pushed to GitHub while in progress; drafting an intent claims its
  id by committing and pushing its folder to `main` at once.
- **Open design questions (for the spec):**
  - Whether `/intent`'s request covers the claim push, and the wording in the rules.
  - What happens to a draft that is abandoned after its claim (status `abandoned` on `main`).
  - Whether `OVERVIEW.md`/`plan-history.md` ids still count.

## Assumptions I made

- The race window is small (two people rarely draft in the same minute), but it
  is handled, not ignored.
