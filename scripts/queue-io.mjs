// The git/fs half of the queue (§47), shared by queue.mjs, inbox.mjs and
// sessions.mjs: the entries read from main's and the branches' metadata.yml.
// `queueIo(root)` binds it to a checkout. The pure half is queue-lib.mjs.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isMerged } from './blockers-lib.mjs';
import { parseMetadata } from './intent-check-lib.mjs';
import { nextId, pickSource } from './queue-lib.mjs';
import { git, intentDirsAt, nextIdSources, readIntentMetadataFromBranch } from './session-io.mjs';
import { heldBy } from './holder-lib.mjs';

const MAIN = 'main';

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

  function collectEntries() {
    const rankOf = mergeRankFinder();
    const entries = [];
    for (const dir of intentDirsAt(root, MAIN)) {
      const id = dir.slice(0, dir.indexOf('-'));
      const text = tryGit('show', `${MAIN}:intents/${dir}/metadata.yml`);
      const mainMeta = text === null ? null : parseMetadata(text);
      let found = null;
      let conflict = false;
      try {
        found = readIntentMetadataFromBranch(root, id);
      } catch {
        conflict = true; // two local branches carry this id: say so, and show what main holds
      }
      const merged = found ? tryGit('merge-base', '--is-ancestor', found.branch, MAIN) !== null : false;
      const picked = pickSource(mainMeta, found?.metadata ?? null, merged);
      if (!picked) continue;
      if (conflict) picked.source = 'branch conflict';
      // §110: the holder is what main records, never what a branch says.
      const holder = heldBy(mainMeta?.holder);
      entries.push({ id, ...picked, holder, mainMerged: isMerged(mainMeta), mergeRank: picked.metadata.status === 'done' ? rankOf(picked.metadata.merged) : null });
    }
    return entries;
  }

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
