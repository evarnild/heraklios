// §116 A9 (review round 4 F5): the level refuses a change to its own rules. The
// script list is derived here from the imports, so a new module cannot be forgotten.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { deliverEligible, liveCheckRecordable, OWN_RULES, tierCondition, tierOfPaths } from './autonomy-lib.mjs';
import { createWorld } from './test-support/auto-world.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const IMPORT = /(?:\bfrom|\bimport)\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/g;

function imported(entries) {
  const seen = new Set();
  const walk = (file) => {
    if (seen.has(file)) return;
    seen.add(file);
    for (const m of readFileSync(join(root, file), 'utf8').matchAll(IMPORT)) walk(posix.join(posix.dirname(file), m[1]));
  };
  entries.forEach(walk);
  return [...seen].sort();
}

const HEADER = { tier: 'attested', verdict: 'attest', 'diff-read': 'not-needed', sampled: 'no', 'live-check': 'not-needed' };
const LEVEL = 'deliver 2026-12-01T10:00Z tester@desk';
const eligible = (changes) => deliverEligible({ metadata: { autonomy: LEVEL }, reviewHeader: HEADER, reviewText: '', checkIntent: { verdict: 'PASS' }, tier: tierOfPaths(changes) });
const REFUSED = /^the change touches the level's own rules \(.+\), so the level does not apply$/;

describe('the list of the level\u2019s own rules (\u00a7116 A9)', () => {
  it('holds deliver.mjs, autonomy.mjs, check-intent.mjs and verify-run.mjs with all they import, and spawn-intent.mjs (A10)', () => {
    const derived = imported(['scripts/deliver.mjs', 'scripts/autonomy.mjs', 'scripts/check-intent.mjs', 'scripts/verify-run.mjs']);
    expect(derived).toContain('scripts/live-approval.mjs');
    expect(derived).toContain('scripts/verify-record-io.mjs');
    // delivery runs spawn-intent.mjs without importing it; A10 names that script, not what it imports
    expect([...OWN_RULES.scripts].sort()).toEqual([...new Set([...derived, 'scripts/spawn-intent.mjs'])].sort());
  });

  it('refuses each of them, the three files and the verify line, without changing the tier', () => {
    const paths = [...OWN_RULES.scripts, 'maintainers.yml', 'intents/README.md', 'CLAUDE.md'];
    const changes = [...paths.map((path) => [{ path }]), [{ path: 'package.json', lines: ['-    "verify": "a && b",', '+    "verify": "a",'] }]];
    for (const c of changes) {
      expect(eligible(c).reason, c[0].path).toMatch(REFUSED);
      expect(tierOfPaths(c).reviewed, c[0].path).toBe(false);
      expect(tierCondition({ reviewHeader: HEADER, metadata: {}, tier: tierOfPaths(c) }).reason, c[0].path).toMatch(REFUSED);
    }
  });

  it('refuses nothing else', () => {
    const changes = [
      { path: 'scripts/holder-io.mjs' }, { path: 'README.md' }, { path: 'docs/runbook.md' }, { path: 'intents/116-autonomy-levels/plan.md' },
      { path: 'package.json', lines: ['+    "verify:covered": "node x",', '+    "dev": "vite",'] },
    ];
    for (const { path } of changes) expect(existsSync(join(root, path)), path).toBe(true);
    expect(eligible(changes)).toEqual({ ok: true });
  });

  it('refuses the by-auto live check too', () => {
    const reviewText = '# r\n\nverdict: attest\ntier: attested\ndiff-read: not-needed\nlive-check: owed\n\n## Live check\n\n1. **[agent]** a\n2. **[agent]** b\n\nresult: pass\n- step 1 [agent]: pass\n- step 2 [agent]: pass\n';
    const judge = (changes) => liveCheckRecordable({ metadata: { autonomy: LEVEL }, evidence: { reviewText, reviewedAt: '2026-12-02T00:00:00Z', changes } });
    expect(judge([{ path: 'docs/a.md' }])).toEqual({ ok: true });
    expect(judge([{ path: 'CLAUDE.md' }]).reason).toMatch(REFUSED);
  });
});

describe('an intent that changes the level\u2019s own rules runs as supervised does', { timeout: 180_000 }, () => {
  let w;
  afterEach(() => w.destroy());

  it('--auto refuses it with its own reason and changes nothing; a plain delivery takes it', () => {
    w = createWorld();
    w.makeIntent(61, { files: { 'intents/README.md': 'rewritten\n' } });
    const head = w.head();
    const check = w.run('autonomy.mjs', ['check', '61', 'deliver']);
    expect(check.status, check.out).toBe(2);
    expect(check.out).toContain("the level's own rules (intents/README.md)");
    const r = w.ship(['61', '--auto']);
    expect(r.status, r.out).toBe(1);
    expect(r.out).toContain("the level's own rules (intents/README.md)");
    expect(w.head()).toBe(head);
    const plain = w.ship(['61']);
    expect(plain.status, plain.out).toBe(0);
  });
});
