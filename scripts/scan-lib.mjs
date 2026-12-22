// Pure logic behind the metadata checks of `npm run sdlc:scan` (§31). Kept
// free of git/fs calls so it can be unit-tested; see scan-lib.test.mjs. The
// git lookup is injected as `isCommit`.
import { deliveredProblem, diffReadNeeded, foundProblem, GATE_FIELDS, holderProblem, parseGate, parseReviewHeader } from './intent-check-lib.mjs';
import { countUpdateMerges, updateSubjectRe } from './update-branch-lib.mjs';

/** §123 B18: `{ total, byId }` of the `§<id>: update from main (` merges among `subjects`: counted apart, never as changes or rework. */
export const updateMergeCounts = (subjects) => countUpdateMerges(subjects);

/**
 * The main-history entries (`{ subject }`) that count as changes: not a plan-only
 * commit, and never an update merge from main (§123 B18; a first-parent log does not
 * hold one, so this is the guard that keeps a future rework count honest).
 */
export const outcomeChanges = (log) => log.filter((c) => !/^Plan[:\s]/i.test(c.subject) && !updateSubjectRe().test(c.subject));

// Anything else never reaches git: a value starting with `-` would be read as an option.
const HASH_RE = /^[0-9a-f]{7,40}$/;

/**
 * Bad values in intents' metadata.yml: a `merged:` that is not a hash or does
 * not resolve to a commit, and any malformed gate value.
 *
 * @param {{id:unknown, merged:string|null, gates:Record<string,unknown>}[]} intents
 * @param {(hash:string) => boolean} isCommit
 * @returns {{id:unknown, field:string, value:unknown, why:string}[]}
 */
export function metadataProblems(intents, isCommit, people = null) {
  const problems = [];
  for (const i of intents) {
    if (i.merged) {
      if (!HASH_RE.test(i.merged)) problems.push({ id: i.id, field: 'merged', value: i.merged, why: 'not a commit hash' });
      else if (!isCommit(i.merged)) problems.push({ id: i.id, field: 'merged', value: i.merged, why: 'does not resolve to a commit' });
    }
    for (const field of GATE_FIELDS) {
      if (parseGate(i.gates[field], people).state === 'malformed') {
        problems.push({ id: i.id, field, value: i.gates[field], why: 'not empty, a date (plus "by-agent"), or a UTC stamp naming a listed <handle>@<computer>' });
      }
    }
    const h = holderProblem(i.holder, people);
    if (h) problems.push({ id: i.id, field: 'holder', value: i.holder, why: h });
    const d = deliveredProblem(i.delivered, people, { autonomy: i.autonomy });
    if (d) problems.push({ id: i.id, field: 'delivered', value: i.delivered, why: d });
    const f = foundProblem(i.found, i.type);
    if (f) problems.push({ id: i.id, field: 'found', value: i.found, why: f });
  }
  return problems;
}

/** Per gate field, how many recorded values the owner typed and how many an agent did. */
export function gateShares(intents) {
  const out = {};
  for (const field of GATE_FIELDS) {
    out[field] = { owner: 0, agent: 0, auto: 0 };
    for (const i of intents) {
      const g = parseGate(i.gates[field]);
      if (g.state === 'recorded') out[field][g.by] += 1;
    }
  }
  return out;
}

// Which skill is allowed to have written each artefact (§44): a stamp names
// the skill, so a spec only counts as skill-made when /spec stamped it.
const ARTEFACT_SKILL = { 'spec.md': 'heraklios/spec', 'plan.md': 'heraklios/build-plan' };

/**
 * Per artefact (spec.md, plan.md): how many files the step's skill made
 * (stamp name matches the file), how many are hand-made under another stamp,
 * and how many are unstamped. An intent without the file is counted nowhere.
 * The stamp is `name@version`, as sdlc-scan.mjs reads it; any version counts.
 *
 * @param {{stamps:Record<string,string|null>}[]} intents
 * @returns {Record<string,{skill:number, hand:number, unstamped:number}>}
 */
export function artefactOrigins(intents) {
  const out = {};
  for (const [file, skill] of Object.entries(ARTEFACT_SKILL)) {
    out[file] = { skill: 0, hand: 0, unstamped: 0 };
    for (const i of intents) {
      if (!(file in i.stamps)) continue;
      const stamp = i.stamps[file];
      if (!stamp) out[file].unstamped += 1;
      else if (stamp.split('@')[0] === skill) out[file].skill += 1;
      else out[file].hand += 1;
    }
  }
  return out;
}

/**
 * Quality per review tier (REVIEW-POLICY.md "Against rubber-stamping").
 * Only merged changes inside the window count. A follow-up is a fix intent
 * whose `follows_up:` names the intent whose change caused the defect; it
 * counts against the tier that change was reviewed at. A revert counts
 * against the tier of the § its subject names.
 *
 * @param {{intents: {id:unknown, type:unknown, followsUp:string|null, review:{tier:string|null}|null}[],
 *          reverts: {subject:string}[], mergedInWindow: (intent:object) => boolean}} input
 * @returns {Record<string, {changes:number, followUps:number, reverts:number}>}
 */
export function qualityByTier({ intents, reverts, mergedInWindow }, runKind = null) {
  const tierOf = new Map(intents.filter((i) => i.review?.tier && mergedInWindow(i)).map((i) => [String(i.id), i.review.tier]));
  // runKind narrows the counts to the changes of one run kind (spec §50 B14);
  // a follow-up or revert goes to the run kind of the change it names.
  const runOfId = new Map(intents.map((i) => [String(i.id), runOf(i.review)]));
  const keep = (id) => runKind === null || runOfId.get(id) === runKind;
  const perTier = {};
  const bump = (tier, key) => {
    perTier[tier] ??= { changes: 0, followUps: 0, reverts: 0 };
    perTier[tier][key] += 1;
  };
  for (const [id, tier] of tierOf) if (keep(id)) bump(tier, 'changes');
  for (const i of intents.filter((x) => x.type === 'fix' && x.followsUp)) {
    if (tierOf.has(i.followsUp) && keep(i.followsUp)) bump(tierOf.get(i.followsUp), 'followUps');
  }
  // §116 B18: an undo empties `merged:`, so the reverted auto-delivered change is not in `tierOf`; its subject
  // says `(auto-delivered`, and it counts against its review's tier under that run kind.
  const reviewTier = new Map(intents.map((i) => [String(i.id), i.review?.tier ?? i.revertedTier]).filter(([, tier]) => tier));
  for (const c of reverts) {
    const id = /§\s?(\d+)/.exec(c.subject)?.[1];
    if (id && /\(auto-delivered/.test(c.subject)) {
      if (reviewTier.has(id) && (runKind === null || runKind === 'auto-delivered')) bump(reviewTier.get(id), 'reverts');
    } else if (id && tierOf.has(id) && keep(id)) bump(tierOf.get(id), 'reverts');
  }
  return perTier;
}

/**
 * The run kind a review records in its `run:` header line (REVIEW-POLICY.md →
 * "The report"). A review with no `run:` line predates auto mode, and any
 * value but `auto` is manual, so old reviews stay in the manual bucket.
 * §116: a change whose `delivered:` is `by-auto` is its own kind,
 * `auto-delivered`, whatever its `run:` says.
 */
export function runOf(review) {
  if (review?.deliveredBy === 'auto') return 'auto-delivered';
  return review?.run === 'auto' ? 'auto' : 'manual';
}

/** Per run kind, the same per-tier counts as qualityByTier (spec §50 B14). */
export function qualityByRun(input) {
  return { auto: qualityByTier(input, 'auto'), 'auto-delivered': qualityByTier(input, 'auto-delivered'), manual: qualityByTier(input, 'manual') };
}

/** Sampling rate per run kind: every Nth approved change (attested or reviewed) gets a full diff read after merge (REVIEW-POLICY.md → "Sampling"; §104 B8). */
export const SAMPLE_EVERY = { auto: 3, manual: 5, 'auto-delivered': 2 }; // §116 B12: every second auto-delivered change

/**
 * Is the next approved change of this run kind the one to sample? Counts the
 * `attest` and `escalate` reviews already recorded for that run kind (§104 B8:
 * both tiers; an escalate is a Reviewed change the owner approved from the
 * report), separately from the other kind. A review with `diffRead ===
 * 'needed'` is skipped: the owner already read that diff before merging.
 * `excludeId` leaves out the intent under review, whose earlier rounds must
 * not count as another change.
 *
 * @param {{reviews: {id?:unknown, verdict:string|null, run?:string|null, diffRead?:string|null, deliveredBy?:string|null}[], run:'auto'|'manual'|'auto-delivered', excludeId?:unknown}} input
 * @returns {{nth:number, due:boolean, every:number}}
 */
export function sampleDue({ reviews, run, excludeId = null }) {
  const every = SAMPLE_EVERY[run];
  if (!every) throw new Error(`unknown run kind "${run}"`);
  const prior = reviews.filter(
    (r) =>
      (r.verdict === 'attest' || r.verdict === 'escalate') &&
      r.diffRead !== 'needed' &&
      runOf(r) === run &&
      (excludeId === null || String(r.id) !== String(excludeId)),
  ).length;
  const nth = prior + 1;
  return { nth, due: nth % every === 0, every };
}

/**
 * The review fields the scan reads from a review.md. `run` comes only from
 * the header (parseReviewHeader) and only when it is exactly `auto` or
 * `manual`: a review that copied the template line `run: auto | manual`
 * literally is neither, so it reads as null and counts as manual (runOf).
 */
export function parseReviewFields(text) {
  const field = (k) => new RegExp(`^${k}:\\s*(\\S+)`, 'm').exec(text)?.[1] ?? null;
  const header = parseReviewHeader(text);
  const run = header.run;
  // §104: `diff-read:` and `sample-result:` come from the header only, like `run`.
  const diffRead = diffReadNeeded(header) ? 'needed' : header['diff-read'] === 'not-needed' ? 'not-needed' : null;
  const sample = header['sample-result'] ?? '';
  const sampleResult = sample === 'clean' ? 'clean' : /^found\b/.test(sample) ? 'found' : null;
  return {
    verdict: field('verdict'),
    tier: field('tier'),
    round: field('round'),
    sampled: field('sampled'),
    run: run === 'auto' || run === 'manual' ? run : null,
    diffRead,
    sampleResult,
  };
}

/** §104 B9: how many sampled reads are recorded, and how many were clean or found something. */
export function sampledReads(reviews) {
  const sampled = reviews.filter((r) => r.sampleResult === 'clean' || r.sampleResult === 'found');
  return {
    sampled: sampled.length,
    clean: sampled.filter((r) => r.sampleResult === 'clean').length,
    found: sampled.filter((r) => r.sampleResult === 'found').length,
  };
}

/** §116 G5: reviews marked `sampled: yes` with no `sample-result:` yet, the backlog from before the owed-read rule. */
export const unrecordedReads = (reviews) => reviews.filter((r) => r.sampled === 'yes' && r.sampleResult === null).length;

/** §116 B12: how many `delivered:` values the owner wrote and how many were written by auto. */
export function deliveredShares(intents) {
  const out = { owner: 0, auto: 0 };
  for (const i of intents) {
    const g = parseGate(i.delivered);
    if (g.state === 'recorded' && (g.by === 'owner' || g.by === 'auto')) out[g.by] += 1;
  }
  return out;
}

/**
 * §113 B10: the reviews on the working tree and on origin/main (as last
 * fetched), once per intent id. The working tree's copy wins a duplicate: it
 * is the same review (after a fast-forward) or the newer one.
 */
export function unionReviews(local, remote) {
  const have = new Set(local.map((r) => String(r.id)));
  return [...local, ...remote.filter((r) => !have.has(String(r.id)))];
}

const SAMPLE_USAGE = 'usage: sdlc:scan -- --sample-due <auto|manual|auto-delivered> [--exclude <id>]';

/**
 * `npm run sdlc:scan -- --sample-due <auto|manual|auto-delivered> [--exclude <id>]`: null when
 * the flag is absent (the normal scan runs), else what to print and the exit
 * code. A missing or unknown value is a usage error (exit 2), never the full
 * report with exit 0.
 *
 * @returns {null|{exit:number, stdout?:string, stderr?:string}}
 */
export function sampleDueCommand(args, intents, remoteReviews = null) {
  const at = args.indexOf('--sample-due');
  if (at < 0) return null;
  const run = args[at + 1];
  if (!Object.keys(SAMPLE_EVERY).includes(run)) return { exit: 2, stderr: SAMPLE_USAGE };
  const ex = args.indexOf('--exclude');
  const excludeId = ex >= 0 ? args[ex + 1] : null;
  if (ex >= 0 && (excludeId === undefined || excludeId.startsWith('--'))) return { exit: 2, stderr: SAMPLE_USAGE };
  const local = intents.filter((i) => i.review).map((i) => ({ id: i.id, ...i.review }));
  const reviews = remoteReviews === null ? local : unionReviews(local, remoteReviews);
  const s = sampleDue({ reviews, run, excludeId });
  const counted = remoteReviews === null ? '' : ' (counted with origin/main as last fetched)';
  return { exit: 0, stdout: `sample-due ${run}: nth approved ${run} change = ${s.nth}, every ${s.every}, sampled: ${s.due ? 'yes' : 'no'}${counted}` };
}
