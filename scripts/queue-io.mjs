// The git/fs half of the queue (§47), shared by queue.mjs, inbox.mjs and
// sessions.mjs: the entries read from main's and the branches' metadata.yml.
// `queueIo(root)` binds it to a checkout. The pure half is queue-lib.mjs.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isMerged } from './blockers-lib.mjs';
import { parseMetadata } from './intent-check-lib.mjs';
import { gitOk } from './deliver-cleanup.mjs';
import { approvalProblem } from './live-approval.mjs';
import { historyOf, mainSpeaks } from './main-story.mjs';
import { nextId, pickSource, TERMINAL_STATUSES } from './queue-lib.mjs';
import { storyOf } from './deliver-batch-lib.mjs';
import { git, intentDirsAt, nextIdSources } from './session-io.mjs';
import { isRecorded } from './session-lib.mjs';
import { describeBranch, holderFor, intentRefs, mainIsBehindOrigin } from './branch-copy-io.mjs';
import { divergedProblem, whereOf } from './branch-copy-lib.mjs';
import { whoami } from './maintainers-io.mjs';

const MAIN = 'main';

/** §116: is the recorded `live_checked:` of an open intent an approval that no longer counts? A git failure reads as yes. */
function approvalVoid(root, ref, dir, metadata) {
  if (TERMINAL_STATUSES.includes(metadata.status) || !isRecorded(metadata.live_checked)) return false;
  try {
    return approvalProblem(root, ref, dir) !== null;
  } catch {
    return true;
  }
}

/** What the speaking branch copy adds to an entry: its origin counts, staleness and any Problems line. */
function branchFacts(id, found) {
  return { remote: found.remote, staleDays: found.staleDays, problems: found.pick.note === 'diverged' ? [divergedProblem(id, found.branch)] : [] };
}

/** §116 (round 4 F4): does main hold a merge of `id`, not undone, that origin/main (as last fetched) lacks? */
const waitsForPush = (root, id, history) => storyOf(history, id).live.some((m) => !gitOk(root, 'merge-base', '--is-ancestor', m.hash, 'origin/main'));

/** Is main's record the one to read: the branch is merged, or (§116) main's record speaks while the intent is open or its automatic merge waits for "push main". */
function mergedState(root, { id, found, mainMeta, history }) {
  if (!found) return { merged: false, speaksMain: false };
  const open = !!mainMeta && (!TERMINAL_STATUSES.includes(mainMeta.status) || (mainMeta.status === 'done' && waitsForPush(root, id, history)));
  const speaksMain = open && mainSpeaks(root, id, found.ref, history);
  return { merged: speaksMain || gitOk(root, 'merge-base', '--is-ancestor', found.ref, MAIN), speaksMain };
}

export function queueIo(root) {
  /** `git`, or null when it fails (a missing path in a tree, say). */
  function tryGit(...a) {
    try {
      return git(root, ...a);
    } catch {
      return null;
    }
  }

  /** Position of the merge commit `hash` on main's first-parent history, 0 = newest; null if not found. */
  function mergeRankFinder() {
    const log = (tryGit('log', '--first-parent', '--format=%H', MAIN) ?? '').split(/\r?\n/).filter(Boolean);
    return (hash) => {
      if (!hash || hash.length < 7) return null;
      const i = log.findIndex((h) => h.startsWith(hash));
      return i < 0 ? null : i;
    };
  }

  /**
   * One entry per intent main has a folder for, plus every intent that only
   * origin has (another computer pushed it, §112 B8). The speaking copy of
   * the branch is the local one, or origin's when that is ahead (B8); the
   * holder is what this computer sees (B9).
   */
  function collectEntries() {
    const rankOf = mergeRankFinder();
    const refs = intentRefs(root);
    const who = whoami(root);
    const me = who.ok ? who.who : null;
    const dirs = intentDirsAt(root, MAIN);
    const mainBehindOrigin = mainIsBehindOrigin(root);
    const history = historyOf(root);
    const ids = new Set(dirs.map((d) => d.slice(0, d.indexOf('-'))));
    for (const [id, e] of refs) if (e.remote) ids.add(id);
    const entries = [];
    for (const id of [...ids].sort((x, y) => Number(x) - Number(y))) {
      const entry = readEntry(id, { refs, me, rankOf, dirs, mainBehindOrigin, history });
      if (entry) entries.push(entry);
    }
    return entries;
  }

  function readEntry(id, { refs, me, rankOf, dirs, mainBehindOrigin, history }) {
    const dir = dirs.find((d) => d.startsWith(`${id}-`));
    const text = dir ? tryGit('show', `${MAIN}:intents/${dir}/metadata.yml`) : null;
    const mainMeta = text === null ? null : parseMetadata(text);
    const ctx = { mainMetadata: mainMeta, mainBehindOrigin };
    const seen = describeBranch(root, id, refs.get(id), { me, ...ctx });
    const conflict = seen?.conflict === true; // two branch names carry this id: say so, and show what main holds
    const found = seen && !conflict && seen.metadata ? seen : null;
    const { merged, speaksMain } = mergedState(root, { id, found, mainMeta, history });
    const picked = pickSource(mainMeta, found?.metadata ?? null, merged);
    if (!picked) return null;
    if (conflict) picked.source = 'branch conflict';
    else if (picked.source === 'branch' && found.pick.ref === 'remote') picked.source = 'origin';
    const speaks = picked.source === 'branch' || picked.source === 'origin';
    const holder = speaks ? found.holder : holderFor(root, id, null, ctx);
    const record = speaks ? [found.ref, found.dir] : [MAIN, `intents/${dir}`];
    return {
      id,
      ...picked,
      mainSpeaks: speaksMain,
      approvalVoid: approvalVoid(root, ...record, picked.metadata),
      ...(speaks ? branchFacts(id, found) : { remote: null, staleDays: null, problems: [] }),
      holder,
      where: whereOf(holder, me),
      mainMerged: isMerged(mainMeta),
      mergeRank: picked.metadata.status === 'done' ? rankOf(picked.metadata.merged) : null,
    };
  }

  /** Every id the local side knows (main, local branches, the working copy); `nextIdNow` adds origin's. */
  const allIntentIds = () => nextIdSources(root);

  /** `path` as main has it plus the working copy here, so a branch's own edit counts. */
  function textOf(path) {
    const onMain = tryGit('show', `${MAIN}:${path}`) ?? '';
    const file = join(root, path);
    return `${onMain}\n${existsSync(file) ? readFileSync(file, 'utf8') : ''}`;
  }

  /** The next id (§111): main, the working copy, local branches, and what origin last showed. */
  function nextIdNow() {
    const originText = (path) => tryGit('show', `origin/${MAIN}:${path}`) ?? '';
    return nextId({
      historyText: textOf('plan-history.md'),
      overviewText: textOf('OVERVIEW.md'),
      originTexts: [originText('plan-history.md'), originText('OVERVIEW.md')],
      ids: nextIdSources(root, { remote: true }),
    });
  }

  return { tryGit, collectEntries, allIntentIds, nextIdNow };
}
