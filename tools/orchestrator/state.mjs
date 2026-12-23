// What the dashboard shows (spec B3): the queue and the sessions view, read
// by running the existing scripts (`queue --json`, `sessions --json`) through
// the injected runner, plus each open intent's metadata, so the next step can
// be derived. Nothing is cached or written: git and metadata.yml stay the
// owners of the data (spec B12).
import { join } from 'node:path';
import { liveCheckResult, parseAuto, parseMetadata, parseReviewHeader } from '../../scripts/intent-check-lib.mjs';
import { parseAutonomy } from '../../scripts/autonomy-lib.mjs';
import { branchFor, originMovedLine } from '../../scripts/session-lib.mjs';
import { holderVerdict } from '../../scripts/holder-lib.mjs';
import { autoLaunch, blockedRow, buttonsVerdict, countedRecord, heldElsewhere, nextStep, waitingOnOwner } from './orchestrator-lib.mjs';

const TERMINAL = new Set(['done', 'abandoned', 'deferred']);

/** The scripts the server runs, always `node <script>` with an argument array. */
export function scriptCall(root, script, args = []) {
  return { file: process.execPath, args: [join(root, 'scripts', script), ...args], cwd: root };
}

async function runJson(runner, call, what) {
  const out = await runner.run(call.file, call.args, { cwd: call.cwd });
  if (out.code !== 0) throw new Error(`${what} failed: ${(out.stderr || out.stdout).trim()}`);
  try {
    return JSON.parse(out.stdout);
  } catch {
    throw new Error(`${what} did not print JSON`);
  }
}

/**
 * What the in-memory session manager says about an intent: `'needs you'` if a
 * live session of it waits on the owner, else `'running'` if one runs, else
 * null. Stopped, done and errored sessions don't count (§58).
 */
function liveSession(sessions, id) {
  const mine = (sessions?.list?.() ?? []).filter((s) => String(s.intent) === String(id));
  if (mine.some((s) => s.state === 'needs you')) return 'needs you';
  return mine.some((s) => s.state === 'running') ? 'running' : null;
}

/**
 * `{ kind, base }`: where an intent's files are read and written. An intent
 * the other computer holds (the queue row's `where`) is `elsewhere` whatever
 * else exists here (§112 B16): read through git from `origin/<b>`, never written.
 */
function sourceOf(intent, worktree, root) {
  if (intent.where === 'elsewhere' && !TERMINAL.has(intent.status)) {
    return { kind: 'elsewhere', holder: intent.holder, branch: intent.remote ? `origin/${branchFor(intent)}` : null, base: null };
  }
  if (intent.main_speaks) return { kind: 'main', base: root }; // §116: after an automatic delivery, main's record
  if (worktree) return { kind: 'worktree', base: worktree.path };
  if (intent.source === 'main') return { kind: 'main', base: root };
  if (intent.source === 'origin') return { kind: 'branch', base: null, ref: `origin/${branchFor(intent)}` };
  return { kind: 'branch', base: null }; // a branch without a worktree: read through git, never written
}

async function readOpenIntent({ runner, fs, root }, intent, source, branch) {
  const dir = `intents/${intent.id}-${intent.slug}`;
  const empty = { metadata: null, reviewHeader: null, files: {} };
  const ref = source.kind === 'elsewhere' ? source.branch : source.ref ?? (source.kind === 'branch' ? branch : null);
  if (ref) {
    const show = await runner.run('git', ['show', `${ref}:${dir}/metadata.yml`], { cwd: root });
    if (show.code !== 0) return empty;
    const tree = await runner.run('git', ['ls-tree', '--name-only', ref, `${dir}/`], { cwd: root });
    const names = tree.stdout.split(/\r?\n/).map((n) => n.slice(dir.length + 1));
    return { metadata: parseMetadata(show.stdout), reviewHeader: null, files: { spec: names.includes('spec.md'), plan: names.includes('plan.md') } };
  }
  const base = source.base ?? root; // elsewhere with no branch on origin: main's copy
  const text = await fs.readFile(join(base, dir, 'metadata.yml'));
  if (text === null) return empty;
  const review = await fs.readFile(join(base, dir, 'review.md'));
  return {
    metadata: parseMetadata(text),
    reviewHeader: review === null ? null : parseReviewHeader(review),
    liveResult: review === null ? null : liveCheckResult(review),
    files: {
      spec: await fs.exists(join(base, dir, 'spec.md')),
      plan: await fs.exists(join(base, dir, 'plan.md')),
    },
  };
}

/** Reads the queue only (no fetch) and returns the reason intent `id` is held elsewhere, or null (§112 B16: the write routes refuse with it). */
export async function heldReasonFor(deps, id) {
  const queue = await runJson(deps.runner, scriptCall(deps.root, 'queue.mjs', ['--json', '--no-fetch']), 'npm run queue');
  const row = Object.entries(queue).filter(([k]) => k !== 'problems').flatMap(([, list]) => list).find((i) => String(i.id) === String(id));
  return heldElsewhere(row);
}

/**
 * The whole dashboard payload: `{ root, me, intents, worktrees, problems, inbox, originMain, originMainLine }`
 * (`me`: this clone's person from `whoami`; `inbox`: what `npm run inbox -- --json` says waits on a maintainer, §115 B9, shown as is). Each intent is
 * the queue's row plus `group`, `next` (`nextStep`), `worktree`, `location`
 * and `session`, with what waits on a maintainer first.
 */
export async function loadState(deps) {
  const { runner, root } = deps;
  const [queue, worktrees, inbox] = await Promise.all([
    runJson(runner, scriptCall(root, 'queue.mjs', ['--json', '--no-fetch']), 'npm run queue'),
    runJson(runner, scriptCall(root, 'sessions.mjs', ['--json', '--no-fetch']), 'npm run sessions'),
    runJson(runner, scriptCall(root, 'inbox.mjs', ['--json', '--no-merge-check']), 'npm run inbox'),
  ]);
  const me = await deps.whoami();
  const byId = new Map(worktrees.filter((w) => w.id && w.path).map((w) => [String(w.id), w]));
  // `problems` (spec B12) is a list of text lines, not a group of rows: it goes on the state (B13).
  const { problems = [], ...groups } = queue;
  const rows = Object.entries(groups).flatMap(([group, list]) => list.map((i) => ({ ...i, group })));
  const intents = await Promise.all(
    rows.map(async (intent) => {
      const wt = byId.get(String(intent.id)) ?? null;
      const location = sourceOf(intent, wt, root);
      // The hook log never sees reviewer or auto sessions (they run in the main checkout) nor an implementer subagent, so the manager's word wins while a session is live (spec B6, B11).
      const session = liveSession(deps.sessions, intent.id) ?? wt?.session?.state ?? null;
      const worktree = { exists: wt !== null, path: wt?.path ?? null, branch: wt?.branch ?? null, session };
      const read = TERMINAL.has(intent.status)
        ? { metadata: { status: intent.status }, reviewHeader: null, files: {} }
        : await readOpenIntent(deps, intent, location, wt?.branch ?? branchFor(intent));
      const next = nextStep({ ...read, metadata: countedRecord(read.metadata, intent), worktree, held: heldElsewhere(intent) });
      const autoStopped = parseAuto(read.metadata).stopped;
      const autonomy = parseAutonomy(read.metadata?.autonomy).state; // §116: shown on the row, and in the Auto confirm
      // §110 B10: another holder (or an unknown clone) disables Auto; the launch route checks the same text.
      const holding = me.ok ? holderVerdict({ id: intent.id, holder: intent.holder, me: me.who }).message : me.error;
      return { ...intent, next, worktree, location, session, review: read.reviewHeader?.verdict ?? null, autoStopped, holding, autonomy, autoLaunch: autoLaunch(autoStopped, intent.id, holding, autonomy), blocked: blockedRow(intent), buttons: buttonsVerdict(intent) };
    }),
  );
  // §113 B16: the origin/main summary rides on the main checkout's own row (one field, the array stays); the line is worded by sessions' own function.
  const originMain = worktrees.find((w) => w.originMain)?.originMain ?? null;
  const originMainLine = originMain ? originMovedLine(originMain) : null;
  return { root, me: me.ok ? { who: me.who } : { error: me.error }, intents: waitingOnOwner(intents), worktrees, problems, inbox, originMain, originMainLine, fetchedAt: deps.fetcher?.last() ?? null };
}

/** Finds one intent in a loaded state, or null. */
export function findIntent(state, id) {
  return state.intents.find((i) => String(i.id) === String(id)) ?? null;
}
