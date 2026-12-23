import { describe, expect, it } from 'vitest';
import {
  acceptedUpdateLines,
  branchDeleteRefusal,
  branchPushVerdict,
  checkPreconditions,
  commitMessage,
  insertAfterKey,
  isBookkept,
  konmariCommits,
  konmariLine,
  liveCheckFolders,
  markLiveChecked,
  markMerged,
  mergeMessage,
  parseShipArgs,
  planSteps,
  ratchetEdits,
  routeReasonStated,
  setSampled,
  warningCount,
  remoteRemoveVerdict,
  remoteStartVerdict,
} from './deliver-lib.mjs';
import { parseGate } from './intent-check-lib.mjs';
import { hashEmail, parseMaintainers } from './maintainers-lib.mjs';
import { CLOSINGS_SINCE, leftoverWords, openFindings, ruleApplies } from './open-findings-lib.mjs';

const people = parseMaintainers(`maintainers:\n  - eric  ${hashEmail('a@x.org')}  desk\n`).people;

const dir = 'intents/9-thing';
const good = {
  reviewHeader: { verdict: 'escalate', 'reviewed-commit': 'abc1234' },
  isAncestor: true,
  commits: [
    { hash: 'aaaaaaa1', files: [`${dir}/review.md`] },
    { hash: 'aaaaaaa2', files: [`${dir}/metadata.yml`] },
  ],
  intentDir: dir,
  checkIntent: { verdict: 'PASS', reasonStated: false },
};

describe('checkPreconditions', () => {
  it('passes a reviewed branch, attest or escalate', () => {
    expect(checkPreconditions(good)).toEqual({ ok: true });
    expect(checkPreconditions({ ...good, reviewHeader: { ...good.reviewHeader, verdict: 'attest' } }).ok).toBe(true);
  });

  it('fails a rework verdict, a missing verdict and a missing review.md', () => {
    const rework = checkPreconditions({ ...good, reviewHeader: { ...good.reviewHeader, verdict: 'rework' } });
    expect(rework).toMatchObject({ ok: false, failed: 'verdict' });
    expect(checkPreconditions({ ...good, reviewHeader: { 'reviewed-commit': 'abc' } })).toMatchObject({ failed: 'verdict' });
    expect(checkPreconditions({ ...good, reviewHeader: null })).toMatchObject({ failed: 'verdict' });
  });

  it('fails when reviewed-commit is not an ancestor, or is missing', () => {
    expect(checkPreconditions({ ...good, isAncestor: false })).toMatchObject({ ok: false, failed: 'reviewed-commit' });
    expect(checkPreconditions({ ...good, reviewHeader: { verdict: 'attest' } })).toMatchObject({ failed: 'reviewed-commit' });
  });

  it('allows only review.md and metadata.yml of the intent after the reviewed commit', () => {
    expect(checkPreconditions({ ...good, commits: [] }).ok).toBe(true);
    const third = checkPreconditions({ ...good, commits: [...good.commits, { hash: 'bbbbbbb1', files: ['src/x.ts'] }] });
    expect(third).toMatchObject({ ok: false, failed: 'unreviewed-changes' });
    expect(third.message).toContain('src/x.ts');
    // another intent's metadata.yml is not this intent's
    const other = checkPreconditions({ ...good, commits: [{ hash: 'bbbbbbb2', files: ['intents/8-other/metadata.yml'] }] });
    expect(other.failed).toBe('unreviewed-changes');
  });

  it('accepts files under the intent\'s live-check/ folder after the review (§109), and no lookalike', () => {
    const run = (...files) => checkPreconditions({ ...good, commits: [{ hash: 'bbbbbbb3', files }] });
    expect(run(`${dir}/live-check/page.html`, `${dir}/live-check/shot.png`, `${dir}/review.md`).ok).toBe(true);
    expect(run(`${dir}/live-checkX/a`).failed).toBe('unreviewed-changes');
    expect(run('intents/8-other/live-check/a').failed).toBe('unreviewed-changes');
    expect(run(`${dir}/plan.md`).failed).toBe('unreviewed-changes');
    expect(run(`src/live-check/a`).failed).toBe('unreviewed-changes');
  });

  it('accepts review-history.md after the review (§124 B18), and no lookalike', () => {
    const run = (...files) => checkPreconditions({ ...good, commits: [{ hash: 'bbbbbbb4', files }] });
    expect(run(`${dir}/review-history.md`).ok).toBe(true);
    expect(run(`${dir}/review-history.md`, `${dir}/review.md`).ok).toBe(true);
    expect(run(`${dir}/review-history.md`, `${dir}/spec.md`).failed).toBe('unreviewed-changes');
    expect(run('intents/8-other/review-history.md').failed).toBe('unreviewed-changes');
    expect(run(`${dir}/review-history.mdX`).failed).toBe('unreviewed-changes');
  });

  describe('KonMari commits after the review (§61 F1)', () => {
    const tidy = { hash: 'c0ffee01234567', files: ['src/engine/a.ts', 'src/engine/a.test.ts'] };
    const revert = { hash: 'dec0de98765432', files: ['src/engine/a.ts'] };
    const record = { hash: 'aaaaaaa3', files: [`${dir}/konmari.md`] };
    const list = (...rows) => `# §9 KonMari record\n\noutcome: kept\nbase: abc1234\n\n## Tidied\n${rows.join('\n')}\n\n## Looked at and left\n- x\n`;
    const withRevert = `${list('- c0ffee0 — src/engine/a.ts — merged helpers')}\n## Reverted\n- \`dec0de9\` — revert of c0ffee0\n`;
    const run = (over) => checkPreconditions({ ...good, ...over });

    it('kept: the listed tidy commit and konmari.md pass', () => {
      const r = run({ commits: [...good.commits, tidy, record], konmariText: list('- c0ffee0 — src/engine/a.ts — merged helpers') });
      expect(r).toEqual({ ok: true });
    });

    it('discarded: the tidy commits, their reverts and konmari.md pass', () => {
      const r = run({ commits: [...good.commits, tidy, record, revert, record], konmariText: withRevert });
      expect(r).toEqual({ ok: true });
    });

    it('nothing to tidy: konmari.md alone passes, with or without a record text', () => {
      expect(run({ commits: [...good.commits, record], konmariText: 'outcome: nothing to tidy\n' })).toEqual({ ok: true });
      expect(run({ commits: [record] }).ok).toBe(true);
    });

    it('an unlisted extra commit still fails, listed ones around it notwithstanding', () => {
      const extra = { hash: 'badbad01', files: ['src/engine/b.ts'] };
      const r = run({ commits: [tidy, extra, record], konmariText: list('- c0ffee0 — src/engine/a.ts — x') });
      expect(r).toMatchObject({ ok: false, failed: 'unreviewed-changes' });
      expect(r.message).toContain('badbad0');
      expect(r.message).not.toContain('c0ffee0');
    });

    it('a tidy commit with no konmari.md at all fails', () => {
      expect(run({ commits: [tidy] })).toMatchObject({ ok: false, failed: 'unreviewed-changes' });
    });

    it('a listed commit may not touch the intent folder besides konmari.md', () => {
      const sneaky = { hash: 'c0ffee01234567', files: ['src/engine/a.ts', `${dir}/plan.md`] };
      const r = run({ commits: [sneaky], konmariText: list('- c0ffee0 — src/engine/a.ts — x') });
      expect(r).toMatchObject({ ok: false, failed: 'unreviewed-changes' });
      expect(r.message).toContain(`${dir}/plan.md`);
      const withRecord = { hash: 'c0ffee01234567', files: ['src/engine/a.ts', `${dir}/konmari.md`] };
      expect(run({ commits: [withRecord], konmariText: list('- c0ffee0 — x') }).ok).toBe(true);
    });

    it('a merge not marked clean is never accepted, even listed', () => {
      const merge = { hash: 'c0ffee01234567', files: [], merge: true };
      expect(run({ commits: [merge], konmariText: list('- c0ffee0 — x') }).ok).toBe(false);
      expect(run({ commits: [{ ...merge, clean: false, why: 'x' }], konmariText: list('- c0ffee0 — x') }).ok).toBe(false);
    });

    it('a merge marked clean (an update from main, B14) is accepted, and the stop names why a blocked one is not', () => {
      const clean = { hash: 'abcdef0123', files: [], merge: true, clean: true, p2: '1234567890' };
      expect(run({ commits: [...good.commits, clean] })).toEqual({ ok: true });
      const blocked = { hash: 'fedcba9876', files: [], merge: true, clean: false, why: "its tree is not git's merge of its parents" };
      const r = run({ commits: [clean, blocked] });
      expect(r).toMatchObject({ ok: false, failed: 'unreviewed-changes' });
      expect(r.message).toContain("fedcba9 merge (not a clean merge of main: its tree is not git's merge of its parents)");
      expect(r.message).not.toContain('abcdef0');
    });

    it('acceptedUpdateLines prints one line per accepted update merge (B15)', () => {
      const clean = { hash: 'abcdef0123', files: [], merge: true, clean: true, p2: '1234567890' };
      expect(acceptedUpdateLines([{ hash: 'aaa', files: [] }, clean, { hash: 'b', merge: true, files: [], clean: false }])).toEqual([
        'accepted after reviewed-commit: abcdef0 update from main (clean merge of 1234567)',
      ]);
    });

    it('lists hashes only from bullets under Tidied and Reverted', () => {
      const prose = '# r\n\nSee c0ffee0 in prose.\n\n## Looked at and left\n- c0ffee0 — left alone\n';
      expect(run({ commits: [tidy], konmariText: prose }).ok).toBe(false);
      expect(konmariCommits(withRevert)).toEqual(['c0ffee0', 'dec0de9']);
      expect(konmariCommits(null)).toEqual([]);
      expect(konmariCommits('## Tidied\n- nothing\n- abc — short\n')).toEqual([]);
    });
  });

  it('fails a check:intent FAIL', () => {
    expect(checkPreconditions({ ...good, checkIntent: { verdict: 'FAIL', reasonStated: true } })).toMatchObject({ failed: 'check-intent' });
  });

  it('accepts ROUTE only with the reason stated in review.md', () => {
    expect(checkPreconditions({ ...good, checkIntent: { verdict: 'ROUTE', reasonStated: false } })).toMatchObject({
      ok: false,
      failed: 'check-intent',
    });
    expect(checkPreconditions({ ...good, checkIntent: { verdict: 'ROUTE', reasonStated: true } }).ok).toBe(true);
  });

  it('checks precondition 1 alone when check:intent is left out', () => {
    const rest = { ...good, checkIntent: undefined };
    expect(checkPreconditions(rest).ok).toBe(true);
    expect(checkPreconditions({ ...rest, isAncestor: false }).ok).toBe(false);
  });
});

// ---- §129 B13, B14: findings and survivors that are still open ----------------

const STAMP = (v) => `<!-- generated-by: heraklios/review@${v} -->`;
const report = (findings, { stamp = STAMP('0.5.0'), mutants = '', after = '' } = {}) =>
  `${stamp}\n# §9 review, round 2 — T\n\nverdict: attest\n\n## Findings\n\n${findings}\n\n## The change\n\n- x\n\n## Mutants\n\n${mutants}\n${after}`;
const finding = (n, ...rest) => [`**F${n} · LOW** \`a.mjs:1\` — a thing is wrong.`, ...rest].join('\n');
const followUps = {
  40: { status: 'accepted', merged: false, intent: 'Leftovers: §9 F2 and F5, then §9 F7.\nAlso §9 F21.' },
  41: { status: 'done', merged: false, intent: '§9 F1' },
  42: { status: 'in-review', merged: true, intent: '§9 F1' },
  43: { status: 'abandoned', merged: false, intent: '§9 F1' },
  44: { status: 'draft', merged: false, intent: 'nothing about it, §8 F1' },
  45: { status: 'draft', merged: false, intent: '§9 F21 only' },
  46: { status: 'deferred', merged: false, intent: '§9 F1,\nF3' },
  9: { status: 'accepted', merged: false, intent: '§9 F1' },
};
const facts = { isFixed: (h) => h.startsWith('abc'), followUp: (id) => followUps[id] ?? null };
const open = (text) => openFindings({ text, id: '9', facts });
const names = (text) => open(text).map((o) => o.name);
const decision = (end) => ['Needs decision:', 'a) keep it · b) change it', `Recommend a: it is fine. ${end}`];

describe('§129 T1: each closing form closes a finding', () => {
  it('fixed, follow-up and decided', () => {
    expect(open(report(finding(1, 'Worth a look.', 'Closed: fixed abc1234')))).toEqual([]);
    expect(open(report(finding(1, 'Worth a look.', 'Closed: fixed `abc1234`', '')))).toEqual([]);
    expect(open(report(finding(5, 'Worth a look.', 'Closed: follow-up §40')))).toEqual([]);
    expect(open(report(finding(7, 'Worth a look.', 'Closed: follow-up §40')))).toEqual([]);
    expect(open(report(finding(3, 'Worth a look.', 'Closed: follow-up §46')))).toEqual([]);
    expect(open(report(finding(1, ...decision('→ taken: a'), 'Closed: decided a (tester@desk)')))).toEqual([]);
    expect(open(report(finding(1, 'Needs decision: a) x · b) y', 'Recommend b: because', 'it is shorter → taken: b.', '', 'Closed: decided b (the maintainer)')))).toEqual([]);
    for (const none of ['None', '- none', 'None.', '<!-- "None" when there are none.\n**F9 · LOW** example -->\nNone']) {
      expect(open(report(none)), none).toEqual([]);
    }
  });

  it("a Closed: line must end its own finding's block", () => {
    const notLast = report(finding(1, 'Closed: fixed abc1234', 'Worth a look.'));
    expect(open(notLast)).toMatchObject([{ name: 'F1', why: expect.stringContaining('not the last line') }]);
    const another = report(`${finding(1, 'Worth a look.')}\n\n${finding(2, 'Worth a look.', 'Closed: fixed abc1234')}`);
    expect(names(another)).toEqual(['F1']);
    expect(names(report(finding(1, 'Closed: fixed def9999', 'Closed: fixed abc1234')))).toEqual(['F1']);
  });
});

describe('§129 T2: what does not close a finding', () => {
  const why = (...rest) => open(report(finding(1, ...rest))).map((o) => o.why).join();
  it.each([
    ['no Closed: line', ['Worth a look.'], 'no "Closed:" line'],
    ['a hash outside the reviewed code', ['Closed: fixed def5678'], 'not in the reviewed code'],
    ['an unknown form', ['Closed: fine'], 'unreadable'],
    ['a missing follow-up', ['Closed: follow-up §99'], 'not on main'],
    ['a done follow-up', ['Closed: follow-up §41'], 'already delivered'],
    ['a merged follow-up', ['Closed: follow-up §42'], 'already delivered'],
    ['an abandoned follow-up', ['Closed: follow-up §43'], 'abandoned'],
    ['the intent itself', ['Closed: follow-up §9'], 'this intent itself'],
    ['a silent follow-up', ['Closed: follow-up §44'], 'does not name §9 F1'],
    ['a follow-up naming only F21', ['Closed: follow-up §45'], 'does not name §9 F1'],
    ['decided on a "Worth a look"', ['Worth a look.', 'Recommend a: x → taken: a', 'Closed: decided a (x)'], 'only a "Needs decision:"'],
    ['decided with another letter', [...decision('→ taken: b'), 'Closed: decided a (x)'], 'does not end in "→ taken: a"'],
    ['decided with nothing taken', [...decision(''), 'Closed: decided a (x)'], 'does not end in "→ taken: a"'],
  ])('%s', (_name, rest, text) => {
    expect(why(...rest)).toContain(text);
  });

  it('the stop names each finding and ends with the words for the follow-up', () => {
    const list = open(report(`${finding(2, 'Worth a look.')}\n\n${finding(3, 'Worth a look.')}`));
    const r = checkPreconditions({ ...good, open: list });
    expect(r).toMatchObject({ ok: false, failed: 'open-findings' });
    expect(r.message).toContain('F2 (no "Closed:" line)');
    expect(r.message.endsWith('/intent --fix the leftovers of §9: F2, F3')).toBe(true);
    expect(leftoverWords('9', [2, 3])).toBe('/intent --fix the leftovers of §9: F2, F3');
  });

  it('comes after unreviewed changes and before check:intent', () => {
    const list = [{ number: 1, name: 'F1', why: 'x' }];
    const stray = [{ hash: 'bbbbbbb9', files: ['src/x.ts'] }];
    expect(checkPreconditions({ ...good, open: list, commits: stray }).failed).toBe('unreviewed-changes');
    expect(checkPreconditions({ ...good, open: list, checkIntent: { verdict: 'FAIL' } }).failed).toBe('open-findings');
    expect(checkPreconditions({ ...good, open: list, checkIntent: undefined }).failed).toBe('open-findings');
    expect(checkPreconditions({ ...good, open: [] })).toEqual({ ok: true });
  });
});

describe('§129 T3, T4: which reports the rule applies to', () => {
  it.each([
    ['0.4.9', 'no'],
    ['0.5.0', 'yes'],
    ['0.5.1', 'yes'],
    ['0.10.0', 'yes'],
    ['1.0.0', 'yes'],
  ])('review@%s: %s', (v, expected) => {
    expect(ruleApplies(report('None', { stamp: STAMP(v) }))).toBe(expected);
  });

  it('reads a CRLF report with a byte-order mark, and only the first line', () => {
    expect(ruleApplies(`\uFEFF${report('None').replace(/\n/g, '\r\n')}`)).toBe('yes');
    expect(ruleApplies(`\n${report('None')}`)).toBe('unstamped');
    expect(ruleApplies(`# §9 review\n${STAMP('0.5.0')}\n`)).toBe('unstamped');
    expect(ruleApplies(`${STAMP('0.5.0')} and more\n`)).toBe('unstamped');
  });

  it('the reports of the runs open before this change deliver as today (T4)', () => {
    for (const v of ['0.3.0', '0.4.0', '0.4.1']) {
      expect(ruleApplies(report(finding(1, 'Worth a look.'), { stamp: STAMP(v) })), v).toBe('no');
    }
    expect(CLOSINGS_SINCE).toEqual([0, 5, 0]);
  });
});

describe('§129 T5: a findings section it cannot read counts as open', () => {
  const whys = (findings) => open(report(findings)).map((o) => `${o.name}: ${o.why}`);
  const closed = finding(1, 'Closed: fixed abc1234');

  it('another form of a finding inside a block', () => {
    expect(whys(closed.replace('Closed', '- **LOW F2** x\nClosed'))).toEqual([expect.stringContaining("not a finding's form")]);
    expect(whys('- **LOW F2** x')).toEqual([expect.stringContaining('text before the first finding')]);
  });

  it('loose text first, two F2, and "None" followed by a bullet', () => {
    expect(whys(`The fix lacks a test.\n\n${closed}`)).toEqual([expect.stringContaining('text before the first finding')]);
    const two = finding(2, 'Closed: fixed abc1234');
    expect(whys(`${two}\n\n${two}`)).toEqual(['unreadable: F2 is used twice']);
    expect(whys('None\n\n- the fix lacks a test')).toEqual([expect.stringContaining('text before the first finding')]);
    expect(whys('')).toEqual([expect.stringContaining('empty')]);
    expect(open(`${STAMP('0.5.0')}\n\n## The change\n`)[0].why).toContain('no "## Findings"');
  });

  it('quotes a long line at 80 characters, and keeps reading past a "## " line in a fence', () => {
    expect(open(report('x'.repeat(120)))[0].why).toContain(`"${'x'.repeat(80)}…"`);
    const fenced = `${finding(1, '```', '## Not a heading', '```', 'Closed: fixed abc1234')}\n\n${finding(2, 'Worth a look.')}`;
    expect(names(report(fenced))).toEqual(['F2']);
  });
});

describe('§129 T6: surviving mutants', () => {
  const closed = finding(2, 'Closed: fixed abc1234');
  const table = (...rows) => ['| Mutant | Result |', '| --- | --- |', ...rows].join('\n');
  const run = (mutants) => open(report(closed, { mutants }));

  it('passes a survivor that names a finding, or says why it is equivalent', () => {
    expect(run(table('| M1 x | survived (F2) |', '| M2 y | survived — equivalent — same value |', '- M4 survived: equivalent - it is a no-op'))).toEqual([]);
    expect(run(table('| M3 z | killed by `a test that survived` |', '| M5 | survived |'))).toEqual([{ number: null, name: expect.stringContaining('M5'), why: expect.any(String) }]);
  });

  it('counts a survivor with neither, or with a finding that does not exist', () => {
    expect(run(table('| M1 x | survived |'))).toHaveLength(1);
    expect(run(table('| M1 x | survived — equivalent |'))).toHaveLength(1);
    expect(run(table('| M1 x | survived (F9) |'))).toHaveLength(1);
    expect(run('- M1 `a > b`: survived')).toHaveLength(1);
    expect(run('- M1 `a > b`:\n  survived, F2')).toEqual([]);
  });

  it('reads the Result cell, not a code span or the Mutant column', () => {
    expect(run(table('| the word survived in the name | killed |', '| `survived` | killed |', '| x | killed `survived | F2` |'))).toEqual([]);
    expect(run(table('| F2 slug filter dropped | survived |'))).toHaveLength(1);
    const three = ['| Mutant | Change | Result |', '| --- | --- | --- |', '| M1 | survived the drop | killed |', '| M2 | x | survived |'].join('\n');
    expect(run(three)).toEqual([{ number: null, name: expect.stringContaining('M2'), why: expect.any(String) }]);
  });
});

describe('§129 T7: only the current round', () => {
  it('ignores what is under # Round <n> (history)', () => {
    const after = `\n# Round 1 (history)\n\n## Findings\n\n${finding(1, 'Worth a look.')}\n\n## Mutants\n\n- M1 survived\n`;
    expect(open(report('None', { after }))).toEqual([]);
  });
});

describe('routeReasonStated', () => {
  const review = (body) => `verdict: attest\n\n${body}\n`;
  it('ignores the route lines pasted into the Type check section, even with the word reason', () => {
    expect(routeReasonStated(review('## Type check\nROUTE, reason stated\n  route: Declared fix, but no test changed.\n\n## Findings\n- none'))).toBe(false);
  });
  it('accepts the forms of reviews 38 and 40', () => {
    expect(routeReasonStated(review('## Passes\n| 2 | Type check | ROUTE, reason above |'))).toBe(true);
    expect(routeReasonStated(review('## Passes\n| 2 | Type check | ROUTE, reason stated below |'))).toBe(true);
    expect(routeReasonStated(review('`check:intent` says ROUTE: "Declared fix, but no test changed." Reason:\nthe fix is an e2e scenario.'))).toBe(true);
  });
  it('ignores a reason under ## Earlier rounds, but not one under ## Findings after it (§124 B19)', () => {
    const line = 'check:intent ROUTE: reason, the fix is an e2e scenario.';
    expect(routeReasonStated(review(`## Earlier rounds\n- r1: rework — ${line}\n\n## Not checked\n- none`))).toBe(false);
    expect(routeReasonStated(review(`## Earlier rounds\n- r1: rework\n\n## Findings\n${line}`))).toBe(true);
  });
  it("counts a reason in pass 1's row, and not \"reason: none\" there (§129 T15)", () => {
    const row = (result) => review(`## Passes\n| 1 | Intent and plan match; also gives the reason for a ROUTE | ${result} |`);
    expect(routeReasonStated(row('pass. ROUTE, reason: the fix is an e2e scenario'))).toBe(true);
    expect(routeReasonStated(row('ROUTE, reason: none'))).toBe(false);
  });
  it('refuses a ROUTE with no stated reason', () => {
    expect(routeReasonStated(review('## Findings\n- check:intent ROUTE: no reason found'))).toBe(false);
    expect(routeReasonStated(review('## Findings\n- ROUTE, reason not stated'))).toBe(false);
    expect(routeReasonStated(review('## Verified\n- npm run check:intent -> ROUTE (exit 2)'))).toBe(false);
    expect(routeReasonStated(review('## Passes\n| 2 | Type check | ROUTE |'))).toBe(false);
    expect(routeReasonStated(review('| 1 | Intent | pass (the Board has no route back; reason: reload) |'))).toBe(false);
    expect(routeReasonStated(review('## Findings\n- none'))).toBe(false);
  });
  // one phrase per way of saying "no reason"; each is caught by exactly one pattern in NO_REASON
  it.each([
    ['ROUTE: no reason found'],
    ['ROUTE, reason unclear'],
    ['ROUTE, reason: none'],
    ['ROUTE; the reason was not given'],
    ["ROUTE; the reason isn't stated"],
    ['ROUTE: Reason to be decided by the owner'],
  ])('refuses "%s"', (line) => {
    expect(routeReasonStated(review(`## Findings\n- ${line}`))).toBe(false);
    // the same line, with a real reason in place of the negation, is accepted
    expect(routeReasonStated(review('## Findings\n- ROUTE, reason stated: a config-only change'))).toBe(true);
  });
  it('reads the current round only', () => {
    const text = '# Round 2\nverdict: attest\n\n## Type check\nPASS\n\n## Findings\n- none\n\n# Round 1 (history)\n- ROUTE, reason stated\n';
    expect(routeReasonStated(text)).toBe(false);
    // and a history block after the Type check section must not hide... or supply... a reason
    expect(routeReasonStated('verdict: x\n\n## Type check\nROUTE\n\n# Round 1 (history)\n- ROUTE, reason stated\n')).toBe(false);
    expect(routeReasonStated('verdict: x\n\n## Findings\n- ROUTE, reason stated\n\n# Round 1 (history)\n')).toBe(true);
  });
});

const META = ['# generated-by: x', 'id: 9', 'status: in-review', 'live_checked:', 'merged:', 'links:', '  - a    # keep'];

describe('markMerged / markLiveChecked', () => {
  for (const [name, eol] of [['LF', '\n'], ['CRLF', '\r\n']]) {
    it(`sets merged and status, keeping every other line and the ${name} endings`, () => {
      const text = META.join(eol) + eol;
      const out = markMerged(text, 'deadbee', '2026-10-22T09:05Z', 'eric@desk');
      expect(out).toBe(
        [
          '# generated-by: x',
          'id: 9',
          'status: done',
          'live_checked:',
          "merged: deadbee    # merged on eric@desk's explicit request",
          'delivered: 2026-10-22T09:05Z eric@desk',
          'links:',
          '  - a    # keep',
        ].join(eol) + eol,
      );
      expect(out.split(eol).length).toBe(text.split(eol).length + 1); // the delivered: line
      expect(out.replace(/\r\n/g, '').includes('\n')).toBe(false === (eol === '\r\n') ? true : out.replace(/\r\n/g, '').includes('\n'));
    });

    it(`records the live check with the owner's words (${name})`, () => {
      const out = markLiveChecked(META.join(eol), '2026-10-22T09:05Z', 'eric@desk', 'live "checked"');
      expect(out).toContain(`live_checked: 2026-10-22T09:05Z by-agent eric@desk    # eric@desk: "live 'checked'"${eol}`);
      expect(parseGate(out.split(eol).find((l) => l.startsWith('live_checked:')).slice(13).replace(/ {4}#.*/, '').trim(), people)).toMatchObject({ state: 'recorded', by: 'agent', who: 'eric@desk' });
      expect(out.endsWith(`  - a    # keep`)).toBe(true); // no final newline added
    });
  }

  it('does not create a line the file lacks', () => {
    expect(() => markMerged('id: 9\n', 'a', '2026-10-22T09:05Z', 'eric@desk')).toThrow(/no merged, status/);
  });

  it('leaves mixed endings as they were', () => {
    const out = markMerged('status: x\r\nmerged:\nnote: y\r\n', 'h', 'd', 'w');
    expect(out.startsWith('status: done\r\nmerged: h')).toBe(true);
    expect(out.includes("request\ndelivered: d w\nnote: y\r\n")).toBe(true);
  });
});

describe('isBookkept', () => {
  it('is true only for status done with a non-empty merge hash', () => {
    expect(isBookkept({ status: 'done', merged: 'abc' })).toBe(true);
    expect(isBookkept({ status: 'in-review', merged: '' })).toBe(false);
    expect(isBookkept({ status: 'in-review', merged: 'abc' })).toBe(false);
    expect(isBookkept({ status: 'done', merged: '' })).toBe(false);
    expect(isBookkept({ status: 'done', merged: [] })).toBe(false); // an empty `merged:` line parses as []
  });
});

describe('planSteps', () => {
  const none = { liveCheckRequested: false, liveCheckRecorded: false, merged: false, bookkept: false, pushed: false, cleanedUp: false };
  const statuses = (s) => Object.fromEntries(planSteps(s).map((p) => [p.id, p.status]));

  it('plans everything for a fresh run, the live check only when requested', () => {
    expect(statuses(none)).toEqual({
      'live-check': 'n/a',
      preconditions: 'todo',
      merge: 'todo',
      verify: 'todo',
      bookkeeping: 'todo',
      push: 'todo',
      remove: 'todo',
    });
    expect(statuses({ ...none, liveCheckRequested: true })['live-check']).toBe('todo');
    expect(statuses({ ...none, liveCheckRequested: true, liveCheckRecorded: true })['live-check']).toBe('done');
  });

  it('skips the first steps once the branch is merged, and re-runs verify until the bookkeeping is in', () => {
    expect(statuses({ ...none, merged: true })).toMatchObject({
      'live-check': 'done',
      preconditions: 'done',
      merge: 'done',
      verify: 'todo',
      bookkeeping: 'todo',
    });
  });

  it('resumes after the bookkeeping, the push and the removal', () => {
    const booked = statuses({ ...none, merged: true, bookkept: true });
    expect(booked).toMatchObject({ verify: 'done', bookkeeping: 'done', push: 'todo', remove: 'todo' });
    expect(statuses({ ...none, merged: true, bookkept: true, pushed: true })).toMatchObject({ push: 'done', remove: 'todo' });
    const all = statuses({ ...none, merged: true, bookkept: true, pushed: true, cleanedUp: true });
    expect(Object.values(all).every((v) => v === 'done')).toBe(true);
  });
});

describe('merge message', () => {
  it('puts the trailers after a blank line, adding none of its own', () => {
    expect(mergeMessage(9, 'Thing', ['Co-Authored-By: A <a@b>', 'Claude-Session: https://x'])).toBe(
      'Merge §9: Thing\n\nCo-Authored-By: A <a@b>\nClaude-Session: https://x\n',
    );
    expect(mergeMessage(9, 'Thing')).toBe('Merge §9: Thing\n');
    expect(commitMessage('s', ['  ', ''])).toBe('s\n');
  });
});

describe('konmariLine (§61 AC9)', () => {
  const line = (over) => konmariLine({ type: 'feature', metadata: {}, konmariText: null, ...over });
  const record = (outcome) => `# §9 KonMari record\n\noutcome: ${outcome}\nbase: abc1234\n`;

  it.each(['kept', 'discarded', 'nothing to tidy'])('reports %s from the record', (outcome) => {
    expect(line({ konmariText: record(outcome) })).toBe(`konmari: ${outcome}`);
  });

  it('reports skipped when metadata says skip, even with a record', () => {
    expect(line({ metadata: { konmari: 'skip' } })).toBe('konmari: skipped');
    expect(line({ metadata: { konmari: 'skip' }, konmariText: record('kept') })).toBe('konmari: skipped');
  });

  it('a reason line below the outcome does not confuse it', () => {
    const text = `${record('discarded')}reason: verify failed, outcome: kept was wrong\n`;
    expect(line({ konmariText: text })).toBe('konmari: discarded');
    expect(line({ konmariText: 'outcome: discarded — verify failed\n' })).toBe('konmari: not run');
    expect(line({ konmariText: 'reason: outcome: kept\n' })).toBe('konmari: not run');
  });

  it('reports not run with no record, or an outcome it does not know', () => {
    expect(line({})).toBe('konmari: not run');
    expect(line({ konmariText: record('maybe') })).toBe('konmari: not run');
    expect(line({ konmariText: 'the word outcome: kept in prose, mid-line' })).toBe('konmari: not run');
  });

  it('works for fix and refactor, and gives an adjustment or experiment no line', () => {
    expect(line({ type: 'fix' })).toBe('konmari: not run');
    expect(line({ type: 'refactor', konmariText: record('kept') })).toBe('konmari: kept');
    expect(line({ type: 'adjustment' })).toBeNull();
    expect(line({ type: 'experiment', konmariText: record('kept') })).toBeNull();
  });
});

describe('liveCheckFolders', () => {
  it('picks only the folders the id owns', () => {
    const names = ['100-r1', '100-r2', '10-r1', '1000-r1', '100-notes', '100-r', '100-rx', '100', '110-r1', '100-r1x', '100-r2-old', '100-r1-coord', '100-r2-coord', '1100-r1-coord', '100-r-coord', '100-rx-coord', '100-r1-coordx', '100-r1-notes'];
    expect(liveCheckFolders(100, names)).toEqual(['100-r1', '100-r2', '100-r1-coord', '100-r2-coord']);
    expect(liveCheckFolders('10', names)).toEqual(['10-r1']);
    expect(liveCheckFolders(7, names)).toEqual([]);
    expect(liveCheckFolders('1.0', ['10-r1', '1.0-r1'])).toEqual([]);
  });
});

describe('insertAfterKey (§110)', () => {
  it('inserts after the anchor, or replaces an existing line, keeping endings', () => {
    expect(insertAfterKey('a: 1\r\nmerged:\r\nb: 2\r\n', 'merged', 'delivered', 'x')).toBe('a: 1\r\nmerged:\r\ndelivered: x\r\nb: 2\r\n');
    expect(insertAfterKey('merged:\ndelivered:\nb: 2\n', 'merged', 'delivered', 'x')).toBe('merged:\ndelivered: x\nb: 2\n');
    expect(insertAfterKey('b: 2\nmerged:', 'merged', 'delivered', 'x')).toBe('b: 2\nmerged:\ndelivered: x');
    expect(() => insertAfterKey('b: 2\n', 'merged', 'delivered', 'x')).toThrow(/no merged line/);
  });
  it('markMerged on text with an empty delivered line fills it, no other line changes', () => {
    const out = markMerged('status: x\nmerged:\ndelivered:\nz: 1\n', 'h', '2026-10-22T09:05Z', 'eric@desk');
    expect(out).toBe("status: done\nmerged: h    # merged on eric@desk's explicit request\ndelivered: 2026-10-22T09:05Z eric@desk\nz: 1\n");
  });
});

describe('live-check/ files after the review (§110 B14)', () => {
  const live = { ...good, commits: [{ hash: 'cccccc01', files: [`${dir}/live-check/result.md`, `${dir}/live-check/step-1-board.png`, `${dir}/review.md`] }] };
  it('accepts a commit touching only this intents live-check/ (and review.md)', () => {
    expect(checkPreconditions(live).ok).toBe(true);
  });
  it.each([
    [`${dir}/plan.md`],
    ['src/x.ts'],
    ['intents/8-other/live-check/x.png'],
    [`${dir}/live-check-notes.md`],
  ])('refuses one that also touches %s', (extra) => {
    const bad = { ...live, commits: [{ hash: 'cccccc01', files: [...live.commits[0].files, extra] }] };
    expect(checkPreconditions(bad).ok).toBe(false);
  });
});

describe('parseShipArgs', () => {
  it('reads the flags and refuses an empty --live-checked', () => {
    expect(parseShipArgs(['7', '--dry-run', '--trailer', 't'])).toMatchObject({ id: '7', dryRun: true, trailers: ['t'] });
    expect(() => parseShipArgs(['7', '--live-checked', ' '])).toThrow(/maintainer words/);
    expect(() => parseShipArgs(['7', 'x'])).toThrow(/unexpected/);
  });
});

describe('warningCount (B8)', () => {
  it('reads W from the stylish summary', () => {
    expect(warningCount('> eslint . --max-warnings 17\n\n✖ 15 problems (0 errors, 15 warnings)\n')).toBe(15);
    expect(warningCount('✖ 1 problem (0 errors, 1 warning)')).toBe(1);
  });
  it('a green lint with the echo line and no summary is 0', () => {
    expect(warningCount('> eslint . --max-warnings 17\n\n> vitest run\n')).toBe(0);
  });
  it("anything else is 'unreadable'", () => {
    expect(warningCount('')).toBe('unreadable');
    expect(warningCount('all green')).toBe('unreadable');
    expect(warningCount(undefined)).toBe('unreadable');
  });
});

describe('ratchetEdits (B8)', () => {
  const pkg = (n) => `{\n  "scripts": {\n    "lint": "eslint . --max-warnings ${n}"\n  }\n}\n`;
  const bl = (o) => `${JSON.stringify(o, null, 2)}\n`;
  it('lowers the cap to the warning count, and never raises it', () => {
    const r = ratchetEdits({ pkgText: pkg(17), baselineText: null, measured: {}, warnings: 15 });
    expect(r.pkg).toBe(pkg(15));
    expect(r.lines).toEqual(['lint cap 17 -> 15']);
    expect(ratchetEdits({ pkgText: pkg(17), baselineText: null, measured: {}, warnings: 20 }).pkg).toBeUndefined();
    expect(ratchetEdits({ pkgText: pkg(17), baselineText: null, measured: {}, warnings: 17 }).pkg).toBeUndefined();
  });
  it('leaves the cap alone, and says so, when the output was unreadable', () => {
    const r = ratchetEdits({ pkgText: pkg(17), baselineText: null, measured: {}, warnings: 'unreadable' });
    expect(r.pkg).toBeUndefined();
    expect(r.lines[0]).toMatch(/left alone/);
  });
  it('lowers a ceiling to the measured length, removes an entry at or under 500 or gone, keeps one at its ceiling', () => {
    const baselineText = bl({ a: 900, b: 700, c: 600, d: 800 });
    const r = ratchetEdits({ pkgText: null, baselineText, measured: { a: 880, b: 500, d: 800 }, warnings: 0 });
    expect(JSON.parse(r.baseline)).toEqual({ a: 880, d: 800 });
    expect(r.lines).toEqual(['size-baseline a 900 -> 880', 'size-baseline b 700 -> removed', 'size-baseline c 600 -> removed']);
  });
  it('never raises a ceiling and writes nothing when nothing changes', () => {
    const r = ratchetEdits({ pkgText: pkg(17), baselineText: bl({ a: 900 }), measured: { a: 950 }, warnings: 17 });
    expect(r.baseline).toBeUndefined();
    expect(r.lines).toEqual([]);
  });
});

describe('setSampled (B9)', () => {
  const review = '# r\n\nverdict: attest\nsampled: no\nrun: auto\n\n## x\nsampled: no in the body\n';
  it('changes only the sampled: header line, byte for byte', () => {
    expect(setSampled(review, true)).toBe(review.replace('sampled: no\nrun', 'sampled: yes\nrun'));
    expect(setSampled(setSampled(review, true), false)).toBe(review);
  });
  it('keeps CRLF', () => {
    expect(setSampled('a\r\nsampled: no\r\nb\r\n', true)).toBe('a\r\nsampled: yes\r\nb\r\n');
  });
  it('throws without a sampled: line', () => {
    expect(() => setSampled('verdict: attest\n', true)).toThrow(/sampled/);
  });
});

describe('commitMessage with a note', () => {
  it('puts the note before the trailers', () => {
    expect(commitMessage('s', ['T: x'], 'Resolved the shared counts: y')).toBe('s\n\nResolved the shared counts: y\n\nT: x\n');
    expect(commitMessage('s', [], 'n')).toBe('s\n\nn\n');
  });
});

describe('the remote branch verdicts (§112 B17)', () => {
  const b = 'feat/27-x';
  it('the start stops only when origin has the branch and it holds commits the local one lacks', () => {
    expect(remoteStartVerdict({ branch: b, remoteExists: true, remoteInLocal: false })).toBe(`the other computer pushed to ${b}; bring it here first: git merge --ff-only origin/${b} in the worktree`);
    expect(remoteStartVerdict({ branch: b, remoteExists: true, remoteInLocal: true })).toBeNull();
    expect(remoteStartVerdict({ branch: b, remoteExists: false, remoteInLocal: false })).toBeNull();
  });
  it('the remove step: deleted, skipped, or LEFT with the exact command', () => {
    const cmd = `git push origin --delete ${b}`;
    expect(remoteRemoveVerdict({ branch: b, remoteExists: true, remoteInMain: true, pushOk: true })).toEqual({ text: `deleted origin/${b}`, left: null });
    expect(remoteRemoveVerdict({ branch: b, remoteExists: false })).toEqual({ text: `skipped origin/${b} (origin has no such branch)`, left: null });
    expect(remoteRemoveVerdict({ branch: b, remoteExists: true, remoteInMain: false, pushOk: false }).left).toContain(cmd);
    expect(remoteRemoveVerdict({ branch: b, remoteExists: true, remoteInMain: true, pushOk: false }).left).toBe(`run: ${cmd}`);
    expect(remoteRemoveVerdict({ branch: b, fetched: false, remoteExists: false }).left).toContain(cmd);
  });
});

describe('branchPushVerdict (§127)', () => {
  const push = (status, at, output = 'push-branch: said this\n') => branchPushVerdict({ status, output, at, branch: 'fix/8-x', id: '8' });

  it('is done on status 0, at either point, without the prefix', () => {
    for (const at of ['merge', 'remove']) expect(push(0, at)).toEqual({ kind: 'done', text: 'said this' });
  });

  it('notes an unreachable origin before the merge and leaves both branches at remove', () => {
    expect(push(3, 'merge')).toEqual({ kind: 'note', text: 'origin not reached; the remove step pushes it' });
    expect(push(3, 'remove')).toEqual({
      kind: 'left',
      text: 'kept fix/8-x and origin/fix/8-x: origin not reached',
      left: 'when origin is reachable, run: npm run deliver -- 8 --cleanup',
    });
  });

  it('stops before the merge and leaves at remove on rejected, refused or a killed push', () => {
    for (const status of [1, 2, null]) {
      const before = push(status, 'merge');
      expect(before.kind).toBe('stop');
      expect(before.text).toBe('said this\nNothing was merged. Clear the cause, then re-run: npm run deliver -- 8');
      const after = push(status, 'remove');
      expect(after.kind).toBe('left');
      expect(after.text).toBe('kept fix/8-x and origin/fix/8-x: the push failed');
      expect(after.left).toBe('said this\nthen run: npm run deliver -- 8 --cleanup');
    }
    expect(push(null, 'merge', '').text).toContain('push-branch ended with status null');
  });
});

describe('branchDeleteRefusal (§127)', () => {
  const gitText = [
    "warning: not deleting branch 'feat/8-x' that is not yet merged to",
    "         'refs/remotes/origin/feat/8-x', even though it is merged to HEAD",
    "error: the branch 'feat/8-x' is not fully merged",
    "hint: If you are sure you want to delete it, run 'git branch -D feat/8-x'",
    'hint: Disable this message with "git config advice.forceDeleteBranch false"',
  ].join('\n');

  it('drops a line that names a forced delete without the hint: prefix', () => {
    const t = branchDeleteRefusal({ branch: 'feat/8-x', id: '8', gitText: "error: not fully merged\nIf you are sure you want to delete it, run 'git branch -D feat/8-x'." });
    expect(t).toContain('not fully merged');
    expect(t).not.toMatch(/branch -D/);
  });

  it('keeps what git said, drops its hints and names safe commands only', () => {
    const t = branchDeleteRefusal({ branch: 'feat/8-x', id: '8', gitText });
    expect(t.split('\n')[0]).toBe("git branch -d feat/8-x refused: warning: not deleting branch 'feat/8-x' that is not yet merged to");
    expect(t).not.toMatch(/hint:|branch -D/);
    for (const c of ['git log --oneline main..feat/8-x', 'git branch -vv --list feat/8-x', 'npm run deliver -- 8 --cleanup']) expect(t).toContain(c);
  });
});
