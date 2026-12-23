// §125: the four DORA metrics (deployment frequency, lead time for changes,
// change failure rate, time to restore) from the project's own records.
// Pure: it takes plain commit, intent and draft-time records and returns
// numbers; `dora-io.mjs` reads the git records, `dora-format.mjs` prints.
//
// A commit is `{hash, parents, authorTime, commitTime, subject}` (times are
// ISO strings with any offset; everything below is turned into UTC).
import { foundProblem, foundTime, parseGate } from './intent-check-lib.mjs';
import { updateSubjectRe } from './update-branch-lib.mjs';

const HOUR = 3600000;
const DAY = 24 * HOUR;

// I4 (spec): subjects are anchored, and all parents are read, so a delivery that
// sits on the second parent of a `Merge origin/main into main` still counts,
// while that merge itself (it names a § but is not a delivery) and §123's
// update merges do not match.
export const DELIVERY_RE = /^Merge §(\d+):/;
export const ORIGIN_MERGE_RE = /^Merge origin\/main into main \(/;
export const UPDATE_RE = updateSubjectRe();
const REVERT_RE = /^Revert\b/;

// Deliveries before this were merged by hand: `f19bb2b` (§46) added
// `scripts/ship.mjs` (`npm run ship`, later `deliver`) on 2026-10-22T13:09+02:00.
export const SCRIPTED_SINCE = '2026-10-22T11:09Z';
// G1 a (spec B12): a delivery less than 28 days old at the scan's instant `now`, F2 a (1), is recent.
export const RECENT_DAYS = 28;

const ms = (iso) => Date.parse(iso);
const iso = (t) => new Date(t).toISOString();
const utcDate = (t) => iso(t).slice(0, 10);
const dayStart = (date) => ms(`${date}T00:00:00Z`);
const gateTime = (g) => ms(`${g.date}T${g.time}:00Z`);
const num = (v) => Number(String(v ?? '').replace(/\D/g, ''));

/** Commits `Merge origin/main into main (…)` and `§<id>: update from main (…)`, which are never deliveries. */
export function notCounted(commits) {
  return {
    mergeOriginMain: commits.filter((c) => ORIGIN_MERGE_RE.test(c.subject)).length,
    updateMerges: commits.filter((c) => UPDATE_RE.test(c.subject)).length,
  };
}

/**
 * B1, B2: one deployment per delivery commit. A commit is a delivery when its
 * subject is `Merge §<id>:` (either parent line), or when an intent's `merged:`
 * (a 7-character prefix) names it. B2 / I1: the time is the intent's
 * `delivered:` stamp when it has one and has a single delivery commit
 * (`timeSource: 'delivered'`), else the committer time (`'merge'`).
 */
export function deployments({ commits, intents }) {
  const found = new Map();
  for (const c of commits) {
    const m = DELIVERY_RE.exec(c.subject);
    if (m) found.set(c.hash, { id: m[1], hash: c.hash, commit: c, viaSubject: true });
  }
  for (const i of intents) {
    if (!i.merged || String(i.merged).length < 7) continue;
    const c = commits.find((x) => x.hash.startsWith(i.merged));
    if (c && !found.has(c.hash)) found.set(c.hash, { id: String(i.id), hash: c.hash, commit: c, viaSubject: false });
  }
  const perId = {};
  for (const d of found.values()) perId[d.id] = (perId[d.id] ?? 0) + 1;
  const byId = new Map(intents.map((i) => [String(i.id), i]));
  const out = [];
  for (const d of found.values()) {
    const intent = byId.get(d.id) ?? null;
    const g = intent ? parseGate(intent.delivered) : { state: 'empty' };
    const stamped = g.state === 'recorded' && g.time && perId[d.id] === 1;
    out.push({
      id: d.id,
      hash: d.hash,
      commit: d.commit,
      viaSubject: d.viaSubject,
      intent,
      time: stamped ? gateTime(g) : ms(d.commit.commitTime),
      timeSource: stamped ? 'delivered' : 'merge',
    });
  }
  return out.sort((a, b) => a.time - b.time);
}

/** B4: the non-merge commits reachable from `parents[1]` and not from `parents[0]`; none for a non-merge. */
export function ownCommits(byHash, merge) {
  if (!merge || merge.parents.length < 2) return [];
  const reach = (start) => {
    const seen = new Set();
    const stack = [start];
    while (stack.length) {
      const c = byHash.get(stack.pop());
      if (!c || seen.has(c.hash)) continue;
      seen.add(c.hash);
      stack.push(...c.parents);
    }
    return seen;
  };
  const main = reach(merge.parents[0]);
  return [...reach(merge.parents[1])].filter((h) => !main.has(h)).map((h) => byHash.get(h)).filter((c) => c.parents.length < 2);
}

/** B13: the scan's window, `from` no earlier than the first deployment. */
export function doraWindow({ since, now, deployments: deps }) {
  const sinceMs = dayStart(since);
  const first = deps.length ? Math.max(sinceMs, dayStart(utcDate(deps[0].time))) : sinceMs;
  const weeks = Math.max(1, (now.getTime() - first) / (7 * DAY));
  return { from: utcDate(first), to: utcDate(now.getTime()), fromMs: first, nowMs: now.getTime(), weeks, clamped: first > sinceMs, since };
}

/** B3: count, per week and per UTC month. */
export function frequency(deps, window) {
  const byMonth = {};
  for (const d of deps) {
    const month = utcDate(d.time).slice(0, 7);
    byMonth[month] = (byMonth[month] ?? 0) + 1;
  }
  return { count: deps.length, perWeek: Number((deps.length / window.weeks).toFixed(2)), byMonth };
}

const quantile = (sorted, q) => {
  const p = (sorted.length - 1) * q;
  const lo = Math.floor(p);
  return sorted[lo] + (sorted[Math.min(lo + 1, sorted.length - 1)] - sorted[lo]) * (p - lo);
};

/** A group of durations: `entries` is `[{id, value}]`; values stay in the JSON whatever B11 hides in the text. */
export function group(entries, noData = 0) {
  const values = entries.map((e) => e.value).sort((a, b) => a - b);
  const longest = entries.reduce((m, e) => (!m || e.value > m.value ? e : m), null);
  return {
    n: values.length,
    noData,
    values,
    median: values.length ? quantile(values, 0.5) : null,
    p25: values.length ? quantile(values, 0.25) : null,
    p75: values.length ? quantile(values, 0.75) : null,
    longest: longest ? { id: longest.id, value: longest.value } : null,
  };
}

/** B4, B5 for one deployment. I5: the lead time starts at the branch's oldest own commit's author time (it survives a rebase). */
function leadOf(d, byHash) {
  const own = ownCommits(byHash, d.commit);
  const lead = { commit: null, accepted: null, acceptedNegative: null };
  if (own.length) {
    const h = (d.time - Math.min(...own.map((c) => ms(c.authorTime)))) / HOUR;
    if (h >= 0) lead.commit = h;
  }
  const g = d.intent ? parseGate(d.intent.gates?.intent_accepted) : { state: 'empty' };
  // F2 a (3): a negative accepted lead time is no data, like the commit one.
  if (g.state === 'recorded' && g.time) {
    const stamped = (d.time - gateTime(g)) / HOUR;
    if (stamped >= 0) lead.accepted = { stamped };
    else lead.acceptedNegative = 'stamped';
  } else if (g.state === 'recorded') {
    const days = Math.round((dayStart(utcDate(d.time)) - dayStart(g.date)) / DAY);
    if (days >= 0) lead.accepted = { days };
    else lead.acceptedNegative = 'days';
  }
  return lead;
}

/** B6: the deployment of the § that a follow-up or revert, charged at `at`, names: its last delivery before `at`. */
function chargedTo(deps, id, at) {
  const mine = deps.filter((d) => d.id === String(id));
  const before = mine.filter((d) => d.time < at);
  // Interpretation: with no delivery before `at` (odd records), charge the § anyway, at its last one.
  return (before.length ? before : mine).at(-1) ?? null;
}

/**
 * B6, B7: which deployments failed. A target is each fix's `follows_up:` (charged
 * at the fix's first deployment, or `now` if it is not delivered) and each
 * `Revert` commit's first `§<id>` (charged at its commit time). I2/I3: a sampled
 * read that found something, and a red verify, are not failures (`sampleResult`
 * is never read). Returns a Map of failed deployment hash to `{followUps, reverts}`.
 */
export function failures({ deps, intents, commits, nowMs }) {
  const failed = new Map();
  const charge = (d, key) => {
    if (!d) return;
    const f = failed.get(d.hash) ?? { followUps: 0, reverts: 0 };
    f[key] += 1;
    failed.set(d.hash, f);
  };
  for (const i of intents) {
    if (i.type !== 'fix' || !i.followsUp) continue;
    const own = deps.find((d) => d.id === String(i.id));
    charge(chargedTo(deps, num(i.followsUp), own ? own.time : nowMs), 'followUps');
  }
  for (const c of commits) {
    const m = REVERT_RE.test(c.subject) ? /§\s?(\d+)/.exec(c.subject) : null;
    if (m) charge(chargedTo(deps, m[1], ms(c.commitTime)), 'reverts');
  }
  return failed;
}

/**
 * B8: time to restore for a fix, at its deployment. From `found:` when valid (a
 * date-only value counts as 00:00Z, flagged), else from the draft time, a proxy.
 * I7: with no draft time, or a negative duration, the fix is "no data" in its group.
 */
function restoreOf(d, drafted) {
  const i = d.intent;
  const f = foundProblem(i.found, 'fix') === null && typeof i.found === 'string' ? i.found : null;
  const from = f ? foundTime(f) : drafted[i.dir] ? ms(drafted[i.dir]) : null;
  const hours = from === null ? null : (d.time - from) / HOUR;
  return { group: f ? 'found' : 'proxy', dateOnly: Boolean(f && f.length === 10), hours: hours !== null && hours >= 0 ? hours : null };
}

// B14: a delivery is `game` when its diff touches the game and its servers.
const AREA_PATHS = ['src/', 'server/', 'unity/', 'public/'];
const AREA_FILES = ['index.html', 'map-editor.html', 'vite.config.ts'];
export const areaOf = (files) => (files.some((f) => AREA_PATHS.some((p) => f.startsWith(p)) || AREA_FILES.includes(f)) ? 'game' : 'tooling');
export const tierOf = (intent) => intent?.review?.tier ?? 'no review';

/** Everything the metrics need to know about one deployment, computed once. */
function describe(d, ctx, firstOfFix) {
  const fail = ctx.failed.get(d.hash) ?? null;
  const fix = d.intent?.type === 'fix' && firstOfFix;
  return {
    id: d.id,
    hash: d.hash,
    time: d.time,
    timeSource: d.timeSource,
    viaSubject: d.viaSubject,
    area: areaOf(ctx.filesOf[d.hash] ?? []),
    tier: tierOf(d.intent),
    lead: leadOf(d, ctx.byHash),
    fail,
    fix,
    noCause: Boolean(fix && !d.intent.followsUp),
    restore: fix ? restoreOf(d, ctx.drafted) : null,
  };
}

/** The four metrics for one set of described deployments (the total, one area, one tier). */
function metricsFor(set, window) {
  const lead = (pick) => set.map((x) => ({ id: x.id, v: pick(x) })).filter((e) => e.v != null).map((e) => ({ id: e.id, value: e.v }));
  const accepted = (kind) => lead((x) => x.lead.accepted?.[kind]);
  const restores = set.filter((x) => x.restore);
  const rest = (g) => {
    const mine = restores.filter((x) => x.restore.group === g);
    return {
      ...group(mine.filter((x) => x.restore.hours !== null).map((x) => ({ id: x.id, value: x.restore.hours })), mine.filter((x) => x.restore.hours === null).length),
      dateOnly: mine.filter((x) => x.restore.dateOnly && x.restore.hours !== null).length,
    };
  };
  const failed = set.filter((x) => x.fail);
  return {
    frequency: frequency(set, window),
    leadTime: {
      commit: group(lead((x) => x.lead.commit), set.filter((x) => x.lead.commit == null).length),
      acceptedStamped: group(accepted('stamped'), set.filter((x) => x.lead.acceptedNegative === 'stamped').length),
      acceptedDateOnly: group(accepted('days'), set.filter((x) => x.lead.acceptedNegative === 'days').length),
    },
    changeFailure: {
      failed: failed.length,
      of: set.length,
      followUps: failed.reduce((s, x) => s + x.fail.followUps, 0),
      reverts: failed.reduce((s, x) => s + x.fail.reverts, 0),
      noCause: set.filter((x) => x.noCause).length,
    },
    restore: { found: rest('found'), proxy: rest('proxy') },
  };
}

/** B12: the limits that apply to this window, with their counts (those with 0 are absent). */
function limitsFor(set, window, restoreCount) {
  const first = set.find((x) => x.viaSubject) ?? set[0];
  const all = [
    ['noDelivered', set.filter((x) => x.timeSource === 'merge').length, 'deliveries with no delivered: stamp are timed at the merge commit, a few minutes before the push'],
    ['byHand', set.filter((x) => x.time < ms(SCRIPTED_SINCE)).length, 'deliveries before deliver existed were merged by hand; whether and when they were pushed is not recorded'],
    ['clamped', window.clamped && first ? 1 : 0, `the window starts at the first Merge § (§${first?.id}, ${first ? utcDate(first.time) : ''}), later than --since ${window.since}; earlier deliveries are not counted`],
    ['dateOnlyGates', set.filter((x) => x.lead.accepted?.days != null).length, 'date-only intent_accepted gates give whole days only'],
    ['noFound', restoreCount.proxy, 'fixes without found: are timed from drafting, which misses the time between finding and drafting'],
    ['recent', set.filter((x) => window.nowMs - x.time < RECENT_DAYS * DAY).length, `recent deliveries (less than ${RECENT_DAYS} days old) have had less time to show a failure`],
  ];
  return all.filter(([, count]) => count > 0).map(([key, count, text]) => ({ key, count, text }));
}

/** The whole report: totals, per-area and per-tier splits, limits. Plain data, hours and ISO UTC times. */
export function computeDora({ commits, filesOf = {}, drafted = {}, intents, since, now }) {
  const byHash = new Map(commits.map((c) => [c.hash, c]));
  const all = deployments({ commits, intents });
  const window = doraWindow({ since, now, deployments: all });
  const deps = all.filter((d) => d.time >= window.fromMs && d.time <= window.nowMs);
  const failed = failures({ deps: all, intents, commits, nowMs: window.nowMs });
  const ctx = { byHash, filesOf, drafted, failed };
  const seenFix = new Set();
  const set = deps.map((d) => {
    const first = !seenFix.has(d.id);
    seenFix.add(d.id);
    return describe(d, ctx, first);
  });
  const split = (key) => {
    const out = {};
    for (const v of new Set(set.map((x) => x[key]))) out[v] = metricsFor(set.filter((x) => x[key] === v), window);
    return out;
  };
  const total = metricsFor(set, window);
  return {
    window: { from: window.from, to: window.to, weeks: Number(window.weeks.toFixed(2)) },
    deployments: set.map((x) => ({ id: x.id, hash: x.hash, time: iso(x.time), timeSource: x.timeSource, area: x.area, tier: x.tier })),
    ...total,
    byArea: split('area'),
    byTier: split('tier'),
    limits: limitsFor(set, window, { proxy: total.restore.proxy.n + total.restore.proxy.noData }),
    notCounted: notCounted(commits),
  };
}
