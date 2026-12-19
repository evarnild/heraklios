// The git/fs half of the queue (§47), shared by queue.mjs, inbox.mjs and
// sessions.mjs: the entries read from main's and the branches' metadata.yml.
// `queueIo(root)` binds it to a checkout. The pure half is queue-lib.mjs.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { isMerged } from './blockers-lib.mjs';
import { parseMetadata } from './intent-check-lib.mjs';
import { pickSource } from './queue-lib.mjs';
import { git, readIntentMetadataFromBranch } from './session-io.mjs';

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

  /** Intent folder names (`47-slug`) in `ref`'s intents/ directory. */
  function intentDirs(ref) {
    const out = tryGit('ls-tree', '--name-only', `${ref}:intents`);
    return (out ?? '').split(/\r?\n/).filter((d) => /^\d+-/.test(d));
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
    for (const dir of intentDirs(MAIN)) {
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
      const holder = typeof mainMeta?.holder === 'string' && mainMeta.holder ? mainMeta.holder : null;
      entries.push({ id, ...picked, holder, mainMerged: isMerged(mainMeta), mergeRank: picked.metadata.status === 'done' ? rankOf(picked.metadata.merged) : null });
    }
    return entries;
  }

  function allIntentIds() {
    const refs = (tryGit('for-each-ref', '--format=%(refname:short)', 'refs/heads') ?? '').split(/\r?\n/).filter(Boolean);
    const ids = new Set();
    for (const ref of new Set([MAIN, ...refs])) {
      for (const dir of intentDirs(ref)) ids.add(dir.slice(0, dir.indexOf('-')));
    }
    const onDisk = join(root, 'intents');
    if (existsSync(onDisk)) {
      for (const dir of readdirSync(onDisk)) if (/^[0-9]+-/.test(dir)) ids.add(dir.slice(0, dir.indexOf('-')));
    }
    return [...ids];
  }

  return { tryGit, collectEntries, allIntentIds };
}
