// §116: the autonomy level and what it lets the coordinator do. Pure: no fs, no
// git. It imports only maintainers-lib and stops-lib, never intent-check-lib
// (which imports this file), so there is no cycle.
import { isKnownPerson, parseNamedStamp } from './maintainers-lib.mjs';
import { stopKind } from './stops-lib.mjs';

const unset = (v) => v === undefined || v === '' || (Array.isArray(v) && v.length === 0);

const LEVEL_FORMS = '`supervised` (or empty), `deliver <YYYY-MM-DDTHH:MMZ> <handle>@<computer>` or `deliver <YYYY-MM-DDTHH:MMZ> by-agent <handle>@<computer>`';

/**
 * Reads `autonomy:` (§116 B1, B2). Absent, empty or `supervised` is today's
 * gates. `deliver <stamp> <who>` (a maintainer wrote it) and `deliver <stamp>
 * by-agent <who>` (an agent, on their words) are the raised level. Anything
 * else is malformed, never "supervised": `full`, a bare `deliver`, a bare
 * date, a `by-auto` level (an agent or script must never raise it), or a
 * person not in `people`.
 *
 * @returns {{state:'supervised'}|{state:'deliver',stamp:string,by:'owner'|'agent',who:string}|{state:'malformed',reason:string}}
 */
export function parseAutonomy(value, people = null) {
  if (unset(value) || value === 'supervised') return { state: 'supervised' };
  const bad = (reason) => ({ state: 'malformed', reason: `${reason}; the forms are ${LEVEL_FORMS}` });
  if (typeof value !== 'string') return bad('not a text value');
  const m = /^deliver (.+)$/.exec(value);
  if (!m) return bad(`"${value}" is not a level`);
  const named = parseNamedStamp(m[1]);
  if (!named) return bad(`"${m[1]}" is not a stamp and a person`);
  if (named.by === 'auto') return bad('a by-auto level would let a script raise itself');
  if (people && !isKnownPerson(people, named.who)) return bad(`${named.who} is not in maintainers.yml`);
  return { state: 'deliver', stamp: named.stamp, by: named.by, who: named.who };
}

/**
 * §107: the current round's live-check result: the first `result: <value>` line
 * (with or without a leading `- `) in the `## Live check` section, before the
 * first `# Round <n> (history)` heading. Returns `pass`, `fail`,
 * `pass pending owner` or null.
 */
export function liveCheckResult(text) {
  const current = text.split(/^# Round \d+ \(history\)/m)[0];
  let inSection = false;
  for (const raw of current.split(/\r?\n/)) {
    if (/^## /.test(raw)) inSection = /^## Live check\s*$/.test(raw);
    else if (inSection) {
      const m = /^(?:- )?result:\s*(pass pending owner|pass|fail)\s*$/.exec(raw);
      if (m) return m[1];
    }
  }
  return null;
}

/**
 * The current round's header of a review.md: the `key: value` lines before its
 * first `## ` section. Stopping there keeps report text (a pasted
 * `type-check: PASS`) and earlier rounds, below `# Round N (history)`, from
 * ever being read as the current header.
 */
export function parseReviewHeader(text) {
  const out = {};
  for (const raw of text.split(/\r?\n/)) {
    if (/^## |^# Round\b/.test(raw)) break;
    const kv = /^([a-z][\w-]*):\s*(.*?)\s*$/.exec(raw);
    if (kv) out[kv[1]] = kv[2];
  }
  return out;
}

// ---- B10: machine-readable live-check steps -------------------------------------------

/** The current round's `## Live check` section (before any `# Round <n> (history)`), or ''. */
function currentLiveCheck(text) {
  const current = text.split(/^# Round \d+ \(history\)/m)[0];
  const out = [];
  let inSection = false;
  for (const raw of current.split(/\r?\n/)) {
    if (/^## /.test(raw)) inSection = /^## Live check\s*$/.test(raw);
    else if (inSection) out.push(raw);
  }
  return out;
}

const ITEM_RE = /^([ \t]*)(?:(\d+)[.)]|[A-Za-z][.)]|[-*+])[ \t]+(.*)$/;
const TAG_RE = /^(?:\*\*)?\[(agent|agent, owner judges|owner only[^\]]*)\]/;
const STEP_LINE_RE = /^- step (\d+) \[(agent|agent, owner judges|owner only)\]: (pass|fail|not done)(?: — .*)?$/;

/**
 * F3, F6: every top-level numbered item is a step, tagged or not (`tag` null),
 * and so is any list item that starts with a tag, at any indent and with any
 * marker (`n` NaN without a number). A list nested under a step starts at its
 * text, three columns or more past the outermost number, and is left alone
 * unless tagged.
 */
function listedSteps(section) {
  const items = section.map((l) => ITEM_RE.exec(l)).filter(Boolean);
  const outermost = Math.min(...items.filter((m) => m[2]).map((m) => m[1].length));
  const isStep = (m) => TAG_RE.test(m[3]) || (!!m[2] && m[1].length < outermost + 3);
  return items.filter(isStep).map((m) => ({ n: Number(m[2] ?? Number.NaN), tag: TAG_RE.exec(m[3])?.[1] ?? null }));
}

/**
 * §116 B10: the listed steps (`1. **[agent]** …`) and the result lines
 * (`- step 1 [agent]: pass`) of the current round's `## Live check`. A line
 * that starts `- step ` and is not in the exact form is a bad line.
 * @returns {{listed:{n:number,tag:string|null}[], lines:{n:number,tag:string,result:string}[], bad:string[]}}
 */
export function liveCheckSteps(text) {
  const section = currentLiveCheck(text);
  const listed = listedSteps(section);
  const lines = [];
  const bad = [];
  for (const raw of section) {
    if (!raw.startsWith('- step ')) continue;
    const m = STEP_LINE_RE.exec(raw.trimEnd());
    if (m) lines.push({ n: Number(m[1]), tag: m[2], result: m[3] });
    else bad.push(raw);
  }
  return { listed, lines, bad };
}

/** The steps a live check can be recorded on: each is a small predicate over the parsed steps. */
const STEP_CHECKS = [
  [(r) => r.listed.length > 0, 'no listed live-check step'],
  [(r) => r.listed.every((s) => s.tag !== null), 'a numbered step has no exact tag (`[agent]`, `[agent, owner judges]` or `[owner only …]`)'],
  [(r) => r.listed.every((s) => Number.isInteger(s.n)) && new Set(r.listed.map((s) => s.n)).size === r.listed.length, 'the steps do not each have their own number'],
  [(r) => r.bad.length === 0, 'a step line is not in the form `- step <n> [<tag>]: pass|fail|not done`'],
  [(r) => r.listed.every((s) => r.lines.filter((l) => l.n === s.n).length === 1), 'a listed step has no step line, or more than one'],
  [(r) => r.lines.every((l) => r.listed.some((s) => s.n === l.n)), 'a step line names a step that is not listed'],
  [(r) => r.listed.every((s) => r.lines.find((l) => l.n === s.n)?.tag === s.tag), 'a step line has a different tag than its listed step'],
  [(r) => r.listed.every((s) => s.tag === 'agent'), 'a step is judged or owner-only (a judged step needs the owner)'],
  [(r) => r.lines.every((l) => l.result === 'pass'), 'a step did not pass'],
];

/**
 * §116 B6.2, B6.3: may the coordinator record this live check? Only when the
 * result is `pass`, every listed step is `agent` with a matching step line that
 * passed, and (when `recheck` is given) the coordinator's own re-run names two
 * or more distinct listed steps.
 * @returns {{ok:boolean, reason?:string}}
 */
export function liveCheckEligible(text, { recheck = null } = {}) {
  const result = liveCheckResult(text);
  if (result !== 'pass') return { ok: false, reason: `the live-check result is ${result ?? 'missing'}, not pass` };
  const steps = liveCheckSteps(text);
  for (const [holds, reason] of STEP_CHECKS) if (!holds(steps)) return { ok: false, reason };
  if (recheck !== null) {
    const distinct = new Set(recheck);
    if (distinct.size < 2 || [...distinct].some((n) => !steps.listed.some((s) => s.n === n))) {
      return { ok: false, reason: 'the re-run must name two or more distinct listed steps' };
    }
  }
  return { ok: true };
}

// ---- B7: the Reviewed tier, as data ----------------------------------------------------

/**
 * REVIEW-POLICY.md's Reviewed row (the "Tiers" table), as data. A test reads
 * that row and fails when a backticked token of it is missing here. It only
 * ever reports Reviewed: there is no output that lowers a tier.
 * `paths` ending in `/**` are prefixes, others exact; `ruleTables` sit under
 * `src/data/`. The three content rules need the changed lines.
 */
export const REVIEWED = {
  paths: [
    'src/engine/saveGame.ts', 'src/ui/saveStorage.ts', 'src/engine/history.ts',
    'src/data/combatTable.ts', 'src/data/navalRamming.ts', 'src/data/navalBoarding.ts', 'src/data/units.ts', 'src/data/terrain.ts',
    'src/data/map.ts', 'docs/research/**', 'REVIEW-POLICY.md',
    '.claude/agents/**', '.codex/agents/**', '.claude/skills/**', '.claude/settings.json',
  ],
  /** Any change to these is Reviewed (it cannot tell loosening from tightening, so it fails safe). */
  anyChange: ['eslint.config.js'],
  /** `package.json` when a changed line holds this. */
  packageLine: '"lint"',
  /** An added line under `src/` holding this. */
  addedInSrc: 'eslint-disable',
  /** Backticked tokens of the policy row that a content rule above covers. */
  coveredTokens: ['eslint.config.js', 'package.json', 'lint', '--max-warnings', 'eslint-disable', 'src/'],
};

/**
 * §116 A9, A10: the level's own rules. A change to one of these is delivered as
 * under `supervised`; its tier does not change. `scripts` is everything
 * deliver.mjs, autonomy.mjs, check-intent.mjs and verify-run.mjs import, those
 * four, and spawn-intent.mjs, which delivery runs
 * (autonomy-own-rules.test.mjs derives the list from the imports and compares).
 */
export const OWN_RULES = {
  scripts: [
    'autonomy-io', 'autonomy-lib', 'autonomy', 'blockers-lib', 'branch-copy-io', 'branch-copy-lib',
    'check-intent', 'deliver-auto', 'deliver-batch-lib', 'deliver-cleanup', 'deliver-evidence', 'deliver-lib',
    'deliver-push', 'deliver', 'drain-lib', 'holder-lib', 'inbox-lib', 'intent-check-lib', 'live-approval',
    'main-story', 'main-sync-lib', 'main-sync', 'maintainers-io', 'maintainers-lib', 'mutant-io',
    'mutant-lib', 'push-branch-lib', 'queue-lib', 'scan-lib', 'session-io', 'session-lib', 'size-budget-lib',
    'stops-lib', 'update-branch-io', 'update-branch-lib', 'verify-record-lib', 'verify-run',
    'verify-record-io', 'spawn-intent',
  ].map((name) => `scripts/${name}.mjs`),
  files: ['maintainers.yml', 'intents/README.md', 'CLAUDE.md'],
  /** `package.json` when a changed line holds this: the `verify` script. */
  packageLine: '"verify":',
};

/** The level's own rule one change touches, or null. */
function ownRule({ path, lines = [] }) {
  if (OWN_RULES.scripts.includes(path) || OWN_RULES.files.includes(path)) return path;
  return path === 'package.json' && lines.some((l) => l.includes(OWN_RULES.packageLine)) ? 'the verify line of package.json' : null;
}

const globMatch = (glob, path) => (glob.endsWith('/**') ? path.startsWith(glob.slice(0, -2)) : path === glob);

/** Why one change is Reviewed, or null. `lines` keep their `+` or `-` sign. */
function reviewedReason({ path, lines = [] }) {
  if (REVIEWED.paths.some((g) => globMatch(g, path))) return `${path} is on a Reviewed path`;
  if (REVIEWED.anyChange.includes(path)) return `${path} changed (lint guardrails)`;
  if (path === 'package.json' && lines.some((l) => l.includes(REVIEWED.packageLine))) return 'package.json changed its lint script';
  if (path.startsWith('src/') && lines.some((l) => l.startsWith('+') && l.includes(REVIEWED.addedInSrc))) return `${path} adds an ${REVIEWED.addedInSrc} comment`;
  return null;
}

/**
 * §116 B7: is any changed path or line Reviewed? `changes` is
 * `[{ path, lines }]` (every changed path; `lines` the changed lines, signed).
 * `ownRules` names what of the level's own rules is changed (A9).
 * @returns {{reviewed:boolean, why:string[], ownRules:string[]}}
 */
export function tierOfPaths(changes) {
  const why = changes.map(reviewedReason).filter(Boolean);
  return { reviewed: why.length > 0, why, ownRules: changes.map(ownRule).filter(Boolean) };
}

/** Turns `git diff -U0` output into `[{ path, lines }]`, lines signed `+`/`-`, headers dropped. */
export function parseZeroContextDiff(text) {
  const out = [];
  let cur = null;
  for (const raw of text.split(/\r?\n/)) {
    const h = /^diff --git a\/.+ b\/(.+)$/.exec(raw);
    if (h) {
      cur = { path: h[1], lines: [] };
      out.push(cur);
    } else if (cur && /^[+-]/.test(raw) && !/^(\+\+\+|---) /.test(raw)) cur.lines.push(raw);
  }
  return out;
}

/** Merges every changed path (no lines) with the `-U0` content of the three watched paths. */
export function withPaths(paths, zeroChanges) {
  const byPath = new Map(zeroChanges.map((c) => [c.path, c.lines]));
  const seen = new Set(paths);
  return [...paths.map((path) => ({ path, lines: byPath.get(path) ?? [] })), ...zeroChanges.filter((c) => !seen.has(c.path))];
}

/**
 * §116 B6.4, B8.3: the tier is Automated or Attested by three agreeing
 * sources: the review header, `review_tier:` and the paths.
 * @returns {{ok:boolean, reason?:string}}
 */
export function tierCondition({ reviewHeader, metadata, tier }) {
  if (tier.ownRules?.length) return { ok: false, reason: `the change touches the level's own rules (${tier.ownRules.join(', ')}), so the level does not apply` };
  const t = reviewHeader?.tier;
  if (t !== 'automated' && t !== 'attested') return { ok: false, reason: `the review's tier is ${t ?? 'missing'}, not automated or attested` };
  if (metadata?.review_tier === 'reviewed') return { ok: false, reason: 'review_tier: reviewed is set in metadata.yml' };
  if (tier.reviewed) return { ok: false, reason: `the paths are Reviewed (${tier.why.join('; ')})` };
  return { ok: true };
}

/** The minute a stamp (`YYYY-MM-DDTHH:MMZ`) or an ISO time names, as ms, or NaN. */
const minuteOf = (iso) => Math.floor(Date.parse(String(iso).replace(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})Z$/, '$1:00Z')) / 60000);

/** The fields a maintainer's own words record: `by-auto` is never one of them. */
const NO_AUTO_FIELDS = ['intent_accepted', 'spec_accepted', 'plan_approved', 'auto_authorized'];

/**
 * §116 B2, B9: error strings (without the file prefix) for a malformed
 * `autonomy:` and for `by-auto` on a field that is not `live_checked:` or
 * `delivered:`.
 */
export function autonomyProblems({ metadata, people = null, evidence = null }) {
  const out = [];
  const level = parseAutonomy(metadata.autonomy, people);
  if (level.state === 'malformed') out.push(`autonomy ${level.reason}; got ${JSON.stringify(metadata.autonomy)}.`);
  for (const field of NO_AUTO_FIELDS) {
    const v = metadata[field];
    if (typeof v === 'string' && parseNamedStamp(v)?.by === 'auto') out.push(`${field}: \`by-auto\` is valid only on \`live_checked:\` and \`delivered:\`; got ${JSON.stringify(v)}.`);
  }
  const lc = parseNamedStamp(typeof metadata.live_checked === 'string' ? metadata.live_checked : '');
  if (lc?.by === 'auto') out.push(...autoLiveCheckProblems(metadata, level, lc, evidence));
  return out;
}

/**
 * §116 B6: may the coordinator record `live_checked:` by-auto? Only when the
 * level is `deliver` (set by `who`, when given), was set strictly before the
 * reviewed commit, the review's live check is all-agent and passed (with the
 * re-run of two or more distinct steps, when `recheck` is given), the verdict
 * is `attest`, and the tier is Automated or Attested by three sources.
 * `evidence` is `{ reviewText, reviewedAt, changes }`; null fails, as does
 * anything it lacks.
 * @returns {{ok:boolean, reason?:string}}
 */
export function liveCheckRecordable({ metadata, people = null, evidence, recheck = null, who = null }) {
  const no = (reason) => ({ ok: false, reason });
  const level = parseAutonomy(metadata?.autonomy, people);
  if (level.state !== 'deliver' || (who && level.who !== who)) return no(`autonomy is not deliver${who ? ` set by ${who}` : ''}`);
  if (!evidence?.reviewText) return no('there is no committed review.md to check against');
  if (!evidence.reviewedAt || Number.isNaN(minuteOf(evidence.reviewedAt))) return no("the review's reviewed-commit was not found");
  if (!(minuteOf(level.stamp) < minuteOf(evidence.reviewedAt))) return no(`the level was not set before the reviewed commit (${level.stamp} is not earlier than ${evidence.reviewedAt})`);
  const live = liveCheckEligible(evidence.reviewText, { recheck });
  if (!live.ok) return no(`the live check does not qualify: ${live.reason}`);
  const header = parseReviewHeader(evidence.reviewText);
  if (header.verdict !== 'attest') return no(`the verdict is ${header.verdict ?? 'missing'}, not attest`);
  const unread = diffReadProblem(header);
  if (unread) return no(unread);
  const tier = tierCondition({ reviewHeader: header, metadata, tier: tierOfPaths(evidence.changes ?? []) });
  return tier.ok ? { ok: true } : no(tier.reason);
}

/** F2: the level never covers a diff a maintainer has to read, so only `diff-read: not-needed` passes. */
function diffReadProblem(header) {
  const value = String(header?.['diff-read'] ?? '');
  return value.startsWith('not-needed') ? null : `the review's diff-read is ${value ? value.split(' ')[0] : 'missing'}, not not-needed`;
}

/** B9: a recorded by-auto `live_checked:` is re-checked by check:intent against the same rules. */
function autoLiveCheckProblems(metadata, level, lc, evidence) {
  const r = liveCheckRecordable({ metadata, evidence, who: lc.who });
  return r.ok ? [] : [`live_checked: a by-auto value is not allowed: ${r.reason}; got ${JSON.stringify(metadata.live_checked)}.`];
}

// ---- B8: when an intent may auto-deliver -----------------------------------------------

/**
 * The current round's `## Findings` lines that block an automatic delivery: one
 * holding `Needs decision:` or the word `CRITICAL`. Resolved findings count
 * too: a conservative reading that fails safe.
 */
export function openBlockingFindings(text) {
  const current = text.split(/^# Round \d+ \(history\)/m)[0];
  const out = [];
  let inSection = false;
  for (const raw of current.split(/\r?\n/)) {
    if (/^## /.test(raw)) inSection = /^## Findings\s*$/.test(raw);
    else if (inSection && (/Needs decision:/.test(raw) || /\bCRITICAL\b/.test(raw))) out.push(raw.trim());
  }
  return out;
}

const AUTO_MAX_ROUND = 3;

/** B8's conditions in order; each returns a reason when it is false, else null. */
const DELIVER_CHECKS = [
  ({ level }) => (level.state === 'deliver' ? null : 'autonomy is not deliver'),
  ({ reviewHeader }) => (reviewHeader?.verdict === 'attest' ? null : `the verdict is ${reviewHeader?.verdict ?? 'missing'}, not attest`),
  ({ reviewHeader }) => diffReadProblem(reviewHeader),
  // F14: without the line, delivery could not give the change its sampling slot (B12).
  ({ reviewHeader }) => (reviewHeader?.sampled ? null : 'the review has no sampled: line'),
  ({ reviewHeader, metadata, tier }) => {
    const t = tierCondition({ reviewHeader, metadata, tier });
    return t.ok ? null : t.reason;
  },
  ({ checkIntent }) => (checkIntent?.verdict === 'PASS' ? null : `check:intent is ${checkIntent?.verdict ?? 'missing'}, not PASS`),
  ({ reviewText }) => {
    const open = openBlockingFindings(reviewText ?? '');
    return open.length === 0 ? null : `a finding is open: ${open[0]}`;
  },
  ({ metadata }) => {
    const round = Number(metadata?.auto_round);
    if (Number.isFinite(round) && round > AUTO_MAX_ROUND) return `auto_round is ${round}, past ${AUTO_MAX_ROUND}`;
    const kind = stopKind(metadata?.auto_stopped);
    return kind === 'none' || kind === 'ready' ? null : `the run is stopped (${metadata.auto_stopped})`;
  },
  ({ reviewHeader, metadata }) => {
    if (reviewHeader?.['live-check'] === 'not-needed') return null;
    return typeof metadata?.live_checked === 'string' && metadata.live_checked !== '' ? null : 'a live check is owed and not recorded';
  },
];

/**
 * §116 B8: may `npm run deliver -- <id> --auto` merge this intent? All of: the
 * level is `deliver`; the verdict is `attest`; the tier is Automated or
 * Attested by three sources; `check:intent` is PASS; no blocking finding is
 * open; the run is within its rounds and not stopped; and the live check is not
 * needed or recorded. Returns at the first false one, with its reason.
 * @returns {{ok:boolean, reason?:string}}
 */
export function deliverEligible({ metadata, reviewHeader, reviewText, checkIntent, tier, people = null }) {
  const ctx = { metadata, reviewHeader, reviewText, checkIntent, tier, level: parseAutonomy(metadata?.autonomy, people) };
  for (const check of DELIVER_CHECKS) {
    const reason = check(ctx);
    if (reason !== null) return { ok: false, reason };
  }
  return { ok: true };
}

// ---- B9: the records the coordinator and the orchestrator write ---------------------------

const oneLine = (text) => String(text).replace(/\s+/g, ' ').replace(/"/g, "'").trim();

/**
 * The value of a by-auto `live_checked:` line (B9): the stamp and the person who
 * set the level, then the evidence in a comment. `level` is `parseAutonomy`'s
 * result, `me` the person whose coordinator ran it.
 */
export function byAutoLiveCheckedValue({ stamp, level, round, steps, recheck, me, message }) {
  const n = steps.listed.length;
  const levelText = `${level.stamp} ${level.by === 'agent' ? 'by-agent ' : ''}${level.who}`;
  return `${stamp} by-auto ${level.who}    # autonomy: deliver (${levelText}); r${round} live check ${n}/${n} agent pass, re-check matched (steps ${[...recheck].sort((a, b) => a - b).join(', ')}); run: ${me} "${oneLine(message)}"`;
}

/** A3: empties a `by-auto` `live_checked:` line, so a maintainer approves the live check instead; a person's value stays. */
export const emptyAutoLiveCheck = (text) => text.replace(/^live_checked:[ \t]*[^#\r\n]*?[ \t]by-auto[ \t][^\r\n]*/m, 'live_checked:');

/** A3: is `live_checked:` a `by-auto` record whose level is no longer `deliver`? A person's approval replaces it. */
export const staleAutoLiveCheck = (metadata) => parseNamedStamp(String(metadata?.live_checked ?? ''))?.by === 'auto' && parseAutonomy(metadata.autonomy).state !== 'deliver';

/** The value `lower` writes (B5, B17): `supervised` and why, with the level it replaces. */
export function loweredValue({ by, reason, was }) {
  return `supervised    # lowered by ${by}: ${oneLine(reason).replace(/#/g, '')}, was ${was}`;
}

const AUTONOMY_USAGE = `usage: npm run autonomy -- check <id> live-check --recheck <n,m>
       npm run autonomy -- check <id> deliver
       npm run autonomy -- record-live-check <id> --recheck <n,m> --run "<auto <id> | drain>" [--trailer <line>]...
       npm run autonomy -- lower <id> --reason "<reason>"`;

const FLAGS = {
  '--recheck': (out, v) => { out.recheck = v.split(',').map(Number); },
  // F13: Git Bash rewrites an argument that starts with `/`, so the words come without it and it is added here.
  '--run': (out, v) => { out.run = `/${v.replace(/^\//, '')}`; },
  '--reason': (out, v) => { out.reason = v; },
  '--trailer': (out, v) => { out.trailers.push(v); },
};

/** The one thing each command still needs, as [missing?, message]. */
const NEEDS = [
  (o) => o.recheck?.some((n) => !Number.isInteger(n) || n < 1) && '--recheck is a comma list of step numbers',
  (o) => o.cmd === 'record-live-check' && (!o.recheck || !o.run) && 'record-live-check needs --recheck and --run',
  (o) => o.run && !/^\/(auto|drain)(\s|$)/.test(o.run) && `--run is the run's message without its slash ("auto <id>" or "drain"), not ${JSON.stringify(o.run)}`,
  (o) => o.cmd === 'lower' && !o.reason && 'lower needs --reason',
  (o) => o.cmd === 'check' && o.what === 'live-check' && !o.recheck && 'check live-check needs --recheck',
];

/**
 * Reads the command line of `npm run autonomy`. Returns
 * `{ cmd, id, what?, recheck?, run?, reason?, trailers }` or `{ error }`.
 */
export function parseAutonomyArgs(argv) {
  const [cmd, id, ...rest] = argv;
  const bad = (why) => ({ error: `${why}\n${AUTONOMY_USAGE}` });
  if (!['check', 'record-live-check', 'lower'].includes(cmd)) return bad(`unknown command ${JSON.stringify(cmd)}`);
  if (!/^\d+$/.test(id ?? '')) return bad('an intent id is required');
  const out = { cmd, id: String(Number(id)), trailers: [] };
  if (cmd === 'check') {
    out.what = rest.shift();
    if (!['live-check', 'deliver'].includes(out.what)) return bad('check needs live-check or deliver');
  }
  for (let i = 0; i < rest.length; i += 2) {
    const set = FLAGS[rest[i]];
    if (!set) return bad(`unknown flag ${rest[i]}`);
    if (rest[i + 1] === undefined) return bad(`${rest[i]} needs a value`);
    set(out, rest[i + 1]);
  }
  const problem = NEEDS.map((f) => f(out)).find(Boolean);
  return problem ? bad(problem) : out;
}
