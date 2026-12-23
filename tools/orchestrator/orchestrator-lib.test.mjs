import { describe, expect, it } from 'vitest';
import {
  autoLaunch,
  blockedRow,
  foreignHost,
  foreignOrigin,
  gateAllowed,
  gateWrite,
  lowerWrite,
  buttonsVerdict,
  heldElsewhere,
  nextStep,
  parseCliArgs,
  roleLaunch,
  validId,
  waitingOnOwner,
} from './orchestrator-lib.mjs';

describe('validId', () => {
  it('accepts digits only', () => {
    expect(validId('52')).toBe(true);
    for (const bad of ['', '5a', '-1', '1 2', '../1', '1;2', '--x', 52, null, undefined]) {
      expect(validId(bad)).toBe(false);
    }
  });
});

describe('foreignHost (spec B2)', () => {
  it('accepts this PC own names, with the server port when it is given', () => {
    for (const host of ['localhost:5299', '127.0.0.1:5299', '[::1]:5299', 'LOCALHOST:5299']) {
      expect(foreignHost({ host }, 5299)).toBe(false);
    }
    expect(foreignHost({ host: 'localhost' })).toBe(false);
  });
  it('refuses a foreign name, a missing Host, a lookalike and a wrong or missing port', () => {
    for (const host of ['evil.example', 'evil.example:5299', 'localhost.evil.example:5299', '127.0.0.1.evil:5299', '192.168.1.5:5299', '']) {
      expect(foreignHost({ host }, 5299)).toBe(true);
    }
    expect(foreignHost({ host: undefined }, 5299)).toBe(true);
    expect(foreignHost({ host: 'localhost:5173' }, 5299)).toBe(true);
    expect(foreignHost({ host: 'localhost' }, 5299)).toBe(true);
  });
});

describe('foreignOrigin (spec B2)', () => {
  const host = '127.0.0.1:5299';
  it('allows no Origin and the server own origin', () => {
    expect(foreignOrigin({ host, origin: undefined })).toBe(false);
    expect(foreignOrigin({ host, origin: 'http://127.0.0.1:5299' })).toBe(false);
  });
  it('refuses another site, another port, another scheme, "null" and garbage', () => {
    for (const origin of ['http://evil.example', 'http://127.0.0.1:5173', 'https://127.0.0.1:5299', 'http://localhost:5299', 'null', 'x y']) {
      expect(foreignOrigin({ host, origin })).toBe(true);
    }
  });
});

describe('nextStep (spec B3)', () => {
  const meta = (over) => ({
    type: 'feature',
    status: 'draft',
    intent_accepted: [],
    spec_accepted: [],
    plan_approved: [],
    live_checked: [],
    ...over,
  });
  const D = '2026-10-23';
  const files = { spec: true, plan: true };

  it('draft: the owner accepts the intent', () => {
    expect(nextStep({ metadata: meta({}) })).toEqual({ step: 'Accept the intent', owner: 'owner', gate: 'intent_accepted' });
  });
  it('accepted feature without spec.md: an agent drafts it', () => {
    const metadata = meta({ status: 'accepted', intent_accepted: D });
    expect(nextStep({ metadata, files: {} })).toEqual({ step: 'Draft the spec (/spec)', owner: 'agent' });
  });
  it('spec present, not accepted: the owner accepts it', () => {
    const metadata = meta({ status: 'accepted', intent_accepted: D });
    expect(nextStep({ metadata, files })).toEqual({ step: 'Accept the spec', owner: 'owner', gate: 'spec_accepted' });
  });
  it('spec accepted, no plan.md: an agent drafts it', () => {
    const metadata = meta({ status: 'accepted', intent_accepted: D, spec_accepted: D });
    expect(nextStep({ metadata, files: { spec: true } })).toEqual({ step: 'Draft the plan (/build-plan)', owner: 'agent' });
  });
  it('plan present, not approved: the owner approves it', () => {
    const metadata = meta({ status: 'accepted', intent_accepted: D, spec_accepted: D });
    expect(nextStep({ metadata, files })).toEqual({ step: 'Approve the plan', owner: 'owner', gate: 'plan_approved' });
  });
  it('all gates, no worktree: the owner spawns', () => {
    const metadata = meta({ status: 'accepted', intent_accepted: D, spec_accepted: D, plan_approved: `${D} by-agent` });
    expect(nextStep({ metadata, files, worktree: { exists: false } })).toEqual({ step: 'Spawn the worktree', owner: 'owner' });
  });
  it('all gates, worktree: the implementer builds', () => {
    const metadata = meta({ status: 'in-progress', intent_accepted: D, spec_accepted: D, plan_approved: D });
    expect(nextStep({ metadata, files, worktree: { exists: true, session: 'working' } })).toEqual({
      step: 'Implementer builds, then sets status: in-review',
      owner: 'agent',
    });
  });
  it('a worktree session that needs you beats everything else', () => {
    const metadata = meta({ status: 'in-progress', intent_accepted: D, spec_accepted: D, plan_approved: D });
    expect(nextStep({ metadata, files, worktree: { exists: true, session: 'needs you' } })).toEqual({
      step: 'Answer the waiting session',
      owner: 'owner',
    });
  });
  describe('in-review', () => {
    const metadata = meta({ status: 'in-review', intent_accepted: D, spec_accepted: D, plan_approved: D });
    it('no review yet: /review', () => {
      expect(nextStep({ metadata, files, reviewHeader: {} })).toEqual({ step: 'Run /review', owner: 'agent' });
    });
    it('rework: the agent reworks', () => {
      expect(nextStep({ metadata, files, reviewHeader: { verdict: 'rework' } })).toEqual({
        step: 'Rework the findings, then /review again',
        owner: 'agent',
      });
    });
    it('escalate without diff-read: needed is treated like attest (§104 B7, owner decision, round 1): a live check owed gives the live_checked step', () => {
      for (const header of [
        { verdict: 'escalate', 'live-check': 'owed' },
        { verdict: 'escalate', 'diff-read': 'not-needed', 'live-check': 'owed' },
      ]) {
        expect(nextStep({ metadata, files, reviewHeader: header, liveResult: 'pass' })).toEqual({
          step: 'Approve the live-check result, then record it',
          owner: 'owner',
          gate: 'live_checked',
        });
      }
    });
    it('escalate without diff-read: needed and no live check owed: ship', () => {
      for (const header of [{ verdict: 'escalate' }, { verdict: 'escalate', 'diff-read': 'not-needed', 'live-check': 'not-needed' }]) {
        expect(nextStep({ metadata, files, reviewHeader: header })).toEqual({ step: 'Ship (dry-run first)', owner: 'owner' });
      }
    });
    it('escalate with a live check owed and already recorded: ship', () => {
      const done = meta({ status: 'in-review', intent_accepted: D, spec_accepted: D, plan_approved: D, live_checked: D });
      expect(nextStep({ metadata: done, files, reviewHeader: { verdict: 'escalate', 'live-check': 'owed' } })).toEqual({
        step: 'Ship (dry-run first)',
        owner: 'owner',
      });
    });
    it('escalate with diff-read: needed and a live check owed: read the diff first, with the live_checked gate (§107)', () => {
      expect(
        nextStep({ metadata, files, reviewHeader: { verdict: 'escalate', 'diff-read': 'needed — five hunks', 'live-check': 'owed' }, liveResult: 'pass pending owner' }),
      ).toEqual({
        step: 'Read the diff (the report asks for it), then approve the live-check result and record it',
        owner: 'owner',
        gate: 'live_checked',
      });
    });
    it('escalate with diff-read: needed, live check owed and recorded: ship (§107)', () => {
      const done = meta({ status: 'in-review', intent_accepted: D, spec_accepted: D, plan_approved: D, live_checked: D });
      expect(
        nextStep({ metadata: done, files, reviewHeader: { verdict: 'escalate', 'diff-read': 'needed — x', 'live-check': 'owed' } }),
      ).toEqual({ step: 'Ship (dry-run first)', owner: 'owner' });
    });
    it('escalate with diff-read: needed and no live check owed: the gateless diff read (§107)', () => {
      expect(
        nextStep({ metadata, files, reviewHeader: { verdict: 'escalate', 'diff-read': 'needed — x', 'live-check': 'not-needed' } }),
      ).toEqual({ step: 'Read the diff (the report asks for it)', owner: 'owner' });
    });
    it('attest with diff-read: needed and a live check owed: still the live_checked step (only escalate asks for the diff)', () => {
      expect(
        nextStep({ metadata, files, reviewHeader: { verdict: 'attest', 'diff-read': 'needed — x', 'live-check': 'owed' }, liveResult: 'pass' }),
      ).toEqual({
        step: 'Approve the live-check result, then record it',
        owner: 'owner',
        gate: 'live_checked',
      });
    });
    it('escalate with diff-read: needed and no live-check line: the gateless diff read (§107 round 1)', () => {
      expect(nextStep({ metadata, files, reviewHeader: { verdict: 'escalate', 'diff-read': 'needed — x' } })).toEqual({
        step: 'Read the diff (the report asks for it)',
        owner: 'owner',
      });
    });
    it('live check owed, no result yet (§107 amendment): no gate', () => {
      const h = { verdict: 'escalate', 'diff-read': 'needed — x', 'live-check': 'owed' };
      expect(nextStep({ metadata, files, reviewHeader: h, liveResult: null })).toEqual({
        step: 'Read the diff (the report asks for it); the live check runs next',
        owner: 'owner',
      });
      for (const header of [{ verdict: 'attest', 'live-check': 'owed' }, { verdict: 'escalate', 'live-check': 'owed' }]) {
        expect(nextStep({ metadata, files, reviewHeader: header })).toEqual({ step: 'Run the live check (/live-check)', owner: 'agent' });
      }
    });
    it('live check owed, result fail (§107 amendment): the agent reworks', () => {
      for (const header of [
        { verdict: 'attest', 'live-check': 'owed' },
        { verdict: 'escalate', 'diff-read': 'needed — x', 'live-check': 'owed' },
      ]) {
        expect(nextStep({ metadata, files, reviewHeader: header, liveResult: 'fail' })).toEqual({
          step: 'Rework the live-check finding, then /review again',
          owner: 'agent',
        });
      }
    });
    it('live check owed and recorded, whatever the result: ship', () => {
      const done = { ...metadata, live_checked: D };
      const h = { verdict: 'escalate', 'diff-read': 'needed — x', 'live-check': 'owed' };
      expect(nextStep({ metadata: done, files, reviewHeader: h, liveResult: null })).toEqual({ step: 'Ship (dry-run first)', owner: 'owner' });
    });
    it('attest with a live check owed: the owner records it', () => {
      expect(nextStep({ metadata, files, reviewHeader: { verdict: 'attest', 'live-check': 'owed' }, liveResult: 'pass' })).toEqual({
        step: 'Approve the live-check result, then record it',
        owner: 'owner',
        gate: 'live_checked',
      });
    });
    it('attest, live check done or not needed: ship', () => {
      const shipStep = { step: 'Ship (dry-run first)', owner: 'owner' };
      expect(nextStep({ metadata, files, reviewHeader: { verdict: 'attest', 'live-check': 'not-needed' } })).toEqual(shipStep);
      const done = { ...metadata, live_checked: D };
      expect(nextStep({ metadata: done, files, reviewHeader: { verdict: 'attest', 'live-check': 'owed' } })).toEqual(shipStep);
    });
  });
  it('an adjustment needs only the intent gate', () => {
    const metadata = meta({ type: 'adjustment', status: 'accepted', intent_accepted: D });
    expect(nextStep({ metadata, files: {}, worktree: { exists: false } })).toEqual({ step: 'Spawn the worktree', owner: 'owner' });
  });
  it('done, abandoned, deferred and missing metadata have nothing next', () => {
    expect(nextStep({ metadata: meta({ status: 'done' }) })).toEqual({ step: 'Nothing: done', owner: 'none' });
    expect(nextStep({ metadata: meta({ status: 'abandoned' }) }).owner).toBe('none');
    expect(nextStep({ metadata: meta({ status: 'deferred' }) }).owner).toBe('none');
    expect(nextStep({ metadata: null })).toEqual({ step: 'No metadata.yml', owner: 'none' });
  });
});

describe('gateAllowed (spec B8)', () => {
  const D = '2026-10-23';
  const base = { type: 'feature', status: 'accepted', intent_accepted: D, spec_accepted: [], plan_approved: [], live_checked: [] };
  const ctx = (over = {}) => ({ metadata: base, specExists: true, planExists: true, reviewHeader: {}, ...over });
  const withMeta = (over) => ctx({ metadata: { ...base, ...over } });

  it('intent_accepted: only on a draft', () => {
    expect(gateAllowed('intent_accepted', withMeta({ status: 'draft', intent_accepted: [] })).ok).toBe(true);
    expect(gateAllowed('intent_accepted', withMeta({ status: 'accepted', intent_accepted: [] })).ok).toBe(false);
  });
  it('spec_accepted: needs spec.md and the intent gate', () => {
    expect(gateAllowed('spec_accepted', ctx()).ok).toBe(true);
    expect(gateAllowed('spec_accepted', ctx({ specExists: false })).ok).toBe(false);
    expect(gateAllowed('spec_accepted', withMeta({ intent_accepted: [] })).ok).toBe(false);
  });
  it('plan_approved: needs plan.md, and for a feature the spec gate', () => {
    expect(gateAllowed('plan_approved', withMeta({ spec_accepted: D })).ok).toBe(true);
    expect(gateAllowed('plan_approved', ctx({ metadata: { ...base, spec_accepted: D }, planExists: false })).ok).toBe(false);
    expect(gateAllowed('plan_approved', ctx()).ok).toBe(false); // spec not accepted yet
  });
  it('plan_approved on a fix needs no spec gate', () => {
    const metadata = { type: 'fix', status: 'accepted', intent_accepted: D, plan_approved: [] };
    expect(gateAllowed('plan_approved', ctx({ metadata })).ok).toBe(true);
    expect(gateAllowed('spec_accepted', ctx({ metadata })).ok).toBe(false);
  });
  it('live_checked: only when the current review says owed', () => {
    const owed = { 'live-check': 'owed' };
    expect(gateAllowed('live_checked', ctx({ reviewHeader: owed, liveResult: 'pass' })).ok).toBe(true);
    expect(gateAllowed('live_checked', ctx({ reviewHeader: owed, liveResult: 'pass pending owner' })).ok).toBe(true);
    expect(gateAllowed('live_checked', ctx({ reviewHeader: { 'live-check': 'not-needed' }, liveResult: 'pass' })).ok).toBe(false);
    expect(gateAllowed('live_checked', ctx({ reviewHeader: undefined })).ok).toBe(false);
    expect(gateAllowed('live_checked', ctx({ reviewHeader: {}, liveResult: 'pass' })).ok).toBe(false);
    expect(gateAllowed('live_checked', ctx({ reviewHeader: owed, liveResult: null }))).toEqual({ ok: false, reason: 'no live-check result yet' });
    expect(gateAllowed('live_checked', ctx({ reviewHeader: owed, liveResult: 'fail' }))).toEqual({
      ok: false,
      reason: 'the live-check result is fail',
    });
  });
  it('refuses a gate already recorded or malformed, a terminal intent, and what is not a gate', () => {
    expect(gateAllowed('intent_accepted', withMeta({ status: 'draft' })).ok).toBe(false);
    expect(gateAllowed('spec_accepted', withMeta({ spec_accepted: 'yes' })).ok).toBe(false);
    expect(gateAllowed('spec_accepted', withMeta({ status: 'done' })).ok).toBe(false);
    expect(gateAllowed('merged', ctx()).ok).toBe(false);
    expect(gateAllowed('spec_accepted', { ...ctx(), metadata: null }).ok).toBe(false);
  });
  it('gives a reason when it refuses', () => {
    expect(gateAllowed('spec_accepted', ctx({ specExists: false }))).toEqual({ ok: false, reason: 'there is no spec.md yet' });
  });
});

const STAMP = '2026-10-24T09:05Z eric@desk';
describe('gateWrite (spec B8)', () => {
  const text = [
    '# generated-by: heraklios/intent@0.1.5',
    'id: 52',
    'status: accepted',
    'intent_accepted: 2026-10-23 by-agent    # owner: "accept"',
    'spec_accepted:',
    'plan_approved:    # later',
    'live_checked:',
    '',
  ].join('\n');

  it('sets status: accepted with intent_accepted on a draft, and only then (§58)', () => {
    const draft = text.replace('status: accepted', 'status: draft');
    const has = (t, gate, line) => gateWrite(t, gate, STAMP).split('\n').includes(line);
    expect(has(draft, 'intent_accepted', 'status: accepted')).toBe(true);
    expect(has(draft, 'spec_accepted', 'status: draft')).toBe(true);
    const review = text.replace('status: accepted', 'status: in-review');
    expect(has(review, 'intent_accepted', 'status: in-review')).toBe(true);
    expect(has(text, 'intent_accepted', 'status: accepted')).toBe(true);
  });
  it('sets status on a CRLF draft and on a draft with a comment, and reads a comment on another status as that status', () => {
    const crlf = text.replace('status: accepted', 'status: draft').replace(/\n/g, '\r\n');
    expect(gateWrite(crlf, 'intent_accepted', STAMP)).toContain('status: accepted\r\n');
    const commented = text.replace('status: accepted', 'status: draft    # x');
    expect(gateWrite(commented, 'intent_accepted', STAMP).split('\n')).toContain('status: accepted');
    const other = text.replace('status: accepted', 'status: in-review    # was draft');
    expect(gateWrite(other, 'intent_accepted', STAMP).split('\n')).toContain('status: in-review    # was draft');
  });
  it('replaces only that line with the person\'s stamp', () => {
    expect(gateWrite(text, 'spec_accepted', STAMP)).toBe(
      text.replace('spec_accepted:\n', `spec_accepted: ${STAMP}\n`),
    );
  });
  it('never writes by-agent, and drops the old comment of that line only', () => {
    const out = gateWrite(text, 'plan_approved', STAMP);
    expect(out).toContain(`plan_approved: ${STAMP}\n`);
    expect(out).not.toContain('by-agent    # later');
    expect(out).toContain('intent_accepted: 2026-10-23 by-agent    # owner: "accept"');
  });
  it('keeps CRLF endings', () => {
    const crlf = text.replace(/\n/g, '\r\n');
    expect(gateWrite(crlf, 'live_checked', STAMP)).toBe(crlf.replace('live_checked:\r\n', `live_checked: ${STAMP}\r\n`));
  });
  it('refuses a non-gate key, a bare date, a by-agent value, a stamp without a person and a missing line', () => {
    expect(() => gateWrite(text, 'status', STAMP)).toThrow(/not a gate/);
    for (const bad of ['2026-10-24', '2026-10-24 by-agent', '2026-10-24T09:05Z by-agent eric@desk', '2026-10-24T09:05Z', '2026-10-24T09:05 eric@desk']) {
      expect(() => gateWrite(text, 'spec_accepted', bad), bad).toThrow(/YYYY-MM-DDTHH:MMZ <handle>@<computer>/);
    }
    expect(() => gateWrite('id: 1\n', 'spec_accepted', STAMP)).toThrow(/no spec_accepted line/);
  });
});

describe('roleLaunch (spec B5)', () => {
  const args = { id: '52', slug: 'orchestrator-ui', worktreePath: 'C:/wt/52-orchestrator-ui', mainPath: 'C:/repo', branch: 'feat/52-orchestrator-ui', port: 5252 };
  it('reviewer and auto run in the main checkout with the skill command', () => {
    expect(roleLaunch('reviewer', args)).toEqual({ cwd: 'C:/repo', prompt: '/review 52' });
    expect(roleLaunch('auto', args)).toEqual({ cwd: 'C:/repo', prompt: '/auto 52' });
    expect('agent' in roleLaunch('reviewer', args) || 'agent' in roleLaunch('auto', args)).toBe(false);
  });
  it('implementer runs in the worktree with the brief', () => {
    const out = roleLaunch('implementer', { ...args, brief: 'BRIEF TEXT' });
    expect(out.cwd).toBe('C:/wt/52-orchestrator-ui');
    expect(out.agent).toBe('heraklios-implementer'); // the real agent, as /spawn runs it (F5)
    expect(out.prompt).toContain('intent §52 (orchestrator-ui)');
    expect(out.prompt).toContain('on branch feat/52-orchestrator-ui');
    expect(out.prompt).toContain('Its dev port is 5252.');
    expect(out.prompt).toContain('intents/52-orchestrator-ui/');
    expect(out.prompt).toContain('leave the main checkout C:/repo alone');
    expect(out.prompt.endsWith('\nBRIEF TEXT')).toBe(true);
  });
  it('implementer without a worktree is refused', () => {
    expect(() => roleLaunch('implementer', { ...args, worktreePath: undefined })).toThrow(/no worktree/);
  });
  it('refuses an unknown role and a non-digit id', () => {
    for (const role of ['shell', 'coordinator', '', undefined, 'Auto']) expect(() => roleLaunch(role, args)).toThrow(/unknown role/);
    for (const id of ['5a', '', '52 --x', '../52']) expect(() => roleLaunch('auto', { ...args, id })).toThrow(/invalid intent id/);
  });
});

describe('waitingOnOwner (spec B3)', () => {
  it('puts a session that needs you first, then the owner steps, then the rest, each by id', () => {
    const e = (id, owner, session) => ({ id: String(id), next: { owner }, session });
    const out = waitingOnOwner([e(9, 'agent'), e(30, 'owner'), e(12, 'owner'), e(40, 'agent', 'needs you'), e(5, 'none')]);
    expect(out.map((x) => x.id)).toEqual(['40', '12', '30', '5', '9']);
  });
  it('does not change its input', () => {
    const input = [{ id: '2', next: { owner: 'agent' } }, { id: '1', next: { owner: 'owner' } }];
    waitingOnOwner(input);
    expect(input.map((x) => x.id)).toEqual(['2', '1']);
  });
});

describe('parseCliArgs (spec B1)', () => {
  it('defaults to 5299 and takes --port in both forms', () => {
    expect(parseCliArgs([])).toEqual({ port: 5299 });
    expect(parseCliArgs(['--port', '6000'])).toEqual({ port: 6000 });
    expect(parseCliArgs(['--port=6001'])).toEqual({ port: 6001 });
  });
  it('refuses a bad port, a missing value and any other argument', () => {
    for (const argv of [['--port'], ['--port', 'x'], ['--port', '0'], ['--port', '70000'], ['--port=1e3'], ['--host', '0.0.0.0'], ['5299']]) {
      expect(() => parseCliArgs(argv), argv.join(' ')).toThrow();
    }
  });
});

describe('autoLaunch and the holder (§110 B10)', () => {
  it('is refused with the holder text, whatever the stop, and unchanged without one', () => {
    const reason = '§52 is held by eric@laptop. To take it over: npm run hold -- 52';
    expect(autoLaunch(null, '52', reason)).toEqual({ allowed: false, reason });
    expect(autoLaunch('spec drafted', '52', reason).allowed).toBe(false);
    expect(autoLaunch(null, '52', null).allowed).toBe(true);
    expect(autoLaunch(null, '52').allowed).toBe(true);
  });
});

describe('autoLaunch: what an Auto click can resume (F13)', () => {
  it('starts, or resumes a closed session, with no stop recorded', () => {
    for (const none of [null, undefined, '', '  ']) {
      const r = autoLaunch(none, '52');
      expect(r.allowed).toBe(true);
      expect(r.confirmText).toContain('/auto 52');
      expect(r.confirmText).toContain('plan_approved');
      expect(r.confirmText).toContain('It starts a run'); // blank text is no stop, not a cause to clear
    }
  });
  it('an escalate stop: the click also means "I have read the report (and the diff, if it asks for one)"', () => {
    const r = autoLaunch('escalate, owner reads the diff', '52');
    expect(r.allowed).toBe(true);
    expect(r.confirmText).toContain('I have read the report (and the diff, if it asks for one)');
  });
  it('a live check mismatch stop (§104 B17): allowed, and the run redoes the step that stopped', () => {
    const r = autoLaunch('live check mismatch', '52');
    expect(r.allowed).toBe(true);
    expect(r.confirmText).toContain('The run stopped at "live check mismatch"');
    expect(r.confirmText).toContain('the run redoes the step that stopped');
  });
  it('spec drafted and live check owed: tells the owner to record the gate first', () => {
    const spec = autoLaunch('spec drafted, waiting for spec_accepted', '52');
    expect(spec.allowed).toBe(true);
    expect(spec.confirmText).toContain('spec_accepted');
    const live = autoLaunch('live check owed', '52');
    expect(live.allowed).toBe(true);
    expect(live.confirmText).toContain('live_checked');
    expect(live.confirmText).toContain('once you have approved the live-check result');
  });
  it('ready for /deliver re-runs the dry-run and never ships', () => {
    const r = autoLaunch('ready for /deliver', '52');
    expect(r.allowed).toBe(true);
    expect(r.confirmText).toContain('dry-run');
  });
  it('a cleared cause (red verify and the like) is allowed, naming the cause', () => {
    const r = autoLaunch('red verify', '52');
    expect(r.allowed).toBe(true);
    expect(r.confirmText).toContain('red verify');
  });
  it('a stop that needs the owner answer is refused with the terminal instruction', () => {
    for (const stop of [
      'spec questions',
      'decision needed',
      'spec or plan amendment needed',
      'critical finding',
      'plan exists unapproved, owner decides',
      'plan found the spec incomplete',
    ]) {
      const r = autoLaunch(stop, '52');
      expect(r.allowed, stop).toBe(false);
      expect(r.reason, stop).toContain('coordinator terminal');
      expect(r.reason, stop).toContain('/auto 52');
      expect(r.confirmText, stop).toBeUndefined();
    }
  });
  it('out of rounds is refused: the intent continues by hand', () => {
    const r = autoLaunch('out of rounds, open findings below', '52');
    expect(r.allowed).toBe(false);
    expect(r.reason).toContain('by hand');
  });
});

describe('autoLaunch and the blocker stops (§71 B16)', () => {
  it.each(['blocked by 3', 'blocked by 13', 'blocked_by record broken'])('allows %s, and the confirm says what the run does', (stop) => {
    const r = autoLaunch(stop, '52');
    expect(r.allowed, stop).toBe(true);
    expect(r.confirmText).toContain('/auto 52');
    expect(r.confirmText).toContain('every blocked_by intent is merged into main');
    expect(r.confirmText).toContain('blocked_by record is fixed');
    expect(r.confirmText).toContain('stops again');
    expect(r.confirmText).not.toContain('Click only if you have cleared that cause');
  });
});

describe('blockedRow (§71 B14)', () => {
  const row = (over) => ({ blocked_by: [], blocked_by_open: [], ...over });
  it('is empty when nothing open blocks the intent', () => {
    expect(blockedRow(row({}))).toEqual({ text: '', reasons: [] });
    expect(blockedRow(row({ blocked_by: [{ id: 2, reason: 'x' }] }))).toEqual({ text: '', reasons: [] });
    expect(blockedRow({})).toEqual({ text: '', reasons: [] });
  });
  it('gives the queue text, direct blockers first and the further ones in brackets', () => {
    const r = blockedRow(row({ blocked_by: [{ id: 3, reason: 'needs it' }, { id: 5, reason: '' }], blocked_by_open: [3, 5, 2] }));
    expect(r.text).toBe('blocked by §3, §5 (§2)');
    expect(r.reasons).toEqual(['§3: needs it']);
  });
  it('a cleared direct blocker is not shown', () => {
    const r = blockedRow(row({ blocked_by: [{ id: 2, reason: 'a' }, { id: 3, reason: 'b' }], blocked_by_open: [3] }));
    expect(r).toEqual({ text: 'blocked by §3', reasons: ['§3: b'] });
  });
});

describe('held elsewhere (§112 B16)', () => {
  const REASON = 'Held by eric@new-lenovo: work there, or hand it over (npm run hold -- 27)';
  const row = { id: 27, status: 'in-progress', where: 'elsewhere', holder: 'eric@new-lenovo' };
  it('gives the reason for an open intent held elsewhere, null otherwise', () => {
    expect(heldElsewhere(row)).toBe(REASON);
    expect(heldElsewhere({ ...row, where: 'here' })).toBeNull();
    expect(heldElsewhere({ ...row, where: null })).toBeNull();
    expect(heldElsewhere({ ...row, status: 'done' })).toBeNull();
  });
  it('the next step is that reason, owner none, ahead of every other step', () => {
    const metadata = { status: 'accepted', intent_accepted: '' };
    expect(nextStep({ metadata, worktree: { exists: false }, held: REASON })).toEqual({ step: REASON, owner: 'none' });
    expect(nextStep({ metadata, worktree: { exists: false } }).owner).not.toBe('none');
  });
  it('all seven buttons are off with the reason, or all on', () => {
    const off = buttonsVerdict(row);
    expect(Object.keys(off)).toEqual(['spawn', 'remove', 'auto', 'implementer', 'reviewer', 'gate', 'ship']);
    for (const v of Object.values(off)) expect(v).toEqual({ allowed: false, reason: REASON });
    for (const v of Object.values(buttonsVerdict({ ...row, where: 'here' }))) expect(v.allowed).toBe(true);
  });
  it('the implementer brief names the one allowed push', () => {
    const { prompt } = roleLaunch('implementer', { id: '27', slug: 'x', worktreePath: 'C:/wt', mainPath: 'C:/repo' });
    expect(prompt).toContain('npm run push-branch -- <id>');
    expect(prompt).toContain('never a raw `git push`');
  });
});

describe('autoLaunch and the autonomy level (§116)', () => {
  it('refuses a delivered stop and says to push main', () => {
    const r = autoLaunch('delivered, push pending', '116');
    expect(r.allowed).toBe(false);
    expect(r.reason).toMatch(/push main/);
  });
  it('adds the level to the confirm only at deliver (G6)', () => {
    expect(autoLaunch('live check owed', '116', null, 'deliver').confirmText).toMatch(/autonomy: deliver: the run may record the live check and merge into local main, and it does not push/);
    expect(autoLaunch('live check owed', '116', null, 'supervised').confirmText).not.toMatch(/autonomy/);
    expect(autoLaunch('live check owed', '116').confirmText).not.toMatch(/autonomy/);
  });
});

describe('gateWrite with a level, and lowerWrite (§116 AC11)', () => {
  const text = ['id: 52', 'status: draft', 'review_tier:', 'intent_accepted:', 'spec_accepted:', 'live_checked:', ''].join('\n');
  it('writes both lines in one text, the level after review_tier, only with intent_accepted', () => {
    const out = gateWrite(text, 'intent_accepted', STAMP, { autonomy: 'deliver' });
    expect(out.split('\n')).toEqual(['id: 52', 'status: accepted', 'review_tier:', `autonomy: deliver ${STAMP}`, `intent_accepted: ${STAMP}`, 'spec_accepted:', 'live_checked:', '']);
    expect(gateWrite(text, 'intent_accepted', STAMP, { autonomy: 'supervised' })).toBe(gateWrite(text, 'intent_accepted', STAMP));
    expect(gateWrite(text, 'intent_accepted', STAMP)).not.toMatch(/autonomy/);
  });
  it('throws for any other gate or any other level', () => {
    for (const gate of ['spec_accepted', 'plan_approved', 'live_checked']) expect(() => gateWrite(text, gate, STAMP, { autonomy: 'deliver' })).toThrow(/only with intent_accepted/);
    for (const level of ['full', 'by-auto', '', 'DELIVER']) expect(() => gateWrite(text, 'intent_accepted', STAMP, { autonomy: level })).toThrow(/supervised or deliver/);
  });
  it('lowerWrite empties a by-auto live_checked and keeps a person\u2019s (A3)', () => {
    const raised = gateWrite(text, 'intent_accepted', STAMP, { autonomy: 'deliver' });
    const byAuto = raised.replace('live_checked:', `live_checked: 2026-10-25T09:00Z by-auto eric@desk    # evidence`);
    expect(lowerWrite(byAuto, STAMP).split('\n')).toContain('live_checked:');
    const person = raised.replace('live_checked:', `live_checked: ${STAMP}    # said by-auto once`);
    expect(lowerWrite(person, STAMP)).toContain(`live_checked: ${STAMP}    # said by-auto once`);
  });
  it('lowerWrite refuses a record main has booked: the delivery needs its level and its approval (round 4 F6)', () => {
    const booked = ['status: done', `autonomy: deliver ${STAMP}`, 'live_checked: 2026-10-24T09:00Z by-auto tester@desk', 'merged: abc1234', ''].join('\n');
    expect(() => lowerWrite(booked, STAMP)).toThrow(/already delivered/);
  });
  it('lowerWrite writes supervised with the comment, and refuses unless the level is deliver', () => {
    const raised = gateWrite(text, 'intent_accepted', STAMP, { autonomy: 'deliver' });
    const out = lowerWrite(raised, '2026-10-25T10:00Z eric@laptop');
    expect(out.split('\n')).toContain(`autonomy: supervised    # lowered by eric@laptop (orchestrator), was deliver ${STAMP}`);
    expect(() => lowerWrite(out, STAMP)).toThrow(/nothing to lower/);
    expect(() => lowerWrite(text, STAMP)).toThrow(/nothing to lower/);
    expect(() => lowerWrite(raised, '2026-10-25')).toThrow(/YYYY-MM-DDTHH:MMZ/);
  });
});
