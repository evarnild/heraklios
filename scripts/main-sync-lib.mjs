// Syncing local `main` with `origin/main` (§111, shared with §113's delivery).
// Pure: no git, no fs. The git half is main-sync.mjs. A caller passes a filter
// that says which unpushed commits it may carry (§111: records under intents/
// only; §113 adds its own, wider one).

/** Fetch timeout, the same value as §112's CLI fetch cap. */
export const FETCH_TIMEOUT_MS = 15000;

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
