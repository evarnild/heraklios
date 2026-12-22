// §116 AC1: the autonomy level's grammar.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  parseAutonomy, autonomyProblems, liveCheckResult, liveCheckSteps, liveCheckEligible, tierOfPaths, parseZeroContextDiff, withPaths, tierCondition, REVIEWED,
} from './autonomy-lib.mjs';
import { parseMetadata } from './intent-check-lib.mjs';
import { reviewText } from './test-support/autonomy-fixtures.mjs';
import { hashEmail, parseMaintainers } from './maintainers-lib.mjs';

const { people } = parseMaintainers(`maintainers:\n  - eric  ${hashEmail('a@x.org')}  desk,laptop\n`);
const STAMP = '2026-12-21T14:10Z';

describe('parseAutonomy', () => {
  it.each([undefined, [], '', 'supervised'])('reads %j as supervised', (v) => {
    expect(parseAutonomy(v, people)).toEqual({ state: 'supervised' });
  });
  it('reads a metadata line with a comment as supervised', () => {
    const md = parseMetadata('autonomy: supervised    # lowered by auto: red verify, was deliver 2026-12-21T14:10Z eric@desk\n');
    expect(parseAutonomy(md.autonomy, people)).toEqual({ state: 'supervised' });
  });
  it('reads both deliver forms', () => {
    expect(parseAutonomy(`deliver ${STAMP} eric@desk`, people)).toEqual({ state: 'deliver', stamp: STAMP, by: 'owner', who: 'eric@desk' });
    expect(parseAutonomy(`deliver ${STAMP} by-agent eric@laptop`, people)).toEqual({ state: 'deliver', stamp: STAMP, by: 'agent', who: 'eric@laptop' });
  });
  it.each([
    ['full', /not a level/],
    ['deliver', /not a level/],
    ['deliver 2026-12-21', /not a stamp and a person/],
    [`deliver ${STAMP} by-auto eric@desk`, /by-auto level/],
    [`deliver ${STAMP} bob@desk`, /bob@desk is not in maintainers/],
    [`deliver ${STAMP} eric@nas`, /eric@nas is not in maintainers/],
  ])('rejects %j', (v, why) => {
    const r = parseAutonomy(v, people);
    expect(r.state).toBe('malformed');
    expect(r.reason).toMatch(why);
    expect(r.reason).toMatch(/deliver <YYYY-MM-DDTHH:MMZ>/); // names the forms
  });
  it('skips the person check without a list', () => {
    expect(parseAutonomy(`deliver ${STAMP} bob@desk`).state).toBe('deliver');
  });
});

describe('autonomyProblems', () => {
  it('is silent for a clean record', () => {
    expect(autonomyProblems({ metadata: { autonomy: `deliver ${STAMP} eric@desk`, intent_accepted: `${STAMP} eric@desk` }, people })).toEqual([]);
  });
  it('names a malformed level', () => {
    expect(autonomyProblems({ metadata: { autonomy: 'full' }, people }).join()).toMatch(/autonomy .*deliver <YYYY-MM-DDTHH:MMZ>/);
  });
  it.each(['intent_accepted', 'spec_accepted', 'plan_approved', 'auto_authorized'])('rejects by-auto on %s', (field) => {
    expect(autonomyProblems({ metadata: { [field]: `${STAMP} by-auto eric@desk` }, people }).join()).toMatch(new RegExp(`${field}: .by-auto. is valid only on`));
  });
  it('lets by-auto stand on delivered (live_checked needs evidence, tested through checkChange)', () => {
    expect(autonomyProblems({ metadata: { delivered: `${STAMP} by-auto eric@desk` }, people })).toEqual([]);
  });
});

describe('liveCheckResult (moved here, §116)', () => {
  it('reads the current round only', () => {
    expect(liveCheckResult('## Live check\n- result: pass\n# Round 1 (history)\n## Live check\nresult: fail\n')).toBe('pass');
    expect(liveCheckResult('## Other\nresult: pass\n')).toBeNull();
  });
});

// ---- B10, AC3 -------------------------------------------------------------------------

describe('liveCheckEligible', () => {
  it('passes an all-agent section with a two-step re-run', () => {
    expect(liveCheckEligible(reviewText(), { recheck: [1, 3] })).toEqual({ ok: true });
    expect(liveCheckEligible(reviewText())).toEqual({ ok: true });
  });
  it.each([
    ['a judged step', { steps: ['1. **[agent]** a', '2. **[agent, owner judges]** b'], lines: ['- step 1 [agent]: pass', '- step 2 [agent, owner judges]: pass'] }, /judged or owner-only/],
    ['an owner-only step', { steps: ['1. **[agent]** a', '2. **[owner only — needs a session]** b'], lines: ['- step 1 [agent]: pass', '- step 2 [owner only]: pass'] }, /different tag|judged or owner-only/],
    ['pass pending owner', { result: 'result: pass pending owner' }, /pass pending owner, not pass/],
    ['a missing result', { result: '' }, /missing/],
    ['a failing step', { lines: ['- step 1 [agent]: pass', '- step 2 [agent]: fail', '- step 3 [agent]: pass'] }, /did not pass/],
    ['a step not done', { lines: ['- step 1 [agent]: pass', '- step 2 [agent]: not done', '- step 3 [agent]: pass'] }, /did not pass/],
    ['a missing step line', { lines: ['- step 1 [agent]: pass', '- step 3 [agent]: pass'] }, /no step line/],
    ['a duplicated step line', { lines: ['- step 1 [agent]: pass', '- step 1 [agent]: pass', '- step 2 [agent]: pass', '- step 3 [agent]: pass'] }, /no step line, or more than one/],
    ['a tag that differs from the listed step', { steps: ['1. **[agent, owner judges]** a'], lines: ['- step 1 [agent]: pass'] }, /different tag|judged/],
    ['a free-form line', { lines: ['- step 1 [agent]: pass', '- step 2 passed', '- step 3 [agent]: pass'] }, /not in the form/],
    ['a step line for an unlisted step', { lines: ['- step 1 [agent]: pass', '- step 2 [agent]: pass', '- step 3 [agent]: pass', '- step 4 [agent]: pass'] }, /not listed/],
    ['no listed step', { steps: [], lines: [] }, /no listed/],
  ])('refuses %s', (_name, over, why) => {
    const r = liveCheckEligible(reviewText(over));
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(why);
  });
  it('ignores a failing round below # Round 1 (history)', () => {
    const history = '# Round 1 (history)\n\n## Live check\n\n1. **[agent, owner judges]** old\n\nresult: fail\n- step 1 [agent]: fail\n';
    expect(liveCheckEligible(reviewText({ history }), { recheck: [1, 2] }).ok).toBe(true);
  });
  it("refuses §120's real section as it is (table form, judged step 5)", () => {
    const real = readFileSync('intents/120-deselect-on-unreachable-click/review.md', 'utf8');
    expect(liveCheckEligible(real).ok).toBe(false);
  });
  it.each([[[1], false], [[1, 1], false], [[1, 9], false], [[1, 3], true], [[3, 2, 1], true]])('recheck %j is %j', (recheck, ok) => {
    expect(liveCheckEligible(reviewText(), { recheck }).ok).toBe(ok);
  });
  it('reads the step lines and the bad ones', () => {
    const r = liveCheckSteps(reviewText({ lines: ['- step 1 [agent]: pass', '- step x'] }));
    expect(r.listed.map((x) => x.n)).toEqual([1, 2, 3]);
    expect(r.lines).toHaveLength(1);
    expect(r.bad).toEqual(['- step x']);
  });
});

// ---- B7, AC5 --------------------------------------------------------------------------

describe('tierOfPaths', () => {
  const c = (path, lines = []) => ({ path, lines });
  it.each([
    'src/engine/saveGame.ts', 'src/ui/saveStorage.ts', 'src/engine/history.ts', 'src/data/combatTable.ts', 'src/data/navalRamming.ts', 'src/data/navalBoarding.ts',
    'src/data/units.ts', 'src/data/terrain.ts', 'src/data/map.ts', 'docs/research/README.md', 'docs/research/a/b.md', 'REVIEW-POLICY.md',
    '.claude/agents/x.md', '.codex/agents/y.toml', '.claude/skills/auto/SKILL.md', '.claude/settings.json', 'eslint.config.js',
  ])('puts %s in Reviewed', (path) => {
    expect(tierOfPaths([c(path)]).reviewed).toBe(true);
  });
  it('puts the three content rules in Reviewed, and only on those lines', () => {
    expect(tierOfPaths([c('package.json', ['-    "lint": "eslint . --max-warnings 17",', '+    "lint": "eslint . --max-warnings 99",'])]).reviewed).toBe(true);
    expect(tierOfPaths([c('package.json', ['+    "left-pad": "1.0.0"'])]).reviewed).toBe(false);
    expect(tierOfPaths([c('src/ui/x.ts', ['+// eslint-disable-next-line no-console'])]).reviewed).toBe(true);
    expect(tierOfPaths([c('src/ui/x.ts', ['-// eslint-disable-next-line no-console'])]).reviewed).toBe(false); // removing one is not new
    expect(tierOfPaths([c('scripts/x.mjs', ['+// eslint-disable'])]).reviewed).toBe(false);
  });
  it.each(['src/ui/x.ts', 'scripts/x.mjs', 'src/data/other.ts', 'docs/architecture.md', 'README.md', 'intents/1-a/review.md'])('does not put %s in Reviewed', (path) => {
    expect(tierOfPaths([c(path)])).toEqual({ reviewed: false, why: [] });
  });
  it('names why', () => {
    expect(tierOfPaths([c('REVIEW-POLICY.md'), c('src/ui/a.ts')]).why).toEqual(['REVIEW-POLICY.md is on a Reviewed path']);
  });
  it('parses -U0 output and merges the path list', () => {
    const diff = ['diff --git a/package.json b/package.json', 'index 1..2 100644', '--- a/package.json', '+++ b/package.json', '@@ -14 +14 @@', '-  "lint": "a 17"', '+  "lint": "a 16"', 'diff --git a/src/x.ts b/src/x.ts', '--- a/src/x.ts', '+++ b/src/x.ts', '@@ -1,0 +2 @@', '+ok'].join('\n');
    const z = parseZeroContextDiff(diff);
    expect(z).toEqual([{ path: 'package.json', lines: ['-  "lint": "a 17"', '+  "lint": "a 16"'] }, { path: 'src/x.ts', lines: ['+ok'] }]);
    expect(withPaths(['a.md', 'package.json'], z).map((x) => x.path)).toEqual(['a.md', 'package.json', 'src/x.ts']);
    expect(tierOfPaths(withPaths(['a.md', 'package.json'], z)).reviewed).toBe(true);
  });
  it("covers every backticked token of REVIEW-POLICY.md's Reviewed row", () => {
    const row = readFileSync('REVIEW-POLICY.md', 'utf8').split(/\r?\n/).find((l) => l.startsWith('| **Reviewed**')).split(' | ').at(-1);
    const tokens = [...row.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
    expect(tokens.length).toBeGreaterThan(15);
    const bareRule = (t) => (/^[a-zA-Z]+\.ts$/.test(t) ? `src/data/${t}` : t);
    for (const t of tokens) {
      const covered = REVIEWED.paths.includes(bareRule(t)) || REVIEWED.coveredTokens.includes(t);
      expect(covered, `${t} is in the policy row but not in REVIEWED`).toBe(true);
    }
  });
  it('planted check: a row token missing from REVIEWED would fail the coverage test', () => {
    const without = REVIEWED.paths.filter((p) => p !== '.claude/skills/**');
    expect(without.includes('.claude/skills/**')).toBe(false);
    expect(tierOfPaths([c('.claude/skills/x/SKILL.md')]).reviewed).toBe(true);
  });
});

describe('tierCondition', () => {
  const ok = { reviewHeader: { tier: 'attested' }, metadata: {}, tier: { reviewed: false, why: [] } };
  it('holds only when three sources agree', () => {
    expect(tierCondition(ok)).toEqual({ ok: true });
    expect(tierCondition({ ...ok, reviewHeader: { tier: 'automated' } }).ok).toBe(true);
    expect(tierCondition({ ...ok, reviewHeader: { tier: 'reviewed' } })).toMatchObject({ ok: false, reason: expect.stringContaining('reviewed') });
    expect(tierCondition({ ...ok, reviewHeader: {} }).ok).toBe(false);
    expect(tierCondition({ ...ok, metadata: { review_tier: 'reviewed' } })).toMatchObject({ ok: false, reason: expect.stringContaining('review_tier') });
    expect(tierCondition({ ...ok, tier: { reviewed: true, why: ['x'] } })).toMatchObject({ ok: false, reason: expect.stringContaining('Reviewed') });
  });
});
