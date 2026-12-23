// The git half of syncing local `main` with `origin/main` (§111). Shared with
// §113's delivery, which adds a fast-forward and its own commit filter. Works
// on one checkout (`root`). Fetch and push never prompt for credentials.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Stop, errText } from './deliver-cleanup.mjs';
import { fetchOrigin } from './branch-copy-io.mjs';
import { commitMessage, ratchetEdits, setSampled, warningCount } from './deliver-lib.mjs';
import {
  LOCK_CHANGED,
  PUSH_ARGS,
  PUSH_TRIES,
  assertSafePush,
  behindNote,
  classifyMain,
  conflictStop,
  deliveriesIn,
  deliveriesText,
  deliverSyncPlan,
  idsIn,
  pushOutcome,
  resolveSharedCounts,
  stalenessLine,
} from './main-sync-lib.mjs';
import { undoneOnly } from './deliver-batch-lib.mjs';
import { commitsIn, originUndoOfUnpushed } from './main-story.mjs';
import { parseMetadata } from './intent-check-lib.mjs';
import { parseNamedStamp } from './maintainers-lib.mjs';
import { commitPaths, withMessageFile } from './session-io.mjs';
import { parseReviewFields, runOf, sampleDue } from './scan-lib.mjs';
import { checkBudget, countLines, isBudgeted, parseCatFileBatch } from './size-budget-lib.mjs';

const ENV = { ...process.env, GIT_TERMINAL_PROMPT: '0' };

function run(root, args, opts = {}) {
  const r = spawnSync('git', args, { cwd: root, encoding: 'utf8', env: ENV, ...opts });
  return { ok: r.status === 0, out: (r.stdout ?? '').trim(), err: (r.stderr ?? '').trim() || (r.error ? String(r.error.message) : '') };
}

/** Whether an `origin` remote exists. */
export const hasOrigin = (root) => run(root, ['remote', 'get-url', 'origin']).ok;

/** `{ahead, behind}` of local main against origin/main, or null when origin/main is unknown. */
export function aheadBehind(root) {
  const r = run(root, ['rev-list', '--left-right', '--count', 'main...origin/main']);
  if (!r.ok) return null;
  const [ahead, behind] = r.out.split(/\s+/).map(Number);
  return { ahead, behind };
}

/** The commits in `origin/main..main`, oldest first: `{hash, parents, subject, files:[{status, path}]}`. */
export function unpushedCommits(root) {
  const hashes = run(root, ['rev-list', '--reverse', 'origin/main..main']).out.split(/\r?\n/).filter(Boolean);
  return hashes.map((hash) => {
    const parents = run(root, ['rev-list', '--parents', '-n', '1', hash]).out.split(' ').slice(1);
    const subject = run(root, ['log', '-1', '--format=%s', hash]).out;
    const files = run(root, ['diff-tree', '--no-commit-id', '--name-status', '-r', '-m', '--first-parent', hash]).out
      .split(/\r?\n/).filter(Boolean).map((l) => {
        const [status, ...rest] = l.split('\t');
        return { status: status[0], path: rest[rest.length - 1] };
      });
    return { hash, parents, subject, files };
  });
}

/** `git rebase origin/main`; any failure is aborted and the conflicted files returned. */
export function rebaseOntoOrigin(root) {
  const r = run(root, ['rebase', '--no-autostash', '--no-update-refs', 'origin/main']);
  if (r.ok) return { ok: true };
  const files = run(root, ['diff', '--name-only', '--diff-filter=U']).out.split(/\r?\n/).filter(Boolean);
  run(root, ['rebase', '--abort']);
  return { ok: false, files, message: r.err };
}

/** Pushes `main` with the one safe argument list. Returns `{ok}` or `{ok:false, stderr}`. */
export function pushMain(root) {
  assertSafePush(PUSH_ARGS);
  const r = run(root, [...PUSH_ARGS]);
  return r.ok ? { ok: true } : { ok: false, stderr: r.err };
}

// ---- §113: delivery with a moving main ----------------------------------------

const short = (root, ref) => run(root, ['rev-parse', '--short', ref]).out;
const subjectsOf = (root, range, ...paths) => run(root, ['log', '--format=%s', range, ...(paths.length ? ['--', ...paths] : [])]).out.split(/\r?\n/).filter(Boolean);

/** Age in seconds of the last fetch (FETCH_HEAD's modification time), or null when there never was one. */
function fetchAge(root) {
  try {
    const rel = run(root, ['rev-parse', '--git-path', 'FETCH_HEAD']).out;
    return Math.max(0, (Date.now() - statSync(resolve(root, rel)).mtimeMs) / 1000);
  } catch {
    return null;
  }
}

/** The texts of `paths` on `ref`, in one `git cat-file --batch` (an absent one is undefined). */
function textsOnRef(cwd, ref, paths) {
  const raw = execFileSync('git', ['cat-file', '--batch'], { cwd, input: paths.map((p) => `${ref}:${p}\n`).join(''), maxBuffer: 256 * 1024 * 1024 });
  return parseCatFileBatch(raw, paths.length);
}

/** Lines of every budgeted file of `ref`'s tree (B7; check:intent measures a branch the same way). */
export function measureRef(cwd, ref) {
  const paths = execFileSync('git', ['ls-tree', '-r', '--name-only', ref], { cwd, encoding: 'utf8' }).split('\n').filter((p) => p && isBudgeted(p));
  if (!paths.length) return {};
  const texts = textsOnRef(cwd, ref, paths);
  return Object.fromEntries(paths.map((p, i) => [p, countLines(texts[i] ?? '')]));
}

/** G1 (a): package-lock.json differs between two refs. */
const lockChanged = (root, from, to) => !run(root, ['diff', '--quiet', from, to, '--', 'package-lock.json']).ok;

function fastForward(root, id) {
  const old = run(root, ['rev-parse', 'HEAD']).out;
  const r = run(root, ['merge', '--ff-only', '--no-autostash', 'origin/main']);
  if (!r.ok) throw new Stop('start', `git merge --ff-only origin/main refused (main is unchanged): ${r.err}\nCommit or stash the files it names, then re-run: npm run deliver -- ${id}`);
  const had = deliveriesIn(subjectsOf(root, `${old}..main`).reverse());
  const lines = [['done', 'sync', `fast-forwarded main ${old.slice(0, 7)}..${short(root, 'main')} (${had.length ? deliveriesText(had) : 'no delivery'} on the other computer)`]];
  if (lockChanged(root, old, 'main')) throw new Stop('start', LOCK_CHANGED); // G1 (a): before any merge
  return lines;
}

function carryLocal(root, id, commits) {
  const old = run(root, ['rev-parse', 'HEAD']).out;
  const base = run(root, ['merge-base', 'main', 'origin/main']).out;
  const r = rebaseOntoOrigin(root);
  if (!r.ok) {
    const what = r.files.length ? `conflicts in ${r.files.join(', ')}` : `failed: ${r.message}`;
    throw new Stop('start', `carrying ${commits.length} local commit(s) over origin/main ${what}. The rebase was aborted; main is at ${old.slice(0, 7)}.\nDo it by hand in the main checkout: git rebase origin/main, resolve, git rebase --continue, then re-run: npm run deliver -- ${id}`);
  }
  if (lockChanged(root, base, 'origin/main')) throw new Stop('start', LOCK_CHANGED); // G1 (a)
  return [['done', 'sync', `carried ${commits.length} local commit(s) over origin/main (${old.slice(0, 7)} -> ${short(root, 'main')})`]];
}

/** How many commits `branch` lacks of `ref`. */
const behindCount = (root, branch, ref) => Number(run(root, ['rev-list', '--count', `${branch}..${ref}`]).out) || 0;

/**
 * B1 to B3 and B12, at the start of a delivery: fetch (a failure stops at
 * `start`), then classify main against origin/main and fast-forward, carry
 * the local commits over it, or stop. A dry run fetches nothing and only says
 * how stale origin/main is and what a real run would do. Returns the report
 * lines `[status, step, text]`.
 */
export function syncMain(root, { id, dryRun, branch = null }) {
  if (!dryRun) {
    const f = fetchOrigin(root);
    if (!f.ok) throw new Stop('start', `git fetch origin failed (nothing changed): ${f.detail}`);
  }
  const counts = run(root, ['rev-parse', '--verify', '-q', 'origin/main']).ok ? aheadBehind(root) : null;
  if (!counts) return dryRun ? [['note', 'fetch', 'a dry run does not fetch; origin/main is unknown here']] : [];
  const kind = classifyMain(counts);
  const commits = counts.ahead ? unpushedCommits(root) : [];
  const undone = commits.length ? undoneOnly(commitsIn(root, 'origin/main..main', '--first-parent')) : [];
  const plan = deliverSyncPlan({ kind, commits, id, undone });
  if (dryRun) {
    const bb = branch ? behindCount(root, branch, kind === 'behind' ? 'origin/main' : 'main') : 0;
    const line = stalenessLine({ ageSeconds: fetchAge(root), ahead: counts.ahead, behind: counts.behind, plan: plan.text, branchBehind: bb });
    return [['note', 'fetch', `a dry run does not fetch; ${line}`]];
  }
  if (plan.action === 'stop') throw new Stop('start', plan.text);
  if (plan.action === 'ff') return fastForward(root, id);
  if (plan.action === 'carry') return carryLocal(root, id, commits);
  if (plan.action === 'resume') return [['note', 'sync', plan.text]];
  return [];
}

/** B4: the note for a branch that is behind main, or null. */
export function branchBehindNote(root, branch) {
  const n = behindCount(root, branch, 'main');
  return n > 0 ? behindNote(branch, n) : null;
}

// ---- merge conflicts (B5, B6) --------------------------------------------------

const stageRaw = (root, n, path) => {
  const r = spawnSync('git', ['show', `:${n}:${path}`], { cwd: root, encoding: 'utf8', env: ENV });
  return r.status === 0 ? r.stdout : null;
};

/**
 * A merge just failed in `root`. When every conflicted path is a shared count
 * and resolves (B6), completes the merge commit (`message(note)` builds the
 * text) and returns the `Resolved the shared counts` line. Otherwise aborts
 * the merge and throws B5's stop: the paths, who touched them and the commands.
 */
export function onMergeConflict(root, { into, from, before, id, branch = null, step, message, cause = '' }) {
  const paths = run(root, ['diff', '--name-only', '--diff-filter=U']).out.split(/\r?\n/).filter(Boolean);
  if (!paths.length) {
    run(root, ['merge', '--abort']); // not a conflict (a dirty file in the way, say): main stays as it was
    throw new Stop(step, `git merge failed (main left at ${before.slice(0, 7)}): ${cause}`);
  }
  const resolved = paths.map((path) => ({ path, r: resolveSharedCounts({ path, base: stageRaw(root, 1, path), ours: stageRaw(root, 2, path), theirs: stageRaw(root, 3, path) }) }));
  if (resolved.every((x) => x.r)) {
    for (const x of resolved) writeFileSync(join(root, x.path), x.r.text);
    run(root, ['add', '--', ...paths]);
    const note = `Resolved the shared counts: ${resolved.map((x) => x.r.line).filter(Boolean).join('; ')}`;
    const c = withMessageFile(message(note), (file) => run(root, ['commit', '-q', '-F', file]));
    if (c.ok) return note;
  }
  const since = run(root, ['merge-base', 'HEAD', branch ?? from]).out;
  const ids = idsIn(subjectsOf(root, `${since}..HEAD`, ...paths));
  run(root, ['merge', '--abort']);
  throw new Stop(step, conflictStop({ into, from, paths, ids, branch, id, before }));
}

// ---- verify and the shared counts (B7, B8, B9) -----------------------------------

/** B7: size-budget rules 1 and 2 on main's merged tree against main's merged baseline. */
export function checkMergedBudget(root) {
  const base = run(root, ['show', 'main:scripts/size-baseline.json']);
  if (!base.ok) return;
  const failures = checkBudget({ measured: measureRef(root, 'main'), baseline: JSON.parse(base.out), baseBaseline: null, planText: '' }).filter((f) => f.rule <= 2);
  if (failures.length) {
    throw new Stop('verify', `the size budget fails on main AFTER the merge. Nothing was undone, pushed or removed; undoing a merge is the owner's call.\n${failures.map((f) => f.message).join('\n')}`);
  }
}

/** `npm run verify` on main (HERAKLIOS_SHIP_VERIFY replaces it in tests), then B7. Returns `{text, output}`. */
export function runVerify(root) {
  const command = process.env.HERAKLIOS_SHIP_VERIFY || 'npm run verify';
  const r = spawnSync(command, { cwd: root, shell: true, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  const output = `${r.stdout ?? ''}${r.stderr ?? ''}`;
  if (r.status !== 0) {
    throw new Stop('verify', `\`${command}\` failed on main AFTER the merge. Nothing was undone, pushed or removed; undoing a merge is the owner's call.\n${output.trim().split(/\r?\n/).slice(-25).join('\n')}`);
  }
  checkMergedBudget(root);
  return { text: `\`${command}\` is green on main`, output };
}

const readOr = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : null);

/**
 * The `intents/<n>-*\/review.md` texts on `ref` as `{id, text, deliveredBy}`; null when
 * the ref does not exist. `deliveredBy` is `'auto'` for a by-auto `delivered:` in the
 * intent's metadata.yml on that ref (§116 B12: its own sampling kind), else null.
 */
export function reviewsOnRef(root, ref) {
  if (!run(root, ['rev-parse', '--verify', '-q', ref]).ok) return null;
  const paths = run(root, ['ls-tree', '-r', '--name-only', ref, 'intents']).out.split(/\r?\n/).filter((p) => /^intents\/\d+-[^/]+\/review\.md$/.test(p));
  if (!paths.length) return [];
  const texts = textsOnRef(root, ref, [...paths, ...paths.map((p) => p.replace(/review\.md$/, 'metadata.yml'))]);
  const byAuto = (text) => parseNamedStamp(String(parseMetadata(text ?? '').delivered ?? ''))?.by === 'auto';
  return paths.map((p, i) => ({ id: /^intents\/(\d+)-/.exec(p)[1], text: texts[i] ?? '', deliveredBy: byAuto(texts[paths.length + i]) ? 'auto' : null }));
}

/**
 * B8 and B9: the edits that join the bookkeeping commit. The lint cap and the
 * baseline are lowered to what the merged tree measures (never raised); the
 * review's `sampled:` is set to the slot the delivery order gives it, in the
 * `auto-delivered` kind for an `auto` delivery (§116 B12). With `loc` null (a
 * push re-check, §116) only the cap and the baseline are looked at.
 *
 * @returns {{edits:{rel:string,file:string,before:string,after:string}[], lines:string[]}}
 */
export function sharedCountEdits(root, loc, output, { auto = false } = {}) {
  const edits = [];
  const lines = [];
  const pkg = join(root, 'package.json');
  const baseline = join(root, 'scripts', 'size-baseline.json');
  const [pkgText, baselineText] = [readOr(pkg), readOr(baseline)];
  const r = ratchetEdits({ pkgText, baselineText, measured: baselineText === null ? {} : measureRef(root, 'main'), warnings: warningCount(output) });
  if (r.pkg !== undefined) edits.push({ rel: 'package.json', file: pkg, before: pkgText, after: r.pkg });
  if (r.baseline !== undefined) edits.push({ rel: 'scripts/size-baseline.json', file: baseline, before: baselineText, after: r.baseline });
  lines.push(...r.lines);
  const reviewFile = loc ? join(root, loc.dir, 'review.md') : null;
  const own = loc ? readOr(reviewFile) : null;
  if (own !== null) {
    const fields = parseReviewFields(own);
    const kind = runOf({ ...fields, deliveredBy: auto ? 'auto' : null });
    const reviews = (reviewsOnRef(root, 'main') ?? []).map((x) => ({ id: x.id, ...parseReviewFields(x.text), deliveredBy: x.deliveredBy }));
    const s = sampleDue({ reviews, run: kind, excludeId: loc.metadata.id });
    const want = s.due ? 'yes' : 'no';
    if (/^sampled:/m.test(own) && fields.sampled !== want) { // F10: no sampled: line, nothing to change
      edits.push({ rel: `${loc.dir}/review.md`, file: reviewFile, before: own, after: setSampled(own, s.due) });
      lines.push(`sampled: ${fields.sampled ?? 'unset'} -> ${want} (nth approved ${kind} change = ${s.nth}, counted on main at delivery)`);
    }
  }
  return { edits, lines };
}

/** Writes `edits` and commits exactly those files; on failure puts them back and unstages them. Returns the short hash. */
export function commitEdits(root, edits, message) {
  const rels = edits.map((x) => x.rel);
  try {
    for (const x of edits) writeFileSync(x.file, x.after);
    return commitPaths(root, rels, message);
  } catch (e) {
    for (const x of edits) writeFileSync(x.file, x.before);
    run(root, ['restore', '--staged', '--', ...rels]);
    throw new Stop('bookkeeping', `the bookkeeping commit failed; the files were restored and unstaged (the merge stays): ${errText(e)}`);
  }
}

// ---- pushing (B11) --------------------------------------------------------------

/**
 * The re-check before a push (B7, B11): verify and the budget on main as it is
 * now, then the shared counts booked again if they changed. A red verify gets
 * G1 (a)'s `npm ci` line when package-lock.json differs from `lockBase`.
 * Returns the verify text.
 */
export function recheckMain(root, { id, trailers, loc }, lockBase) {
  let v;
  try {
    v = runVerify(root);
  } catch (e) {
    if (e instanceof Stop && lockBase && lockChanged(root, lockBase, 'HEAD')) e.message += `\n${LOCK_CHANGED}`; // G1 (a), after the merge
    throw e;
  }
  const { edits } = sharedCountEdits(root, loc, v.output);
  if (edits.length) commitEdits(root, edits, commitMessage(`§${id}: shared counts re-checked after origin/main moved`, trailers));
  return v.text;
}

/**
 * F1: a resumed push (main bookkept, not pushed) re-checks before it pushes,
 * so a red main stopped at verify is never pushed by a re-run. F13: the lock
 * base is this delivery's bookkeeping commit (the main verified green before
 * any `Merge origin/main`, as `mergeOriginAndRecheck`'s `before`), so a red
 * stop blames the other computer only for what came after it; when that commit
 * is not found there is no base and the `npm ci` line is left out.
 */
export function recheckBeforeResume(root, ctx) {
  const book = run(root, ['log', '-1', '--format=%H', `--grep=^§${ctx.id}: merged (`, 'HEAD']);
  return recheckMain(root, ctx, book.ok && book.out ? book.out : null);
}

/** After origin/main moved: merge it into main, re-verify, and book the shared counts again if they changed. */
export function mergeOriginAndRecheck(root, ctx) {
  const { id, stamp, trailers } = ctx;
  // §116 F1: every merge of origin/main into main passes here (a resumed push, a lost push race), so none drops undone work
  const undone = originUndoOfUnpushed(root);
  if (undone) throw new Stop('push', undone);
  const before = run(root, ['rev-parse', 'HEAD']).out;
  const message = (note = '') => commitMessage(`Merge origin/main into main (§${id} delivery, ${stamp})`, trailers, note);
  const r = withMessageFile(message(), (file) => run(root, ['merge', '--no-ff', 'origin/main', '-F', file]));
  if (!r.ok) onMergeConflict(root, { into: 'main', from: 'origin/main', before, id, step: 'push', message });
  recheckMain(root, ctx, before);
}

/**
 * B11: `git push origin main`; when it loses the race, fetch, merge
 * origin/main into main, re-check and push again, at most PUSH_TRIES pushes.
 * The only push there is: no force, no lease, no `+` refspec, and nothing
 * already made is rewritten.
 */
export function pushWithRetry(root, ctx) {
  const before = run(root, ['rev-parse', '--verify', '-q', 'origin/main']).ok ? short(root, 'origin/main') : 'new';
  for (let tries = 1; ; tries++) {
    const r = pushMain(root);
    if (r.ok) return `pushed origin/main ${before}..${short(root, 'main')}${tries > 1 ? ` (after merging origin/main ${tries - 1}x)` : ''}`;
    const f = fetchOrigin(root);
    if (!f.ok) throw new Stop('push', `git push origin main was rejected and the fetch failed: ${f.detail} (never forced; re-run when origin is reachable).`);
    const inMain = run(root, ['merge-base', '--is-ancestor', 'origin/main', 'main']).ok;
    if (pushOutcome({ ok: false, originInMain: inMain }) === 'stop') {
      throw new Stop('push', `git push origin main was rejected: ${r.stderr} (never forced; look at origin/main, then re-run).`);
    }
    if (tries >= PUSH_TRIES) throw new Stop('push', `lost the push race ${PUSH_TRIES} times (origin/main keeps moving); main holds everything merged so far. Re-run: ${ctx.rerun ?? `npm run deliver -- ${ctx.id}`}`);
    mergeOriginAndRecheck(root, ctx);
  }
}

// ---- seeing it (B13 to B15) -----------------------------------------------------

/**
 * B13: what origin/main (as last fetched) holds that main lacks, or null when
 * nothing: `{ahead, deliveries:[{id, who|null}], ageSeconds}`.
 */
export function originMoved(root) {
  if (!run(root, ['rev-parse', '--verify', '-q', 'origin/main']).ok) return null;
  const ahead = Number(run(root, ['rev-list', '--count', 'main..origin/main']).out) || 0;
  if (!ahead) return null;
  const deliveries = deliveriesIn(subjectsOf(root, 'main..origin/main').reverse());
  return { ahead, deliveries, ageSeconds: fetchAge(root) };
}

/** The ref a branch's behind count is taken against: origin/main when it contains main and differs, else main (B13). */
export function behindBase(root) {
  const contains = run(root, ['merge-base', '--is-ancestor', 'main', 'origin/main']).ok;
  return contains && run(root, ['rev-parse', 'main']).out !== run(root, ['rev-parse', 'origin/main']).out ? 'origin/main' : 'main';
}
