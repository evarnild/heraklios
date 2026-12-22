// Syncing local `main` with `origin/main` (§111, shared with §113's delivery).
// Pure: no git, no fs. The git half is main-sync.mjs. A caller passes a filter
// that says which unpushed commits it may carry (§111: records under intents/
// only; §113 adds its own, wider one).

import { CONFLICT_COMMANDS } from './behind-advice-lib.mjs';

/** The only push ever made: this branch to this remote, no flag. */
export const PUSH_ARGS = Object.freeze(['push', 'origin', 'main']);

/** Throws unless `args` is exactly the plain `push origin main`. */
export function assertSafePush(args) {
  const bad = args.find((a) => a.startsWith('-') || a.startsWith('+') || a.includes(':'));
  if (bad) throw new Error(`unsafe push argument: ${bad}`);
  if (args.length !== PUSH_ARGS.length || args.some((a, i) => a !== PUSH_ARGS[i])) {
    throw new Error(`unsafe push: ${args.join(' ')} (only "${PUSH_ARGS.join(' ')}" is allowed)`);
  }
}

/** `same`, `ahead` (only local commits), `behind` (only remote ones) or `diverged`. */
export function classifyMain({ ahead, behind }) {
  if (ahead === 0 && behind === 0) return 'same';
  if (behind === 0) return 'ahead';
  if (ahead === 0) return 'behind';
  return 'diverged';
}

/**
 * What to do with `commits` (oldest first: `{hash, parents, subject, files}`)
 * given the classification. `accept(commit)` returns null or a refusal reason;
 * every refusal is listed, not only the first.
 *
 * @returns {{action:'none'|'push'|'rebase-then-push', refused:{hash:string,subject:string,reason:string}[]}}
 */
export function syncPlan(kind, commits, accept) {
  const refused = [];
  for (const c of commits) {
    const reason = accept(c);
    if (reason) refused.push({ hash: c.hash, subject: c.subject, reason });
  }
  if (kind === 'same' || kind === 'behind') return { action: 'none', refused }; // nothing local to send
  return { action: kind === 'diverged' ? 'rebase-then-push' : 'push', refused };
}

/**
 * `non-fast-forward` for git's "remote has work you lack" rejection, else
 * `other`. A push that loses the race between git's ref advertisement and the
 * update itself is reported by the server as `cannot lock ref ... is at X but
 * expected Y` (`failed to update ref`); that is the same race, so it counts
 * (a lock held by another process, with no "but expected", does not).
 */
export function pushRejection(stderr) {
  const text = String(stderr ?? '');
  if (/\(fetch first\)|\(non-fast-forward\)|Updates were rejected because the (?:remote contains work|tip of your current branch is behind)|cannot lock ref .* is at \w+ but expected \w+/i.test(text)) {
    return 'non-fast-forward';
  }
  return 'other';
}

// ---- §113: delivery with a moving main ----------------------------------------

/**
 * `Merge §<id>:` merge subjects and `§<id>: merged (…); status done; delivered
 * by <who>` bookkeeping subjects (§110), oldest first: the deliveries a range
 * of `main` holds, `who` null when the bookkeeping subject carries none.
 *
 * @param {string[]} subjects
 * @returns {{id:string, who:string|null}[]}
 */
export function deliveriesIn(subjects) {
  const found = new Map();
  for (const s of subjects) {
    const merge = /^Merge §(\d+):/.exec(s);
    if (merge && !found.has(merge[1])) found.set(merge[1], null);
    const book = /^§(\d+): merged \([^)]*\); status done(?:; delivered by (\S+))?/.exec(s);
    if (book) found.set(book[1], book[2] ?? found.get(book[1]) ?? null);
  }
  return [...found].map(([id, who]) => ({ id, who }));
}

/** `§12 delivered by a@b, §13` (who omitted when unknown). */
export const deliveriesText = (ds) => ds.map((d) => `§${d.id}${d.who ? ` delivered by ${d.who}` : ''}`).join(', ');

/** The delivery a local merge commit belongs to: its `Merge §<id>:` or `Merge origin/main into main (§<id> delivery …)`. */
export function mergeOwner(subject) {
  return /^Merge §(\d+):/.exec(subject)?.[1] ?? /^Merge origin\/main into main \(§(\d+) delivery/.exec(subject)?.[1] ?? null;
}

const refuseMerge = (c) => (c.parents.length > 1 ? 'merge commit' : null);

/**
 * Deliver's own decision for B2 and B3 (`kind` from classifyMain, `commits`
 * from unpushedCommits). `ff`: fast-forward. `carry`: rebase the unpushed
 * non-merge commits over origin/main. `resume`: the unpushed merges are this
 * delivery's own (a push that failed): nothing is carried and the push step
 * merges origin/main (B11). `stop`: a delivery of another id is unpushed.
 *
 * @returns {{action:'none'|'ff'|'carry'|'resume'|'stop', text:string}}
 */
export function deliverSyncPlan({ kind, commits, id }) {
  if (kind === 'behind') return { action: 'ff', text: 'would fast-forward main to origin/main' };
  const plan = syncPlan(kind, commits, refuseMerge);
  if (plan.action !== 'rebase-then-push') return { action: 'none', text: 'main needs no bringing up to date' };
  const merges = commits.filter((c) => c.parents.length > 1);
  if (!merges.length) {
    return { action: 'carry', text: `would carry ${commits.length} local commit${commits.length === 1 ? '' : 's'} over origin/main (git rebase origin/main)` };
  }
  const others = merges.filter((c) => mergeOwner(c.subject) !== String(id));
  if (!others.length) return { action: 'resume', text: `main holds this delivery's own unpushed merge: the push step merges origin/main` };
  const owner = mergeOwner(others[0].subject);
  const what = `${others[0].hash.slice(0, 7)} "${others[0].subject}"`;
  const next = owner ? `Finish that delivery first: npm run deliver -- ${owner}` : 'Look at it with git log origin/main..main before delivering anything';
  return { action: 'stop', text: `main has a local merge commit that origin/main lacks (${what}), so its commits cannot be carried over origin/main. ${next}, then re-run.` };
}

/** G1 (a): the stop line when the other computer changed package-lock.json. */
export const LOCK_CHANGED = 'package-lock.json changed on the other computer: run `npm ci`, then re-run';

// ---- the shared counts (B6, B8) ----------------------------------------------

const CAP_RE = /(--max-warnings[ =])(\d+)/;
const eolOf = (text) => (text.includes('\r\n') ? '\r\n' : '\n');

/** The number after `--max-warnings` in package.json's `scripts.lint`, or null. */
export function lintCapOf(pkgText) {
  try {
    const m = CAP_RE.exec(JSON.parse(pkgText)?.scripts?.lint ?? '');
    return m ? Number(m[2]) : null;
  } catch {
    return null;
  }
}

/** package.json text with `scripts.lint`'s number set to `n`; every other byte stays. Throws when there is no cap. */
export function withLintCap(pkgText, n) {
  const line = /("lint"\s*:\s*"[^"]*--max-warnings[ =])(\d+)/;
  if (!line.test(pkgText)) throw new Error('package.json has no lint --max-warnings number');
  return pkgText.replace(line, `$1${n}`);
}

const maskCap = (pkgText) => {
  const o = JSON.parse(pkgText);
  if (typeof o?.scripts?.lint !== 'string' || !CAP_RE.test(o.scripts.lint)) throw new Error('no cap');
  o.scripts.lint = o.scripts.lint.replace(CAP_RE, '$1N');
  return JSON.stringify(o);
};

function resolvePackage({ base, ours, theirs }) {
  if (base === null || ours === null || theirs === null) return null;
  let same;
  try {
    same = maskCap(base) === maskCap(ours) && maskCap(base) === maskCap(theirs);
  } catch {
    return null;
  }
  if (!same) return null;
  const [o, t] = [lintCapOf(ours), lintCapOf(theirs)];
  const c = Math.max(o, t);
  return { text: withLintCap(ours, c), line: `lint cap ${o}|${t} -> ${c}` };
}

function resolveBaseline({ base, ours, theirs }) {
  if (ours === null || theirs === null) return null;
  let b, o, t;
  try {
    [b, o, t] = [JSON.parse(base ?? '{}'), JSON.parse(ours), JSON.parse(theirs)];
  } catch {
    return null;
  }
  const out = {};
  const notes = [];
  for (const k of new Set([...Object.keys(o), ...Object.keys(t)])) {
    if (o[k] !== undefined && t[k] !== undefined) {
      out[k] = Math.max(o[k], t[k]);
      if (o[k] !== t[k]) notes.push(`size-baseline ${k} ${o[k]}|${t[k]} -> ${out[k]}`);
      continue;
    }
    const kept = o[k] ?? t[k]; // one side deleted it: it stays only if the other side changed it
    if (kept !== b[k]) out[k] = kept;
  }
  const eol = eolOf(ours);
  const sorted = Object.fromEntries(Object.keys(out).sort().map((k) => [k, out[k]]));
  return { text: `${JSON.stringify(sorted, null, 2).replace(/\n/g, eol)}${eol}`, line: notes.join('; ') };
}

/**
 * B6: the one conflict deliver settles. `package.json` when the three sides
 * differ only in `--max-warnings`' number (result: the higher), and
 * `scripts/size-baseline.json` (each entry the higher ceiling; an entry
 * deleted on one side and unchanged on the other is deleted; deleted on one
 * side and changed on the other keeps the changed value, an assumption the
 * spec leaves open). A side that is absent (null) or any other path: null.
 *
 * @param {{path:string, base:string|null, ours:string|null, theirs:string|null}} input
 * @returns {{text:string, line:string}|null}
 */
export function resolveSharedCounts({ path, base, ours, theirs }) {
  if (path === 'package.json') return resolvePackage({ base, ours, theirs });
  if (path === 'scripts/size-baseline.json') return resolveBaseline({ base, ours, theirs });
  return null;
}

// ---- merge conflicts (B5) ----------------------------------------------------

/** Ids (`§<id>`) in commit subjects, first seen first. */
export function idsIn(subjects) {
  const ids = [];
  for (const s of subjects) {
    const m = /^(?:Merge )?§(\d+)\b/.exec(s);
    if (m && !ids.includes(m[1])) ids.push(m[1]);
  }
  return ids;
}

/** §126: the conflict route as the delivery stop prints it, one command per line. */
function mergeRoute(id, paths) {
  // the resolve line below stands for the list's `git add`, with the conflicted paths
  const [merge, ...rest] = CONFLICT_COMMANDS.filter((c) => !c.startsWith('git add ')).map((c) => c.replace('<id>', id));
  return [merge, `(resolve ${paths.join(', ')}, then git add the resolved files)`, ...rest].map((l) => `  ${l}`).join('\n');
}

/** The stop text of a merge that conflicts beyond the shared counts, with the exact commands. */
export function conflictStop({ into, from, paths, ids, branch, id, before }) {
  const who = ids.length ? ` (changed on main since by ${ids.map((i) => `§${i}`).join(', ')})` : '';
  const head = `merging ${from} into ${into} conflicts in ${paths.join(', ')}${who}. The merge was aborted; main is at ${before.slice(0, 7)}.`;
  if (!branch) {
    return `${head}\nIn the main checkout: git merge origin/main, resolve the files, npm run verify, commit, then re-run: npm run deliver -- ${id}`;
  }
  return `${head}
Run these in the intent's worktree:
${mergeRoute(id, paths)}
then /review ${branch} (a new round: the resolution is unreviewed), and deliver again.`;
}

// ---- pushing (B11) and the dry run (B12) ---------------------------------------

/** Tries a delivery's push may make before it stops at `push`. */
export const PUSH_TRIES = 3;

/**
 * What a push result means. A rejection is a race only when, after a fetch,
 * origin/main is not contained in main (it has commits main lacks); no git
 * message is parsed. Anything else (a failed login, a network error) stops.
 */
export function pushOutcome({ ok, originInMain }) {
  if (ok) return 'pushed';
  return originInMain ? 'stop' : 'race';
}

/** A fetch's age in seconds as `42s`, `7 min`, `3 h` or `2 days` (`an unknown time` when null). */
export const ageText = (s) => {
  if (s === null || s === undefined) return 'an unknown time';
  if (s < 90) return `${Math.round(s)}s`;
  if (s < 5400) return `${Math.round(s / 60)} min`;
  if (s < 129600) return `${Math.round(s / 3600)} h`;
  return `${Math.round(s / 86400)} days`;
};

/** B12: what a dry run says of origin/main, from the last fetch. */
export function stalenessLine({ ageSeconds, ahead, behind, plan, branchBehind }) {
  const parts = [`origin/main as last fetched ${ageText(ageSeconds)} ago: main is +${ahead}/-${behind}`, plan];
  if (branchBehind > 0) parts.push(`would merge as reviewed, -${branchBehind} behind`);
  return parts.join('; ');
}

/** B4: the report line for a behind branch. */
export const behindNote = (branch, n) => `merging ${branch} as reviewed (-${n} behind main; verify runs on the result)`;

// ---- check:intent (B17, B18) ----------------------------------------------------

const MAIN_ONLY = ['OVERVIEW.md', 'docs/sdlc-grid.md'];

/**
 * `check:intent`'s rules for the shared hand-edited files: a raised lint cap
 * is an error (B18), an edit to OVERVIEW.md or the grid is a route (B17).
 * An unreadable cap on either side checks nothing (a branch older than the cap).
 *
 * @param {{diff:{path:string}[], capBranch:number|null, capBase:number|null}} input
 */
export function sharedFilesCheck({ diff, capBranch, capBase }) {
  const errors = [];
  const routes = [];
  if (capBranch !== null && capBase !== null && capBranch > capBase) {
    errors.push(`package.json raises the lint cap (--max-warnings ${capBase} -> ${capBranch}): never raise it (CLAUDE.md). Remove warnings and lower it instead.`);
  }
  for (const f of diff.filter((d) => MAIN_ONLY.includes(d.path.replace(/\\/g, '/')))) {
    routes.push(`${f.path} is edited on an up-to-date main only, never on an intent branch (§113 B17). Make the edit on main after a fetch.`);
  }
  return { errors, routes };
}
