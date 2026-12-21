#!/usr/bin/env node
// `npm run claim -- <id> [--commit-only] [--status]` (§111)
//
// Claims intent <id> on origin/main so two computers never draft the same id.
// Commits the untracked draft folder alone on main (B5), then fetches, checks
// that every unpushed commit is a record under intents/ and that the new
// folder is still a clean draft, renumbers the draft when the id was taken
// (B9), rebases the unpushed records onto origin/main and pushes `main` once
// per try, never forced and never another ref (B6). At most 3 tries. Offline,
// without an origin, or with --commit-only the folder stays committed locally
// and unclaimed (B12). `--status` reads the last fetch and says claimed or not.
//
// Run it only on the person's request that names it, except for the claim
// `/intent` makes for the intent it just drafted (intents/README.md, B7).
// The pure half is claim-lib.mjs; fetch, rebase and push are main-sync.mjs.
import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { whoami } from './maintainers-io.mjs';
import { formatStamp } from './maintainers-lib.mjs';
import { queueIo } from './queue-io.mjs';
import { parseBranch, parseMetadata } from './intent-check-lib.mjs';
import { pathKey } from './session-lib.mjs';
import { findIntentDir, git, intentDirsAt, mainCheckout, remoteIntentBranches } from './session-io.mjs';
import { aheadBehind, fetchOrigin, hasOrigin, pushMain, rebaseOntoOrigin, unpushedCommits } from './main-sync.mjs';
import { classifyMain, pushRejection, syncPlan } from './main-sync-lib.mjs';
import { claimCommit, draftProblems, pastClaiming, recordOnly, refusalText, rejectedText, renumber, renumberedText, takenElsewhere, unclaimedText } from './claim-lib.mjs';

const TRIES = 3;
const args = process.argv.slice(2);
const id = args.find((a) => /^\d+$/.test(a));
const S = '\u00a7';

const fail = (message, code = 1) => {
  console.error(`claim: ${message}`);
  process.exit(code);
};
if (!id) fail('usage: npm run claim -- <id> [--commit-only] [--status]', 2);

const root = mainCheckout(process.cwd());
const tryGit = (...a) => {
  try {
    return git(root, ...a);
  } catch {
    return null;
  }
};
const originDirs = () => intentDirsAt(root, 'origin/main');

/** This clone's own folder name for `id`: tracked on main, else on disk, else null. */
const ownDir = () => (intentDirsAt(root, 'main').find((d) => d.startsWith(`${id}-`)) ?? findIntentDir(root, id)?.replace(/^intents\//, '')) || null;

// B12: claimed means this clone's own folder is on origin/main as last fetched; the
// other computer's `<id>-other` does not count.
if (args.includes('--status')) {
  const own = ownDir();
  console.log(own && originDirs().includes(own) ? 'claimed (on origin/main as last fetched)' : 'unclaimed');
  process.exit(0);
}

// Start: the main checkout, on main, no tracked change, a known person.
if (pathKey(git(process.cwd(), 'rev-parse', '--show-toplevel')) !== pathKey(root)) {
  fail(`run it in the main checkout (${root}), not in a linked worktree. cd there and run: npm run claim -- ${id}`);
}
const branch = git(root, 'rev-parse', '--abbrev-ref', 'HEAD');
if (branch !== 'main') fail(`the main checkout is on "${branch}", not main. Check out main there, then run: npm run claim -- ${id}`);
if (git(root, 'status', '--porcelain', '--untracked-files=no')) {
  fail('a tracked file has uncommitted changes. Commit or stash them first (a claim never mixes them into its rebase).');
}
const me = whoami(root);
if (!me.ok) fail(me.error);

/** The intent folder name for `id`: tracked on main, else on disk. */
const trackedDir = () => intentDirsAt(root, 'main').find((d) => d.startsWith(`${id}-`)) ?? null;

function commitDraftIfNew() {
  if (trackedDir()) return;
  const rel = findIntentDir(root, id);
  if (!rel) fail(`no intents/${id}-*/ folder here to claim. Draft it with /intent first.`);
  if (git(root, 'diff', '--cached', '--name-only')) fail('the index already holds staged changes; commit or unstage them first.');
  git(root, 'add', '--', rel);
  git(root, 'commit', '-q', '-m', `${S}${id}: intent drafted (by /intent; claimed by ${me.who} ${formatStamp(new Date())})`, '--', rel);
  console.log(`committed ${rel} on main (${git(root, 'rev-parse', '--short', 'HEAD')}).`);
}

commitDraftIfNew();
if (args.includes('--commit-only') || !hasOrigin(root)) {
  console.log(unclaimedText(id));
  process.exit(0);
}

/** `{ref: [dirs]}` for origin/main and every remote intent branch. */
function remoteDirs() {
  const out = { 'origin/main': originDirs() };
  for (const b of remoteIntentBranches(root)) out[`origin/${b}`] = intentDirsAt(root, `origin/${b}`);
  return out;
}

/** Lists the draft folder's files on main, local and worktree branches that carry the id, and later commits. */
function pastClaimingFor(dir, claim, commits, cid) {
  const lines = (text) => (text ?? '').split(/\r?\n/).filter(Boolean);
  const tracked = lines(tryGit('ls-tree', '-r', '--name-only', `main:intents/${dir}`));
  // an untracked file (a spec.md) in the folder counts too, and a renumber would leave it behind
  const untracked = lines(tryGit('ls-files', '--others', '--exclude-standard', '--', `intents/${dir}`)).map((f) => f.slice(`intents/${dir}/`.length));
  const files = [...tracked, ...untracked];
  const branches = lines(tryGit('for-each-ref', '--format=%(refname:short)', 'refs/heads')).filter((b) => parseBranch(b)?.id === cid);
  const worktrees = (tryGit('worktree', 'list', '--porcelain') ?? '').split(/\r?\n/).filter((l) => l.startsWith('worktree ')).map((l) => l.slice(9)).filter((p) => new RegExp(`[/\\\\]${cid}-[^/\\\\]*$`).test(p));
  const later = commits.slice(commits.indexOf(claim.commit) + 1).filter((c) => c.files.some((f) => f.path.startsWith(`intents/${dir}/`)));
  // F19 (decided a): "a remote branch" is this draft's own branch on origin (same id, same slug);
  // the other computer's origin/feat/<id>-<their slug> is what the renumber steps away from, so it never counts.
  const slug = dir.slice(dir.indexOf('-') + 1);
  const remotes = remoteIntentBranches(root).filter((b) => parseBranch(b)?.id === cid && parseBranch(b)?.slug === slug).map((b) => `origin/${b}`);
  return pastClaiming({ files, branches: [...branches, ...remotes], worktrees, laterCommitsTouching: later.map((c) => c.hash.slice(0, 7)) });
}

/** Rebuilds the claim commit with `newId` using a temporary index, then replays the later commits onto it. Returns the new folder name. */
function renumberCommit(claim, oldId, newId) {
  const oldDir = claim.dir;
  const C = claim.commit.hash;
  const raw = (p) => spawnSync('git', ['show', `${C}:${p}`], { cwd: root, encoding: 'utf8' }).stdout;
  const entries = git(root, 'ls-tree', '-r', C, '--', `intents/${oldDir}`).split(/\r?\n/).filter(Boolean).map((l) => {
    const [meta, path] = l.split('\t');
    const [mode, , sha] = meta.split(' ');
    return { mode, sha, path };
  });
  const r = renumber({
    oldId: Number(oldId), newId, dir: oldDir,
    intentText: raw(`intents/${oldDir}/intent.md`), metadataText: raw(`intents/${oldDir}/metadata.yml`),
    message: git(root, 'log', '-1', '--format=%B', C),
  });
  const indexFile = join(git(root, 'rev-parse', '--absolute-git-dir'), `claim-index-${process.pid}`);
  const env = { ...process.env, GIT_INDEX_FILE: indexFile };
  const idx = (a, input) => {
    const res = spawnSync('git', a, { cwd: root, encoding: 'utf8', env, input });
    if (res.status !== 0) throw new Error(`git ${a.join(' ')}: ${res.stderr}`);
    return res.stdout.trim();
  };
  try {
    idx(['read-tree', C]);
    for (const e of entries) {
      idx(['update-index', '--force-remove', e.path]);
      const name = e.path.slice(`intents/${oldDir}/`.length);
      const body = { 'intent.md': r.intentText, 'metadata.yml': r.metadataText }[name];
      const sha = body === undefined ? e.sha : idx(['hash-object', '-w', '--stdin'], body);
      idx(['update-index', '--add', '--cacheinfo', `${e.mode},${sha},intents/${r.dir}/${name}`]);
    }
    const parent = tryGit('rev-parse', `${C}^`);
    const rebuilt = idx(['commit-tree', idx(['write-tree']), ...(parent ? ['-p', parent] : []), '-m', r.message]);
    try {
      git(root, 'rebase', '--onto', rebuilt, C, 'main');
    } catch (e) {
      tryGit('rebase', '--abort');
      throw new Error(`replaying the later records onto the renumbered draft failed, so main is where it was: ${String(e.message).trim()}`);
    }
  } finally {
    rmSync(indexFile, { force: true });
  }
  return r.dir;
}

function reportPushed(startId, commits, renumberedFrom) {
  console.log(`${S}${startId} claimed on origin/main.`);
  if (renumberedFrom) console.log(renumberedFrom);
  console.log('pushed:');
  for (const c of commits) console.log(`  ${c.hash.slice(0, 7)} ${c.subject}`);
}

let currentId = id;
let renumberedLine = null;
for (let n = 1; n <= TRIES; n += 1) {
  const fetched = fetchOrigin(root);
  if (!fetched.ok) fail(`could not fetch origin (${fetched.reason}).\n${unclaimedText(currentId)}`);
  const counts = aheadBehind(root);
  if (!counts) fail('origin/main is not known after the fetch (an empty remote?), so there is nothing to check against.');
  const kind = classifyMain(counts);
  let commits = unpushedCommits(root);
  const plan = syncPlan(kind, commits, recordOnly);
  if (plan.refused.length) fail(refusalText(plan.refused));

  const claim = claimCommit(commits, currentId);
  if (claim) {
    if (claim.problem) fail(claim.problem);
    const problems = draftProblems(git(root, 'show', `main:intents/${claim.dir}/metadata.yml`), me.who);
    if (problems.length) fail(`${S}${currentId} is not a clean draft, so it is not claimed:\n  ${problems.join('\n  ')}`);
    const taken = takenElsewhere(currentId, remoteDirs(), claim.dir);
    if (taken) {
      const why = pastClaimingFor(claim.dir, claim, commits, currentId);
      if (why) fail(`${S}${currentId} was taken (${taken.dir} on ${taken.ref}) and this draft cannot be renumbered: ${why}.`);
      const other = parseMetadata(tryGit('show', `${taken.ref}:intents/${taken.dir}/metadata.yml`) ?? '').holder;
      const oldId = currentId;
      const newId = String(queueIo(root).nextIdNow());
      let newDir;
      try {
        newDir = renumberCommit(claim, oldId, Number(newId));
      } catch (e) {
        fail(`${String(e.message).trim()}\n${unclaimedText(currentId)}`);
      }
      currentId = newId;
      renumberedLine = renumberedText(oldId, newId, typeof other === 'string' ? other : null);
      console.log(`${renumberedLine} [${newDir}]`);
      commits = unpushedCommits(root);
    }
  }
  if (plan.action === 'none' && commits.length === 0) {
    console.log(`${S}${currentId} is already claimed (nothing to push).`);
    process.exit(0);
  }
  if (plan.action === 'rebase-then-push') {
    const rebased = rebaseOntoOrigin(root);
    if (!rebased.ok) fail(`the unpushed records conflict with origin/main in: ${rebased.files.join(', ') || '(unknown)'}. Nothing was rewritten.`);
    commits = unpushedCommits(root);
  }
  const pushed = pushMain(root);
  if (pushed.ok) {
    reportPushed(currentId, commits, renumberedLine);
    process.exit(0);
  }
  if (pushRejection(pushed.stderr) !== 'non-fast-forward') fail(rejectedText(pushed.stderr, currentId));
  console.log(n < TRIES ? `push rejected (non-fast-forward), try ${n + 1} of ${TRIES}` : 'push rejected (non-fast-forward), no tries left');
}
fail(`gave up after ${TRIES} tries; ${S}${currentId} is committed on main here and unclaimed. Retry with: npm run claim -- ${currentId}`);
