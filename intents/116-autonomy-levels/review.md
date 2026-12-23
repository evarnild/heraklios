<!-- generated-by: heraklios/review@0.4.1 -->
# §116 review, round 4 — An autonomy level, chosen when an intent is accepted, lets low-risk intents approve their own live check and deliver themselves

**What changed.** Round 3's findings were fixed by hand, and `main` (with §127 and §128) was merged in with two conflicts resolved.

**Verdict.** rework — 9 findings need rework, 3 of them your decision (F2, F3, F5, all answered). Round 3's findings are closed for the cases they reported.

**You.** Nothing open: F2, F3 and F5 are answered ("116 F2 a, F3 a, F5 b") and recorded in `spec.md` as A6 to A9. The fixes go on the branch, then a fresh review. Until then, set no intent to `autonomy: deliver`.

verdict: rework
tier: reviewed
reviewed-commit: 084ed420
round: 4
sampled: no
run: manual
live-check: owed
diff-read: needed — 29 hunks on Reviewed paths against `main` change what the coordinator may do without a person's word, over the policy's "more than about ten"

The tier comes from input 1, the paths: `REVIEW-POLICY.md` and files under `.claude/skills/**`.

## Findings

**F1 · HIGH** `scripts/deliver-push.mjs:162-182` (`runPush`), stop text from `scripts/main-sync.mjs:189` — "push main" does not recognise an undo made on the other computer, and the commands it prints drop the work.
- Run in two clones: B delivers §61 automatically, undoes it and pushes. A, whose `main` is behind, runs `--auto 61`, then `--push`. The push stops on a conflict in `metadata.yml` only and says to merge `origin/main`, resolve and run again. In that merge the work is already gone, with no conflict shown.
- Result after following it: origin says `status: done`, `delivered: … by-auto`, the work is not on origin, and the branch is deleted on both sides. `--undo 61` followed by `--push` was the right way out, and works.

Blocks: yes
Needs rework: after `runPush`'s fetch, refuse when `origin/main` holds a `Revert §<id>:` that local `main` lacks for an id in the batch, and name `undo §<id>` as the way out. Test it with two clones, checking the files on origin.

**F2 · HIGH** `scripts/deliver-push.mjs:62` (`autoStartProblem`), `scripts/main-story.mjs:71` (`refusalOnMain`) — `--auto` merges an intent that a maintainer has undone, when the undo is only on `origin/main`.
- Every story read uses local `main`, so neither the undo, the lowering nor the voided approval is seen, even after a fetch. Nothing reaches origin, because the push stops (F1). It needs a handover with `npm run hold` first.
- B5 says an undone intent stays `supervised` until a maintainer raises it; G4 says `--auto` does not look at origin. The two conflict here.

Blocks: yes
Needs decision:
a) `--auto` and both `check` kinds also read `origin/main` as last fetched, without fetching, and refuse when it holds an undo that `main` lacks · b) `--auto` refuses whenever `main` is behind `origin/main` as last fetched · c) keep G4 and rely on F1's stop
Recommend a: it closes the case, adds no network step, and leaves an ordinary behind `main` alone. → taken: a (A6)

**F3 · MEDIUM** `spec.md` B8 and B14 (A2) against `scripts/live-approval.mjs:51-57`, `scripts/deliver.mjs:222-230` and `intents/README.md` — two behaviours of the code are not in the spec: an approval counts only for the current review, and finishing a red automatic merge needs an approval.

Blocks: yes, for the wording only
Needs decision:
a) add both to the spec and keep the code · b) narrow the first rule to intents at `deliver` now, so a lowered intent could be delivered on an old approval
Recommend a: the code is right and only the record is missing. → taken: a (A7, A8)

**F4 · MEDIUM** `.claude/skills/auto/SKILL.md` steps 0, 1 and 9 (`:49-60`, `:79-82`, `:506-507`), `.claude/skills/deliver/SKILL.md:60-62` — the "write only on `main`" rule and the "write the stop first" rule also catch merges that were not automatic, or are already pushed (both readers).
- An ordinary supervised `/deliver` that goes red in `verify` leaves such a merge too. The text then forbids every commit on the branch, where the rework and its review belong, and has the run write `red verify after the auto merge` for a merge that was not automatic. The inbox then offers an undo that `--undo` refuses.
- A stray `/auto` on an intent delivered and pushed long ago writes `delivered, push pending`, and the inbox asks for a "push main" that has nothing to push.
- B1 says supervised "behaves exactly as today". The scripts have it right: `mainSpeaks` and `isAutoMerge` limit the rule to automatic merges.

Blocks: no on its own; it belongs in the same rework
Needs rework: one definition in step 0, used by steps 1 and 9 and by `/deliver`: the queue row's `main_speaks` (an automatic merge that is not undone, or an undone one not yet rebuilt); step 1's stop only while `origin/main` does not hold that merge. Pin the sentences.

**F5 · MEDIUM** `REVIEW-POLICY.md:38`, `scripts/autonomy-lib.mjs:164-179` (`REVIEWED`) — the level can deliver changes to its own rules.
- None of the scripts that decide or perform a delivery is on the Reviewed row, nor are `maintainers.yml`, `intents/README.md`, `CLAUDE.md` or the `verify` line of `package.json`. Run: a change that empties `deliver-auto.mjs`, rewrites `intents/README.md` and adds a maintainer was `eligible` and merged by `--auto`.

Blocks: no. A maintainer has to set the level on such an intent, and "push main" is still theirs.
Needs decision:
a) add these files to the Reviewed row and to `REVIEWED` · b) leave the tiers alone, but let the level refuse these files, with a test that derives the script list from the imports of `deliver.mjs`, `autonomy.mjs` and `check-intent.mjs` · c) leave it
Recommend b: it closes the hole without making every script change a Reviewed one. → taken: b (A9)

**F6 · LOW** `.claude/skills/auto/SKILL.md:107-129` with step 9 item 0, `scripts/autonomy.mjs:109` (`lower`) — §128's mutant stop can damage the record of a delivered intent.
- `/auto <id>` on an intent at `delivered, push pending` looks for a left mutant first. When the restore is refused it stops with `mutant left in worktree`, which lowers the level: that empties the `by-auto` `live_checked:` of a booked delivery and makes its `delivered:` value invalid.

Blocks: no
Needs rework: `lower` does nothing when `main`'s record is booked, and for such an intent the mutant rule only reports.

**F7 · LOW** `scripts/deliver.mjs:96-98` — no test covers `--auto` with a left mutant. §128's spec relies on that stop covering `--auto`. It does; only the test is missing.

Blocks: no
Needs rework: one case in `deliver-auto.test.mjs`.

**F9 · LOW** `.claude/skills/auto/SKILL.md:56-60` and step 9 — undone and not rebuilt, the text says which copy to read but not where to write (second reading). A stop then goes to the branch, while the queue and the inbox keep reading `main`, so nobody sees the reason.

Blocks: no
Needs rework: "read and write `main`'s copy until the branch is rebuilt", and the same in step 9.

**F10 · LOW** `.claude/skills/auto/SKILL.md:463-464` against `:483-484` — the sentence about an owed live check is never reached (second reading). The dry run comes first and already fails on the void approval, so the run stops with `ship dry-run blocked` instead of asking for the approval. It fails safe.

Blocks: no
Needs rework: at `:463`, except when `check:intent` fails only because a live check is owed: then stop with `live check owed`.

**F8 · LOW** Worth a look (no change needed). Each fails safe or needs a step by hand:
- **A good approval can be voided in three ways.** A second review of unchanged code voids it; §137's plan says it should still count there. So does shortening the comment on the line, and so does a date-only approval repeated on the same day. The cost is one more message.
- **The queue reads `main` while the branch has a newer review.** After a red auto merge, a rework and a new review, the queue still shows `main`'s old stop and `live_checked: true`. An approval written there does not count for the branch, and `/deliver` refuses.
- **"Push main" can stop during clean-up.** If a branch has later commits and its worktree is already gone, `branch -d` is refused and the remaining clean-ups are skipped. The push itself is done. This was so before the merge.
- **`--undo` and `--push` do not look for a left mutant.** The real `verify` refuses one. "Push main" therefore stops before pushing; an undo is committed first and then reports red.
- **`update-branch` can carry auto-delivered merges to GitHub on another intent's branch** (round 1 F16, unchanged).

## The change

- Round 3's fixes (1ac9f3b6, aff078b5): delivery asks again for an undo after it has brought `main` up to date; `scripts/live-approval.mjs` is the one place that says whether a live-check approval counts; finishing a red automatic merge needs an approval on `main`; the skills say which copy of the record counts.
- The queue, the inbox, the drain, the sessions view and the orchestrator page read `main`'s record while it speaks for the intent (`mainSpeaks`).
- The merge of `main` (084ed420): both sides' lines are kept in the two resolved files. One line is new on purpose: under `--auto`, `deliver` does not push the intent's branch before the merge (§127 does so on a plain delivery), because B8 and G4 say `--auto` sends nothing; "push main" pushes it in its remove step. One test covers it.

## Read before approving

The 13 hunks on Reviewed paths since round 3 that are §116's own. The other 16 are in `review-history.md` under round 3. The merge resolution touched no Reviewed path.

### `.claude/skills/auto/SKILL.md`

```diff
@@ -49,5 +49,13 @@
-- `intents/<id>-*/metadata.yml` exists (on `main`, or on the intent's
-  branch in its worktree once spawned: read the worktree's copy then, unless
-  `main` already holds a `Merge §<id>:` commit: from then on read `main`'s copy,
-  `git show main:intents/<id>-<slug>/metadata.yml`, where an automatic
-  delivery's stops and a lowering are) and
+- **Which copy of `metadata.yml` counts**, for every read and write below:
+  `main`'s before the branch exists, the worktree's once spawned, except:
+  - while `main` holds a merge of the intent that is not undone (`git log main
+    -1 --format=%s -E --grep="^(Merge|Revert) §<id>:"` starts with `Merge`),
+    read `main`'s copy (`git show main:intents/<id>-<slug>/metadata.yml`) and
+    **write only on `main`**: no commit on the branch and no `push-branch`,
+    whatever a step below says;
+  - once that merge is undone (it starts with `Revert`), read `main`'s copy
+    until the branch is rebuilt: when `npm run deliver -- <id> --dry-run`
+    reaches its step list and no longer says the branch holds the reverted
+    commits, read and write the branch's copy again (the rebuild carries
+    `auto_round:` over, so the rounds used still count).
+- `intents/<id>-*/metadata.yml` exists and its
```
Ends round 3's "reads `main` for ever". Right for an automatic merge; too wide for a plain one (F4). Second reading: objection, now part of F4, and F9.

```diff
@@ -67,2 +75 @@
-   Once `main` holds a `Merge §<id>:` commit, reverted or not, read `main`'s
-   copy (step 0). For the stops `delivered, push pending`, `undone, rebase
+   Read the copy step 0 names. For the stops `delivered, push pending`, `undone, rebase
```
Leaves the rule in one place, step 0. Right. Second reading: agrees.

```diff
@@ -71,0 +79,4 @@
+   While `main` holds a standing merge and its copy says none of those three
+   (a session closed after `--auto`, before its stop), write the stop on `main`
+   first: `delivered, push pending` when `merged:` is filled in, else `red
+   verify after the auto merge` (and lower the level).
```
Prevents a second merge after a closed session. The same reach problem as above (F4). Second reading: objection, now part of F4; right for the case it was written for.

```diff
@@ -130 +141 @@
-| red verify after the auto merge | the maintainer chooses: "undo §<id>", or the cause cleared and their `/deliver <id>` |
+| red verify after the auto merge | the maintainer chooses: "undo §<id>", or the cause cleared and their `/deliver <id>`. When the review says `live-check: owed` and `main`'s copy has no approval, ask for it with that: "live check approved <id>, /deliver <id>" (lowering emptied a `by-auto` record, and `/deliver` stops without one) |
```
Matches what `deliver` did in my runs. Second reading: agrees.

```diff
@@ -344,0 +356,4 @@
+- **A recorded `live_checked:` does not always count.** One from before an undo
+  does not, and neither, under the level (also after a lowering), does one given
+  before the current review. The scripts decide (`scripts/live-approval.mjs`):
+  the queue's `live_checked` is then false and a new approval replaces the line.
```
Agrees with the script. The spec does not say it yet (F3). Second reading: agrees.

```diff
@@ -353 +368,2 @@
-  When `live_checked:` is already recorded, run neither and go to step 8.
+  Run the check whatever `live_checked:` holds: when it prints `live_checked
+  is already recorded`, that approval counts: go to step 8.
@@ -357 +373 @@
-  with `live check owed` and relay what it printed.
+  with `live check owed` and relay what it printed (`already recorded` apart).
```
Two hunks. The script, not the agent, now says whether an old record counts. Right. Second reading: both agree.

```diff
@@ -385,12 +401,6 @@
-Report:
-
-> ready: `/deliver <id>`
-
-with the verdict, tier, round count, the dry-run's report, and the
-sampling line (`sampled: yes` means a post-merge full read is due). If the
-dry-run shows something in the way, stop with `auto_stopped: ship dry-run
-blocked` and relay it. Set `auto_stopped: ready for /deliver` and commit it, so
-`npm run sessions` shows the end state, then `npm run push-branch -- <id>`.
-
-**Under `autonomy: deliver`** (`intents/README.md` → "The autonomy level"), a
-clean dry run is not the end. Run `npm run autonomy -- check <id> deliver`. On
+**Under `autonomy: deliver`** (`intents/README.md` → "The autonomy level"),
+this comes before any `ready` report or stop. First clear an old stop: empty
+`auto_stopped`, commit, `npm run push-branch -- <id>`, then the dry run (a stop
+left there reads as "the run is stopped"). Something in the way of the dry run
+is `ship dry-run blocked`, as below. A clean dry run is not the end: run
+`npm run autonomy -- check <id> deliver`. On
```
The level's path now comes first, so step 9 no longer lowers it before it is used. Clearing the old stop is safe: every stop that needs a person has already lowered the level. Second reading: agrees, apart from the order in F10.

```diff
@@ -413,0 +424,2 @@
+When the refusal says a live check is owed (an approval from before an undo or
+the current review), it is not ready either: stop with `live check owed`.
```
Avoids a "ready" that `/deliver` would refuse. Right. Second reading: objection, now F10.

```diff
@@ -415,0 +428,10 @@
+Otherwise, and where the paragraph above ends at "ready", report:
+
+> ready: `/deliver <id>`
+
+with the verdict, tier, round count, the dry-run's report, and the
+sampling line (`sampled: yes` means a post-merge full read is due). If the
+dry-run shows something in the way, stop with `auto_stopped: ship dry-run
+blocked` and relay it. Set `auto_stopped: ready for /deliver` and commit it, so
+`npm run sessions` shows the end state, then `npm run push-branch -- <id>`.
+
```
The old text, moved below the level's path. Right. The exit-2 sentence before it still says "as above". Second reading: agrees.

```diff
@@ -425 +447,2 @@
-On each stop, before you report:
+On each stop, before you report (while `main` holds a merge of the intent that
+is not undone, step 0: items 0 and 1 write on `main`, and nothing is pushed):
```
Keeps the branch tip still, so "push main" can remove the worktree. It follows step 0's test (F4). Second reading: objection, now part of F4, and F9.

### `.claude/skills/deliver/SKILL.md`

```diff
@@ -56,0 +57,6 @@
+- **Finishing a red automatic merge** stops at `live-check` while the review
+  owes a check and `main`'s record holds no approval (lowering emptied the
+  `by-auto` one). Ask the maintainer to approve the live-check result; with
+  their words, `--live-checked` writes them to `main`'s record first. While
+  `main` holds a merge of an intent that is not undone, write its record on
+  `main` only.
```
Agrees with `approveOnMain`. The last sentence has F4's reach. Second reading: agrees on the live check; the last sentence is part of F4.

### `.claude/skills/drain/SKILL.md`

```diff
@@ -119 +119 @@
-  next pass. Words that name no id authorise nothing.
+  next pass. Words that name no id authorise nothing, except "push main" (the `/deliver` skill's request, which takes no id).
```
Matches what the inbox tells the maintainer to say. Right. Second reading: agrees.

The resolution, in `scripts/deliver.mjs` (not a Reviewed path):
```diff
-  pushBeforeMerge(root, loc);
+  if (!opts.auto) pushBeforeMerge(root, loc); // §116 B8, G4: `--auto` sends nothing; "push main" pushes the branch in its remove step
```
Second reading: agrees.

The second reading was done by a fresh reviewer who had not seen this report. It found nothing that leads to a wrong merge or to a person's gate recorded without their words.

## Live check

- owed: the paths (`tools/orchestrator/` is not on the list, but its page's behaviour is) and rule 3 — the orchestrator page in a real browser, and a real `/drain` under the level. Run it after the rework.
- Compared with round 2: step 3 now also sends the undone merge with "push main" (A4); step 2 gives `--run` without its slash; step 5 expects 906 to be sampled too; step 6 records 906's read first.
- **Setup for steps 1 to 7.** Never run these commands in the real checkout. Use Git Bash, in a new empty folder:
  - `git clone -q --bare --no-local <worktrees>/116-autonomy-levels origin.git`, then `git -C origin.git update-ref refs/heads/main <the reviewed commit>`, `git -C origin.git symbolic-ref HEAD refs/heads/main` and `git -C origin.git remote remove origin`.
  - `git clone -q origin.git repo`, then `cd repo`. `git remote -v` must show only your `origin.git`; if not, stop.
  - `git config user.name live`, `git config user.email <a made-up address>`, `git config heraklios.computer sandbox`.
  - `npm run -s whoami -- --hash` prints a line. Add it to the end of `maintainers.yml` with the handle `live`, and commit. `npm run -s whoami` now says `live@sandbox`.
  - `export HERAKLIOS_SHIP_VERIFY='node -e "process.exit(0)"'` (a stand-in for `verify`). For a red one, put `HERAKLIOS_SHIP_VERIFY='node -e "process.exit(3)"'` in front of that single command.
  - Save this as `../probe.mjs`. `node ../probe.mjs <id> <deliver|supervised> [judged|agent]`, run in `repo`, makes a reviewed intent on its own branch and worktree:
```js
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
const [id, level, live] = process.argv.slice(2);
const wt = `../heraklios-wt/${id}-probe`, dir = `${wt}/intents/${id}-probe`;
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();
git('worktree', 'add', '-q', '-b', `adjust/${id}-probe`, wt, 'main');
mkdirSync(dir, { recursive: true });
writeFileSync(`${wt}/docs/probe-${id}.md`, `probe ${id}\n`);
writeFileSync(`${dir}/intent.md`, `# Probe ${id}\n`);
writeFileSync(`${dir}/metadata.yml`, `id: ${id}\nslug: probe\nholder: live@sandbox\ntype: adjustment\nstatus: in-review\ntitle: Probe ${id}\nreview_tier:\nautonomy: ${level === 'deliver' ? 'deliver 2026-12-20T10:00Z live@sandbox' : 'supervised'}\nintent_accepted: 2026-12-20T10:00Z live@sandbox\nlive_checked:\nmerged:\ndelivered:\nauto_authorized: 2026-12-20T10:00Z live@sandbox\nauto_round: 1\nauto_stopped:\n`);
git('-C', wt, 'add', '.'); git('-C', wt, 'commit', '-q', '-m', `§${id}: probe`);
const rc = git('-C', wt, 'rev-parse', '--short', 'HEAD');
const step2 = live === 'judged' ? 'agent, owner judges' : 'agent';
const section = live ? `\n## Live check\n\n1. [agent] one\n2. [${step2}] two\n3. [agent] three\n\nresult: pass\n- step 1 [agent]: pass\n- step 2 [${step2}]: pass\n- step 3 [agent]: pass\n` : '';
writeFileSync(`${dir}/review.md`, `# §${id} review\n\nverdict: attest\ntier: attested\nreviewed-commit: ${rc}\nround: 1\nsampled: no\nrun: auto\nlive-check: ${live ? 'owed' : 'not-needed'}\ndiff-read: not-needed\n\n## Findings\n\nNone\n${section}`);
git('-C', wt, 'add', '.'); git('-C', wt, 'commit', '-q', '-m', `§${id}: review`);
```
- steps (I ran 1 to 7 at 0869fd13; the expected results are what I saw):
  1. [agent] `node ../probe.mjs 901 deliver judged`, then `npm run autonomy -- check 901 live-check --recheck 1,3`, then `npm run autonomy -- lower 901 --reason "live check owed"`
     — you should see: "not eligible: … a step is judged or owner-only", exit 2. The 901 worktree's `metadata.yml` then reads `autonomy: supervised    # lowered by auto: live check owed, was deliver …`.
  2. [agent] `node ../probe.mjs 902 deliver agent`, the same check for 902, then `npm run autonomy -- record-live-check 902 --recheck 1,3 --run "auto 902"`, the check once more, `npm run check:intent -- adjust/902-probe`, and `npm run autonomy -- lower 902 --reason "live check mismatch"`
     — you should see: `eligible`; `recorded live_checked by-auto in <hash>`, and a comment that ends `run: live@sandbox "/auto 902"`; then "live_checked is already recorded", exit 1; `type-check: PASS`; after the lowering, an empty `live_checked:`.
  3. [agent] `node ../probe.mjs 903 deliver` and a red `npm run deliver -- 903 --auto`; `node ../probe.mjs 904 supervised` and `npm run deliver -- 904`; `node ../probe.mjs 905 deliver` and `npm run deliver -- 905 --auto`; `npm run deliver -- 903 --undo --words "undo 903"`; then `npm run deliver -- --push`
     — you should see: 903 "STOPPED verify … failed on main AFTER the merge"; 904 and 905 both "STOPPED start §903 is merged into main but not booked"; the undo "§903 is in review again (supervised)" with a full `git rebase --reapply-cherry-picks --onto main <hash> adjust/903-probe` line; the push "undone, with their reverts: §903", then "pushed origin/main …". `docs/probe-903.md` is not on origin's `main`, and all worktrees are still there.
  4. [agent] `npm run deliver -- 905 --auto`; `node ../probe.mjs 906 deliver`, a red `npm run deliver -- 906 --auto`, then a green `npm run deliver -- 906`; then `npm run deliver -- 904` and `npm run inbox`
     — you should see: 905 booked with "push pending: say "push main""; 906 booked, also without a push; 904 "auto-delivered changes wait to be pushed: say `push main` first"; the inbox item "push main: §905, §906 auto-delivered". Origin has not changed since step 3.
  5. [agent] `node ../probe.mjs 907 deliver`, `npm run deliver -- 907 --auto`, then `npm run deliver -- --push`. In `intents/907-probe/review.md` add the line `sample-result: found — wrong text` under `sampled: yes` and commit; then `npm run deliver -- 907 --undo --words "undo 907"` and the printed rebase in 907's worktree
     — you should see: the push "STOPPED start a sampled diff read is owed before the push: §907 …, §906 …" (which ids are sampled depends on the count). After the undo `docs/probe-907.md` is gone from `main`, and `review.md` there still holds the `found` line. After the rebase (in the `metadata.yml` conflict keep `main`'s lines, in `review.md` the branch's) `git diff --name-only main...HEAD` lists `docs/probe-907.md`.
  6. [agent] add `sample-result: clean` under `sampled: yes` in 906's `review.md` on `main` and commit; `git remote set-url --push origin DISABLED`; `npm run deliver -- --push`; `npm run inbox`; set the push address back to your `origin.git`; `npm run deliver -- --push` again; `npm run inbox`
     — you should see: "STOPPED push git push origin main was rejected", with the inbox item still there; then "pushed origin/main …", the worktrees and branches of 905 and 906 removed, 901 to 904 and 907 kept. `docs/probe-905.md` and `docs/probe-906.md` are on origin, `docs/probe-907.md` is not, and the inbox item is gone.
  7. [agent] commit a draft intent `intents/910-probe` on `main` in `repo` (title `Probe 910`, `status: draft`, empty `autonomy:` and `intent_accepted:`), run `node tools/orchestrator/orchestrator.mjs --port 5316`, and open `http://127.0.0.1:5316/`. In 910's row of the intent table choose `deliver`, wait 10 seconds, click `Record intent_accepted` and confirm, then click `Lower to supervised` and confirm. Stop only the server you started
     — you should see: `deliver` still chosen after the wait; a confirm that says what the level allows; a commit "§910: intent_accepted recorded with autonomy: deliver (orchestrator)"; then `autonomy: supervised    # lowered by live@sandbox (orchestrator), was deliver …`. No button on the page contains "push".
  8. [owner only — launches a real session that merges into your own `main`] set one small, accepted intent to `autonomy: deliver` in your own words, type `/drain <id>`, then "push main"
     — you should see: the run records the live check `by-auto` or stops and says why; it merges without pushing; it pushes only after your words.
- **Round 4's changes to these steps**, for the check after the rework (use the new reviewed commit):
  - **Steps 1, 2, 5 and 7** [agent]: unchanged.
  - **Step 3** [agent]: right after `probe.mjs 905`, also run `git push -q -u origin adjust/905-probe~1:refs/heads/adjust/905-probe`.
  - **Step 4** [agent]: after `--auto` of 905, `git ls-remote origin adjust/905-probe` still shows the older commit.
  - **Step 6** [agent]: the last push also says "deleted origin/adjust/905-probe".
  - **Step 9, new, after step 6** [agent]: an old approval does not deliver a new round.
    1. Run `node ../probe.mjs 908 deliver judged`. In its worktree set `live_checked: 2026-12-20T11:00Z live@sandbox` and commit. `npm run autonomy -- check 908 deliver` says `eligible`.
    2. Add `docs/probe-908b.md` and commit. Put that commit's hash in `reviewed-commit:` of `review.md` and commit. Run the check again, then `npm run deliver -- 908`.
    3. You should see: "not eligible: a live check is owed and not recorded … current review", exit 2; the delivery "STOPPED preconditions".
    4. `npm run deliver -- 908 --live-checked "live check approved 908"` then delivers it.
  - **Step 10, new, after step 9** [agent]: a red automatic merge needs an approval to finish.
    1. Run `node ../probe.mjs 909 deliver agent`, record its live check as in step 2 of round 3, then a red `npm run deliver -- 909 --auto`.
    2. Run `npm run autonomy -- lower 909 --reason "red verify after the auto merge"` and commit on `main`. Then `npm run deliver -- 909`.
    3. You should see: "STOPPED live-check … main's record holds no approval that counts", and origin unchanged.
    4. With `--live-checked "live check approved 909"` it books and pushes.
  - **Step 8** [owner only — launches a real session that merges into your own `main`]: unchanged, and best done last.

## Not checked

- The mutants listed below. They run on a separate copy of this commit while the rework goes on, and their results go into round 5's report.
- The skill text followed by a real `/auto` or `/drain`; the page in a browser; two real computers (clones were used).
- F2 after a real handover with `npm run hold`: by reading.
- `--auto` and `--push` with the real `npm run verify`.
- `npm run e2e`: not called for. No `src/` or `e2e/` path differs from `main`.

## Earlier rounds

- r1: rework — fixed for the cases reported (F7 decided b, F8 a, F9 a, by the maintainer); what was left became round 2's F1 to F6 and F8.
- r2: rework — F1 to F15, F17 and F18 fixed for the cases reported (F7, F8 answered as A4, A5). What is left near F1 and F4 is new F1, near F3 is new F2, near F2 is new F3, near F6 is in new F5. F16 needed no change.
- r3: rework — F1 to F4 and F6 to F9 fixed by hand ("116 by hand") for the cases reported; what is left near F1 is round 4's F1 and F2, near F3 its F4 and F9. F5 needed no change.

---

Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | findings (F2, F3, F4) |
| 2 | Type check | the only error is the owed live check |
| 3 | Rulebook fidelity | not applicable: no game rule touched |
| 4 | Tests prove the rule | findings (F1, F7); the mutants are still to run |
| 5 | Engine/presentation boundary | pass: no `src/` or `e2e/` path differs from `main` |
| 6 | Numbers in prose | pass for lint warnings; test counts not recounted |
| 7 | Documentation | findings (F3, F4) |
| 8 | Guardrails and hygiene | pass: `eslint .` 0 errors, 17 warnings, cap 17; `tsc --noEmit` exit 0; the changed scripts I counted are under 500 lines |
| 9 | Repository-specific footguns | not applicable: no drift, AI or map change |
| 10 | Architecture | pass: one place decides whether an approval counts, and §137's plan takes over the same function |

## Type check

```
type-check: FAIL (intent 116, feature)
  error: A live check is owed and not recorded. Do the steps in intents/116-autonomy-levels/review.md → ## Live check, then set live_checked: <stamp> in intents/116-autonomy-levels/metadata.yml.
  note:  75 file(s), 5417 line(s) changed outside intents/.
  note:  updates from main: 3
```
Exit 1. The owed live check is the maintainer's to clear.

## Mutants

Not run on this commit before the report; see "Not checked".

| # | File | Find | Replace | Why | Expected killer |
| --- | --- | --- | --- | --- | --- |
| N1 | `scripts/live-approval.mjs` | `return !!given && reviewedAt(root, given, dir) === current;` | `return !!given;` | an old round's approval counts again | `live-approval.test.mjs`, "check deliver, --auto and a plain delivery refuse it" |
| N2 | `scripts/deliver.mjs` | `refuse(undoneProblem(root, loc))` | `refuse(null)` | an undo from elsewhere is not seen | `deliver-finish.test.mjs`, F1 |
| N3 | `scripts/deliver.mjs` | `if (opts.liveChecked === null) throw` | `if (false) throw` | a red merge is finished without an approval | `deliver-finish.test.mjs`, F7 |
| N4 | `scripts/deliver.mjs` | `if (!opts.auto) pushBeforeMerge` | `if (true) pushBeforeMerge` | `--auto` pushes the branch | `deliver-auto.test.mjs`, "leaves origin's older copy" |
| N5 | `scripts/live-approval.mjs` | `/^autonomy:.*(\bdeliver\b\|#\s*undone:)/m` (type a plain pipe, without the backslash before it) | `/^autonomy:[ \t]*deliver\b/m` | the rule stops applying after a lowering | `live-approval.test.mjs`, "stays refused after the level is lowered" |
| N6 | `scripts/main-story.mjs` | `: holdsReverted(root, story, branch)` | `: false` | the branch speaks too early after an undo | `deliver-finish.test.mjs`, "and after an undo until the branch is rebuilt" |
| N7 | `scripts/deliver.mjs` | `if (mutant && !dryRun)` | `if (mutant && !dryRun && !auto)` | `--auto` merges with a left mutant | none expected: survives (F7) |
| N8 | `scripts/live-approval.mjs` | `.filter(Boolean).find((c)` | `.filter(Boolean).findLast((c)` | a replayed old approval counts as new | not sure; may survive |

And round 3's `g23`, `m7`, `g8`, `p2` and `p3`, which the rework says it now kills.

## Verified myself vs. taken on trust

Round 3's findings:

| Round 3 | Closed? | By which test |
| --- | --- | --- |
| F1 | yes for `/deliver`, also with a diverged `main` (I ran that); the `--auto` route is new F1 and F2 | `deliver-finish.test.mjs`, two clones, both forms |
| F2 | yes | `live-approval.test.mjs` (queue, inbox, page logic), `server.test.mjs` |
| F3 | yes; the text now reaches too far (new F4) | `gate-forms-docs.test.mjs`; the queue half in `deliver-finish.test.mjs` |
| F4 | a test exists for each of `g23`, `m7`, `g8`, `p2`, `p3` | `deliver-finish.test.mjs`, `deliver-batch-lib.test.mjs`; kills not re-run by me |
| F5 | no change was needed | – |
| F6 | yes | `live-approval.test.mjs`, two rounds |
| F7 | yes, also with a bare `supervised` on `main` (I ran that) | `deliver-finish.test.mjs` |
| F8 | point 1 by behaviour; points 2 to 4 are skill text | `deliver-finish.test.mjs`, `gate-forms-docs.test.mjs` |
| F9 | yes | `gate-forms-docs.test.mjs` |

"Fails without the fix" is the implementer's record in `plan.md`. I did not re-run it; the mutants below settle it.

- Reviewer, ran: 10 single test files (281 tests), `check:intent`, `tsc`, `eslint`, and the cases above in throwaway repositories.
- **Coordinator, re-run** — `npm run verify` on the merged tree, just before it was committed: exit 0, 198 files, 3327 tests, 17 warnings.
- **Coordinator, re-run** — the new test for `--auto` and the branch push: it fails when the condition is taken out.
- **Coordinator** — resolved the two conflicts; read the code behind F2: `autoStartProblem` and `refusalOnMain` read local `main` only.
- On trust: the two-clone runs behind F1 and F2, and both readers' simulations.
