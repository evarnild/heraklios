// §125: the git reads behind the DORA section of `npm run sdlc:scan`.
// READ-ONLY (B16): `git log` on local `main` only. It never fetches, pushes,
// writes, or reads `origin/`; the figures come from this clone's `main`.
import { execFileSync } from 'node:child_process';
import { deployments } from './dora-lib.mjs';

const log = (cwd, args) => execFileSync('git', ['log', ...args], { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

/**
 * `{commits, filesOf, drafted}` for `computeDora`: every commit reachable from
 * `main` (all parents), the files each delivery changed against its first
 * parent, and when each intent folder's `intent.md` was first added.
 */
export function readDoraRecords(cwd, intents) {
  const commits = log(cwd, ['main', '--format=%H%x09%P%x09%aI%x09%cI%x09%s'])
    .split('\n')
    .filter(Boolean)
    .map((l) => {
      const [hash, parents, authorTime, commitTime, ...rest] = l.split('\t');
      return { hash, parents: parents ? parents.split(' ') : [], authorTime, commitTime, subject: rest.join('\t') };
    });
  const filesOf = {};
  const hashes = deployments({ commits, intents }).map((d) => d.hash);
  // One call per 200 hashes keeps the command line short on Windows.
  for (let i = 0; i < hashes.length; i += 200) {
    const out = log(cwd, ['--no-walk=unsorted', '--diff-merges=first-parent', '--name-only', '--format=%x01%H', ...hashes.slice(i, i + 200)]);
    for (const block of out.split('\x01').filter(Boolean)) {
      const [hash, ...files] = block.split('\n').map((s) => s.trim()).filter(Boolean);
      filesOf[hash] = files;
    }
  }
  // Oldest add per folder, `--no-renames` so a renamed folder reads as added then.
  const drafted = {};
  const added = log(cwd, ['main', '--no-renames', '--diff-filter=A', '--format=%x01%aI', '--name-only', '--', 'intents/*/intent.md']);
  for (const block of added.split('\x01').filter(Boolean)) {
    const [time, ...files] = block.split('\n').map((s) => s.trim()).filter(Boolean);
    for (const f of files) {
      const dir = f.split('/')[1];
      if (!drafted[dir] || Date.parse(time) < Date.parse(drafted[dir])) drafted[dir] = time;
    }
  }
  return { commits, filesOf, drafted };
}
