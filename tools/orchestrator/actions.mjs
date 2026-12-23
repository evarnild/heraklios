// The write actions behind the orchestrator's POST routes (spec §52 B4, B8,
// B9): spawn/remove, the gate click and ship. Split from server.mjs so each
// stays small. Everything runs through the injected runner and file system.
import { join } from 'node:path';
import { GATE_FIELDS, liveCheckResult, parseMetadata, parseReviewHeader } from '../../scripts/intent-check-lib.mjs';
import { stampNow, selfValue } from '../../scripts/maintainers-lib.mjs';
import { countedRecord, gateAllowed, gateWrite, lowerWrite } from './orchestrator-lib.mjs';
import { findIntent, heldReasonFor, loadState, scriptCall } from './state.mjs';

const MAX_WORDS = 500;

/** `git add` then `git commit` of one file; the first failure's result, or the commit's. */
async function commitFile(runner, base, rel, message) {
  const add = await runner.run('git', ['add', '--', rel], { cwd: base });
  return add.code === 0 ? runner.run('git', ['commit', '-m', message, '--', rel], { cwd: base }) : add;
}

/** Writes `next` over `original`, commits that one file, and puts `original` back (and unstages it) when git fails. */
async function commitWrite({ deps, json, output }, { base, rel, original, next, message }) {
  const { runner, fs } = deps;
  await fs.writeFile(join(base, rel), next);
  const commit = await commitFile(runner, base, rel, message);
  if (commit.code === 0) return json(200, { ok: true, output: message });
  await fs.writeFile(join(base, rel), original);
  await runner.run('git', ['reset', '-q', '--', rel], { cwd: base });
  return json(500, { ok: false, error: `git failed: ${output(commit)}` });
}

/** The gate write: refuses without a person or when the gate's precondition fails, else writes one line and commits that file alone. */
async function writeGate({ deps, json, refuse, output }, { id, gate, base, rel, autonomy, row }) {
  const { fs } = deps;
  const me = await deps.whoami(); // §110 B7: no person, no write (never a bare date)
  if (!me.ok) return refuse(409, me.error);
  const dir = rel.slice(0, rel.lastIndexOf('/'));
  const original = await fs.readFile(join(base, rel));
  if (original === null) return refuse(404, 'metadata.yml not found');
  const review = await fs.readFile(join(base, dir, 'review.md'));
  const verdict = gateAllowed(gate, {
    metadata: countedRecord(parseMetadata(original), row), // §116: a void approval may be replaced
    specExists: await fs.exists(join(base, dir, 'spec.md')),
    planExists: await fs.exists(join(base, dir, 'plan.md')),
    reviewHeader: review === null ? null : parseReviewHeader(review),
    liveResult: review === null ? null : liveCheckResult(review),
  });
  if (!verdict.ok) return refuse(409, verdict.reason);
  const next = gateWrite(original, gate, selfValue(stampNow(deps.now), me.who), { autonomy });
  const message = autonomy === 'deliver' ? `§${id}: ${gate} recorded with autonomy: deliver (orchestrator)` : `§${id}: ${gate} recorded (orchestrator)`;
  return commitWrite({ deps, json, output }, { base, rel, original, next, message });
}

/** §116 B17: writes `autonomy: supervised`, as the person's own click, and commits that one file. */
async function writeLower({ deps, json, refuse, output }, { id, base, rel }) {
  const me = await deps.whoami();
  if (!me.ok) return refuse(409, me.error);
  const original = await deps.fs.readFile(join(base, rel));
  if (original === null) return refuse(404, 'metadata.yml not found');
  let next;
  try {
    next = lowerWrite(original, selfValue(stampNow(deps.now), me.who));
  } catch (e) {
    return refuse(409, e.message);
  }
  return commitWrite({ deps, json, output }, { base, rel, original, next, message: `§${id}: autonomy lowered to supervised (orchestrator)` });
}

/** `refuse`, `json`, `output` and `parseBody` come from server.mjs; `deps.now` and `deps.whoami` are its seams (§110). */
export function createActions({ deps, sessions, json, refuse, output, parseBody }) {
  const { runner, root } = deps;
  const [busy, dryRuns] = [new Set(), new Set()];

  /** Runs `fn` holding one write lock per key; a key already held gives 409 and runs nothing. */
  async function exclusive(keys, fn) {
    if (keys.some((k) => busy.has(k))) return refuse(409, 'Another write is running for this intent');
    keys.forEach((k) => busy.add(k));
    try {
      return await fn();
    } finally {
      keys.forEach((k) => busy.delete(k));
    }
  }

  const running = (id) => (sessions ? sessions.runningFor(id) : false);
  const stopFirst = (id) => refuse(409, `A session is running on §${id}: stop it first`);

  async function script(name, args) {
    const call = scriptCall(root, name, args);
    const out = await runner.run(call.file, call.args, { cwd: call.cwd });
    return json(200, { ok: out.code === 0, code: out.code, output: output(out) });
  }

  // A remove would pull the worktree out from under a running session, so it waits for Stop.
  // §112 B16: an intent another computer holds is refused (409, the page's reason) before anything runs.
  const heldRefusal = async (id) => {
    const held = await heldReasonFor(deps, id);
    return held ? refuse(409, held) : null;
  };
  const spawnRoute = (id, flag) =>
    exclusive([id], async () => (flag && running(id) ? stopFirst(id) : (await heldRefusal(id)) ?? script('spawn-intent.mjs', flag ? [id, flag] : [id])));

  async function shipRoute(id, dry, request) {
    if (running(id)) return stopFirst(id);
    if (dry) {
      return exclusive([id, 'main'], async () => {
        if (running(id)) return stopFirst(id); // re-checked inside the lock: a session may have launched meanwhile
        const refused = await heldRefusal(id);
        if (refused) return refused;
        const res = await script('deliver.mjs', [id, '--dry-run']);
        if (JSON.parse(res.body).ok) dryRuns.add(id);
        else dryRuns.delete(id);
        return res;
      });
    }
    const parsed = parseBody(request);
    if (parsed.error) return parsed.error;
    const words = typeof parsed.value.live === 'string' ? parsed.value.live.trim() : '';
    if (words.length > MAX_WORDS) return refuse(400, 'Live check words are too long');
    if (!dryRuns.has(id)) return refuse(409, 'Run the dry-run first');
    return exclusive([id, 'main'], async () => {
      if (running(id)) return stopFirst(id);
      const refused = await heldRefusal(id);
      if (refused) return refused;
      dryRuns.delete(id);
      return script('deliver.mjs', words ? [id, '--live-checked', words] : [id]);
    });
  }

  /** Where `id`'s metadata.yml may be written, or the refusal: shared by the gate and lower routes. */
  async function writable(id) {
    if (running(id)) return { refusal: stopFirst(id) };
    const intent = findIntent(await loadState(deps), id);
    if (!intent) return { refusal: refuse(404, `No intent ${id}`) };
    if (intent.location.kind === 'elsewhere') return { refusal: refuse(409, intent.buttons.gate.reason) };
    if (intent.location.kind === 'branch') return { refusal: refuse(409, `\u00a7${id} has a branch but no worktree: spawn it first`) };
    return { row: intent, base: intent.location.base, rel: `intents/${intent.id}-${intent.slug}/metadata.yml`, keys: intent.location.kind === 'main' ? [id, 'main'] : [id] };
  }

  async function gateRoute(id, gate, request) {
    if (!GATE_FIELDS.includes(gate)) return refuse(400, 'Not a gate');
    const parsed = request ? parseBody(request) : { value: {} };
    if (parsed.error) return parsed.error;
    // §116 B17: the level is chosen only with intent_accepted, and is one of two words; nothing else is ever written.
    const autonomy = parsed.value.autonomy;
    if (autonomy !== undefined && !['supervised', 'deliver'].includes(autonomy)) return refuse(400, 'autonomy must be supervised or deliver');
    if (autonomy === 'deliver' && gate !== 'intent_accepted') return refuse(400, 'The autonomy level is chosen only with intent_accepted');
    const w = await writable(id);
    if (w.refusal) return w.refusal;
    return exclusive(w.keys, () => (running(id) ? stopFirst(id) : writeGate({ deps, json, refuse, output }, { id, gate, base: w.base, rel: w.rel, autonomy, row: w.row })));
  }

  async function lowerRoute(id) {
    const w = await writable(id);
    if (w.refusal) return w.refusal;
    return exclusive(w.keys, () => (running(id) ? stopFirst(id) : writeLower({ deps, json, refuse, output }, { id, base: w.base, rel: w.rel })));
  }

  return { exclusive, running, spawnRoute, shipRoute, gateRoute, lowerRoute };
}
