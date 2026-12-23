// Pure logic behind the orchestrator (§52): which step comes next for an
// intent, which gate buttons may be pressed, the Host/Origin checks, what a
// launched session is told, and the one-line gate write. No fs, no git, no
// processes: server.mjs does those through injected seams, and this file is
// unit-tested (orchestrator-lib.test.mjs). The rules themselves stay in
// intents/README.md, REVIEW-POLICY.md and the skills; this only reads them.
import { diffReadNeeded, GATE_FIELDS, parseGate, parseMetadata, TYPE_RULES } from '../../scripts/intent-check-lib.mjs';
import { blockedText } from '../../scripts/queue-lib.mjs';
import { insertAfterKey, isBookkept, setKeys } from '../../scripts/deliver-lib.mjs';
import { emptyAutoLiveCheck, parseAutonomy } from '../../scripts/autonomy-lib.mjs';
import { BLOCKER_STOPS, BY_HAND, DELIVERED, DIFF_READ, LIVE_CHECK, NEEDS_ANSWER, READY, SPEC_GATE, startsWithAny } from '../../scripts/stops-lib.mjs';
import { parseNamedStamp } from '../../scripts/maintainers-lib.mjs';

/** The roles a session can be launched in (spec B5). Anything else is refused. */
export const ROLES = ['implementer', 'reviewer', 'auto'];
/** The agent definition in `.claude/agents/` the implementer role runs as (SDK `options.agent`, the `--agent` flag). */
export const IMPLEMENTER_AGENT = 'heraklios-implementer';

const TERMINAL = new Set(['done', 'abandoned', 'deferred']);
const ID_RE = /^[0-9]+$/;

/** True for an intent id the routes accept: digits only, so it can never be an option or a path. */
export function validId(id) {
  return typeof id === 'string' && ID_RE.test(id);
}

const recorded = (metadata, gate) => parseGate(metadata?.[gate]).state === 'recorded';

// --- Host and Origin (spec B2), mirroring server/saveApi.ts --------------

/** This PC's own names only; a rebound attacker.example still sends its own Host. */
const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\])(:(\d+))?$/i;

/**
 * True when the request must be refused for its `Host`. Stricter than the
 * save API in one way: when the server's own `port` is given, the header must
 * carry that exact port (spec B2: "this PC's own name and port").
 */
export function foreignHost({ host }, port) {
  const m = typeof host === 'string' ? LOCAL_HOST.exec(host) : null;
  if (!m) return true;
  return port === undefined ? false : m[3] !== String(port);
}

/**
 * True when an `Origin` is present and is not `http://<own Host>`: another
 * website talking to localhost. No `Origin` (curl, same-origin GET) passes.
 */
export function foreignOrigin({ host, origin }) {
  if (origin === undefined) return false;
  try {
    return new URL(origin).origin !== `http://${host}`;
  } catch {
    return true; // "null" or garbage
  }
}

// --- Gate buttons (spec B8) ------------------------------------------------

// §107: a live-check result the owner can approve.
const livePassed = (liveResult) => liveResult === 'pass' || liveResult === 'pass pending owner';

// §107: the live_checked gate is offered only once the current round holds a live-check result to approve.
function liveCheckGate(reviewHeader, liveResult) {
  const no = (reason) => ({ ok: false, reason });
  if (reviewHeader?.['live-check'] !== 'owed') return no('the current review does not say live-check: owed');
  if (liveResult === 'fail') return no('the live-check result is fail');
  return livePassed(liveResult) ? { ok: true } : no('no live-check result yet');
}

/**
 * §116: `metadata` as the gates read it: `live_checked` blank when the queue's
 * row says the recorded approval does not count (from before an undo, or not on
 * the current review), so the page asks for it again.
 */
export const countedRecord = (metadata, row) => (metadata && row?.approval_void ? { ...metadata, live_checked: [] } : metadata); // [] is an empty field

/**
 * Whether a gate button may be pressed. Returns `{ ok, reason }`. A gate
 * already recorded, or malformed, is never overwritten here.
 */
export function gateAllowed(gate, { metadata, specExists, planExists, reviewHeader, liveResult }) {
  const no = (reason) => ({ ok: false, reason });
  if (!GATE_FIELDS.includes(gate)) return no(`${gate} is not a gate`);
  if (!metadata) return no('no metadata.yml');
  if (TERMINAL.has(metadata.status)) return no(`the intent is ${metadata.status}`);
  if (parseGate(metadata[gate]).state !== 'empty') return no(`${gate} is already set`);
  const rules = TYPE_RULES[metadata.type];
  if (!rules) return no(`unknown type "${metadata.type}"`);
  if (gate === 'live_checked') {
    return liveCheckGate(reviewHeader, liveResult);
  }
  if (!rules.gates.includes(gate)) return no(`a ${metadata.type} has no ${gate}`);
  if (gate === 'intent_accepted') {
    return metadata.status === 'draft' ? { ok: true } : no('the intent is not a draft');
  }
  if (!recorded(metadata, 'intent_accepted')) return no('intent_accepted comes first');
  if (gate === 'spec_accepted') return specExists ? { ok: true } : no('there is no spec.md yet');
  if (rules.gates.includes('spec_accepted') && !recorded(metadata, 'spec_accepted')) return no('spec_accepted comes first');
  return planExists ? { ok: true } : no('there is no plan.md yet');
}

/**
 * The new metadata.yml text with `gate:` set to `value` and every other line
 * untouched. `value` is the person's own stamp, `YYYY-MM-DDTHH:MMZ
 * <handle>@<computer>` (§110 B7; intents/README.md → "Who edits what"): the
 * click is that person's own act, so never the by-agent form, and never a bare date.
 *
 * §116 B17: with `{ autonomy: 'deliver' }` and the `intent_accepted` gate, the
 * same person's stamp also sets `autonomy: deliver <value>` in the same text,
 * so both land in one commit. `'supervised'` writes nothing (it is the
 * default); any other level, or any other gate, throws.
 */
export function gateWrite(text, gate, value, { autonomy = 'supervised' } = {}) {
  if (!GATE_FIELDS.includes(gate)) throw new Error(`${gate} is not a gate`);
  if (parseNamedStamp(value)?.by !== 'owner') throw new Error(`value must be YYYY-MM-DDTHH:MMZ <handle>@<computer>, got "${value}"`);
  if (!['supervised', 'deliver'].includes(autonomy)) throw new Error(`autonomy must be supervised or deliver, got "${autonomy}"`);
  if (autonomy === 'deliver' && gate !== 'intent_accepted') throw new Error('the autonomy level is chosen only with intent_accepted');
  const keys = { [gate]: value };
  // Accepting a draft intent also moves it to accepted (intents/README.md, "Who edits what"); no other gate or status is touched (§58).
  if (gate === 'intent_accepted' && /^status:[ \t]*draft[ \t]*(#.*)?\r?$/m.test(text)) keys.status = 'accepted';
  const out = setKeys(text, keys);
  return autonomy === 'deliver' ? setAutonomy(out, `deliver ${value}`) : out;
}

/** `autonomy:` after `review_tier:` (or `status:` for an old file), replacing a line already there. */
function setAutonomy(text, value) {
  try {
    return insertAfterKey(text, 'review_tier', 'autonomy', value);
  } catch {
    return insertAfterKey(text, 'status', 'autonomy', value);
  }
}

/**
 * §116 B17: the text with `autonomy: supervised` and why, for the page's
 * "Lower to supervised" button. `value` is the person's own stamp. Throws
 * unless the level is `deliver` (there is nothing to lower).
 */
export function lowerWrite(text, value) {
  const named = parseNamedStamp(value);
  if (named?.by !== 'owner') throw new Error(`value must be YYYY-MM-DDTHH:MMZ <handle>@<computer>, got "${value}"`);
  const m = /^autonomy:[ \t]*(.*?)[ \t]*(?:#.*)?\r?$/m.exec(text);
  const level = parseAutonomy(m?.[1] ?? '');
  if (level.state !== 'deliver') throw new Error('the autonomy level is not deliver: nothing to lower');
  if (isBookkept(parseMetadata(text))) throw new Error('the intent is already delivered and booked: nothing is lowered');
  return setAutonomy(emptyAutoLiveCheck(text), `supervised    # lowered by ${named.who} (orchestrator), was ${m[1]}`); // A3
}

// --- The next step (spec B3) -----------------------------------------------

const owner = (step, gate) => (gate ? { step, owner: 'owner', gate } : { step, owner: 'owner' });
const agent = (step) => ({ step, owner: 'agent' });

function reviewStep(metadata, reviewHeader, liveResult) {
  const verdict = reviewHeader?.verdict;
  if (!verdict) return agent('Run /review');
  if (verdict === 'rework') return agent('Rework the findings, then /review again');
  // §104 B7, owner decision (round 1): an escalate whose `diff-read:` is not `needed` is treated like an attest;
  // only `diff-read: needed` asks the owner for the diff.
  // §107 (amendment 107c): the live_checked gate is offered only once the current round holds a live-check
  // result to approve; a diff read asked by an escalate is folded into the same step.
  const readDiff = verdict === 'escalate' && diffReadNeeded(reviewHeader);
  const diff = 'Read the diff (the report asks for it)';
  if (reviewHeader['live-check'] === 'owed' && !recorded(metadata, 'live_checked')) {
    if (liveResult === 'fail') return agent('Rework the live-check finding, then /review again');
    if (livePassed(liveResult)) {
      return owner(readDiff ? `${diff}, then approve the live-check result and record it` : 'Approve the live-check result, then record it', 'live_checked');
    }
    return readDiff ? owner(`${diff}; the live check runs next`) : agent('Run the live check (/live-check)');
  }
  if (readDiff && reviewHeader['live-check'] !== 'owed') return owner(diff);
  return owner('Ship (dry-run first)');
}

function gateStep(metadata, files) {
  const rules = TYPE_RULES[metadata.type];
  if (!rules) return agent(`Fix metadata: unknown type "${metadata.type}"`);
  const needs = (g) => rules.gates.includes(g);
  if (!recorded(metadata, 'intent_accepted')) return owner('Accept the intent', 'intent_accepted');
  if (needs('spec_accepted') && !files.spec) return agent('Draft the spec (/spec)');
  if (needs('spec_accepted') && !recorded(metadata, 'spec_accepted')) return owner('Accept the spec', 'spec_accepted');
  if (needs('plan_approved') && !files.plan) return agent('Draft the plan (/build-plan)');
  if (needs('plan_approved') && !recorded(metadata, 'plan_approved')) return owner('Approve the plan', 'plan_approved');
  return null;
}

/**
 * `{ step, owner: 'owner' | 'agent' | 'none', gate? }`: what comes next for an
 * intent and who does it. `files` is `{ spec, plan }` (do they exist);
 * `worktree` is `{ exists, session }` with the sessions-view state text.
 */
export function nextStep({ metadata, reviewHeader, liveResult, worktree, files = {}, held = null }) {
  if (!metadata) return { step: 'No metadata.yml', owner: 'none' };
  if (TERMINAL.has(metadata.status)) return { step: `Nothing: ${metadata.status}`, owner: 'none' };
  if (held) return { step: held, owner: 'none' }; // §112 B16: the other computer's work is not this page's to move
  if (worktree?.session === 'needs you') return owner('Answer the waiting session');
  const gated = gateStep(metadata, files);
  if (gated) return gated;
  if (metadata.status === 'in-review') return reviewStep(metadata, reviewHeader, liveResult);
  if (!worktree?.exists) return owner('Spawn the worktree');
  return agent('Implementer builds, then sets status: in-review');
}

/**
 * §112 B16: the reason every button of an intent is off when another
 * computer holds it (the queue row's `where` is `elsewhere`), else null. A
 * finished intent has nothing to hand over.
 */
export function heldElsewhere(intent) {
  if (intent?.where !== 'elsewhere' || TERMINAL.has(intent.status)) return null;
  return `Held by ${intent.holder}: work there, or hand it over (npm run hold -- ${intent.id})`;
}

/** The buttons an intent can have, each `{ allowed, reason }`; the page draws them and the routes enforce the same verdict. */
export const BUTTONS = ['spawn', 'remove', 'auto', 'implementer', 'reviewer', 'gate', 'ship'];

export function buttonsVerdict(intent) {
  const reason = heldElsewhere(intent);
  return Object.fromEntries(BUTTONS.map((b) => [b, reason ? { allowed: false, reason } : { allowed: true, reason: null }]));
}

/**
 * Entries (`{ id, next, session? }`) with what waits on the owner first, a
 * session that needs an answer ahead of the rest, then by id.
 */
export function waitingOnOwner(entries) {
  const rank = (e) => {
    if (e.session === 'needs you') return 0;
    return e.next?.owner === 'owner' ? 1 : 2;
  };
  return [...entries].sort((a, b) => rank(a) - rank(b) || Number(a.id) - Number(b.id));
}

/**
 * What a queue row says about its open blockers (§71 B14): `{ text, reasons }`.
 * `text` is the queue's own `blocked by §a, §b (§c)` (queue-lib's blockedText,
 * so the page cannot drift from `npm run queue`), `reasons` one `§n: reason`
 * line per open direct blocker that has one, for the hover. The row's
 * `blocked_by_open` lists the direct blockers first, then the further ones,
 * and a further one is never in the row's own `blocked_by`, so the split is
 * by membership. No rule of its own: this only formats what the script said.
 */
export function blockedRow(intent) {
  const open = (intent.blocked_by_open ?? []).map(Number);
  const own = new Map((intent.blocked_by ?? []).map((b) => [Number(b.id), b.reason ?? '']));
  const direct = open.filter((id) => own.has(id));
  const further = open.filter((id) => !own.has(id));
  const text = blockedText({ direct, further });
  const reasons = direct.filter((id) => own.get(id)).map((id) => `§${id}: ${own.get(id)}`);
  return { text, reasons };
}

// --- Launching a session (spec B5) -----------------------------------------

/**
 * `{ cwd, prompt }` for a role, plus `agent` for the implementer. The
 * implementer works in the intent's worktree on the brief `/spawn` step 5
 * gives, as the `heraklios-implementer` agent (the SDK's `options.agent`, the
 * `--agent` flag: its system prompt, tools and model, as `/spawn` launches it);
 * reviewer and auto run as the coordinator in the main checkout (spec B10). Throws on any other role and
 * on an id that is not digits.
 */
export function roleLaunch(role, { id, slug, worktreePath, mainPath, brief, branch, port }) {
  if (!ROLES.includes(role)) throw new Error(`unknown role "${role}"`);
  if (!validId(id)) throw new Error(`invalid intent id "${id}"`);
  if (role === 'reviewer') return { cwd: mainPath, prompt: `/review ${id}` };
  if (role === 'auto') return { cwd: mainPath, prompt: `/auto ${id}` };
  if (!worktreePath) throw new Error(`§${id} has no worktree: spawn it first`);
  const lines = [
    `You are the implementer for intent §${id} (${slug}).`,
    `Work in the worktree ${worktreePath}${branch ? ` on branch ${branch}` : ''}; the branch already exists and is checked out there, so skip any "branch from main" step.`,
    port ? `Its dev port is ${port}.` : null,
    `Read intents/${id}-${slug}/ (intent, spec, plan) and CLAUDE.md, then start the plan's subtasks in order.`,
    `Use absolute paths in the worktree and leave the main checkout ${mainPath} alone.`,
    'Never merge, rebase or record a gate. Never push, except this intent\'s own branch through `npm run push-branch -- <id>`: never forced, never `main`, never another branch; never a raw `git push`. Run it after each `## Progress` commit and after the `in-review` commit; on `rejected` or `refused`, stop and report. When `npm run verify` is green and the work is done, set `status: in-review` in metadata.yml and commit.',
    brief ? `\n${brief}` : null,
  ];
  return { cwd: worktreePath, prompt: lines.filter((l) => l !== null).join('\n'), agent: IMPLEMENTER_AGENT };
}

// --- What an Auto click can resume (spec B5, review F13) -------------------

const IN_TERMINAL = 'answered in a coordinator terminal with `/auto <id>` plus the answer';

const AUTO_BASE = (id) =>
  `This click is your /auto ${id}. It authorises the session to record plan_approved (and auto_authorized) for §${id}, only for §${id} and only for this run. It runs Claude Code and may use your quota.`;

/**
 * What an Auto click may do for an intent whose `auto_stopped` is given
 * (null/empty: no run yet, or a session closed mid-run). Returns
 * `{ allowed, reason, confirmText }`: when `allowed` is false, `reason` says
 * why and where the stop is answered; when true, `confirmText` is what the
 * page's confirm shows, naming what the click means for that stop. `holding`
 * is the refusal text when another person holds the intent. Used by the
 * page (via /api/state) and enforced by the launch route, so a POST cannot skip it.
 */
export function autoLaunch(autoStopped, id = '<id>', holding = null, autonomy = 'supervised') {
  // §110 B10: another <handle>@<computer> holds the intent (or this clone is unknown): the server refuses too.
  if (holding) return { allowed: false, reason: holding };
  const stop = typeof autoStopped === 'string' ? autoStopped.trim() : '';
  const base = AUTO_BASE(id);
  if (startsWithAny(stop, NEEDS_ANSWER)) {
    return { allowed: false, reason: `Stopped: ${stop}. This needs your answer, which a click cannot carry: it is ${IN_TERMINAL.replace('<id>', id)}.` };
  }
  if (startsWithAny(stop, BY_HAND)) {
    return { allowed: false, reason: `Stopped: ${stop}. The skill does not resume this stop: the intent continues by hand.` };
  }
  if (startsWithAny(stop, DELIVERED)) {
    return { allowed: false, reason: 'Delivered, waiting for the push: say "push main" in a coordinator terminal.' };
  }
  let tail = '';
  if (stop === '') tail = 'It starts a run, or resumes one a closed session left.';
  else if (startsWithAny(stop, SPEC_GATE)) tail = 'Record spec_accepted with its button first: this resumes the run from the accepted spec.';
  else if (startsWithAny(stop, LIVE_CHECK)) tail = 'Record live_checked with its button first, once you have approved the live-check result.';
  else if (startsWithAny(stop, DIFF_READ)) tail = 'It ALSO means "I have read the report (and the diff, if it asks for one)": the run goes on to the live-check or ship stop with no further review. Click only if you have read it.';
  else if (startsWithAny(stop, BLOCKER_STOPS)) tail = 'The run spawns only if every blocked_by intent is merged into main, or the blocked_by record is fixed; otherwise it stops again at the same place. It starts no new round.';
  else if (startsWithAny(stop, READY)) tail = 'It re-runs the ship dry-run and reports; it never ships.';
  else tail = `The run stopped at "${stop}". Click only if you have cleared that cause: the run redoes the step that stopped.`;
  // §116 G6: at autonomy: deliver the click is the same /auto message, so the run may act on the level.
  const level = autonomy === 'deliver' ? ' This intent is at autonomy: deliver: the run may record the live check and merge into local main, and it does not push.' : '';
  return { allowed: true, confirmText: `${base} ${tail}${level} Launch it?` };
}

// --- The command line (spec B1) ----------------------------------------------

/** Default port: the top of the per-intent range (spec Assumptions); `--port` overrides. */
export const DEFAULT_PORT = 5299;

/** `{ port }` from `[--port <n> | --port=<n>]`. Throws on anything else, so a typo cannot start the wrong thing. */
export function parseCliArgs(argv) {
  let port = DEFAULT_PORT;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    let raw = null;
    if (a === '--port') raw = argv[++i];
    else if (a.startsWith('--port=')) raw = a.slice('--port='.length);
    else throw new Error(`Unknown argument ${a}. Usage: npm run orchestrator [-- --port <1-65535>]`);
    if (!/^[0-9]{1,5}$/.test(raw ?? '') || Number(raw) < 1 || Number(raw) > 65535) {
      throw new Error(`--port needs a number from 1 to 65535, got "${raw ?? ''}"`);
    }
    port = Number(raw);
  }
  return { port };
}
