import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createHandler } from './server.mjs';

const ROOT = 'C:/repo';
const WT = 'C:/wt/52-orch';
const PORT = 5299;
const HOST = `127.0.0.1:${PORT}`;
const ORIGIN = `http://${HOST}`;
const script = (name, ...args) => [process.execPath, join(ROOT, 'scripts', name), ...args];

const norm = (p) => p.replace(/\\/g, '/');

/** A fake runner: records every call as `[file, ...args]` plus cwd, answers by a replaceable function. */
function fakeRunner(answer = () => ({ code: 0, stdout: '', stderr: '' })) {
  const calls = [];
  const runner = {
    calls,
    answer,
    /** Calls that are not the page's reads (queue, sessions, inbox): what a write route ran. */
    writes: () => calls.filter((c) => !/(queue|sessions|inbox)\.mjs$/.test(String(c.cmd[1]))),
    async run(file, args, opts) {
      calls.push({ cmd: [file, ...args], cwd: opts.cwd });
      return runner.answer(file, args, opts);
    },
  };
  return runner;
}

function fakeFs(files = {}) {
  const map = new Map(Object.entries(files).map(([k, v]) => [norm(k), v]));
  const writes = [];
  return {
    map,
    writes,
    async readFile(p) {
      return map.get(norm(p)) ?? null;
    },
    async exists(p) {
      return map.has(norm(p));
    },
    async writeFile(p, text) {
      writes.push([norm(p), text]);
      map.set(norm(p), text);
    },
  };
}

const metaText = (over = {}) =>
  Object.entries({
    id: '52',
    slug: 'orch',
    type: 'feature',
    status: 'accepted',
    intent_accepted: '2026-10-23 by-agent',
    spec_accepted: '',
    plan_approved: '',
    live_checked: '',
    ...over,
  })
    .map(([k, v]) => `${k}: ${v}`)
    .join('\n') + '\n';

const QUEUE = {
  inFlight: [{ id: 52, slug: 'orch', title: 'Orch', type: 'feature', status: 'accepted', gates: 'I--', auto: '', source: 'branch', merged: null }],
  queued: [{ id: 29, slug: 'grid', title: 'Grid', type: 'feature', status: 'draft', gates: '---', auto: '', source: 'main', merged: null }],
  shipped: [{ id: 51, slug: 'army', title: 'Army', type: 'feature', status: 'done', gates: 'ISP', auto: '', source: 'main', merged: 'ba52638' }],
};
const INBOX = [{ id: 52, title: 'Orch', stop: 'spec drafted, waiting for spec_accepted', kind: 'spec-gate', answer: 'spec accepted 52', rank: 3 }];
const SESSIONS = [
  { id: '52', branch: 'feat/52-orch', path: WT, status: 'accepted', session: { state: 'working', since: null, ageSeconds: null, detail: '' } },
];

/** Answers queue/sessions --json like the scripts do; everything else succeeds with no output. */
const scriptsAnswer = (queue = QUEUE, sessions = SESSIONS, inbox = INBOX) => (file, args) => {
  const name = args[0] ?? '';
  if (name.endsWith('queue.mjs')) return { code: 0, stdout: JSON.stringify(queue), stderr: '' };
  if (name.endsWith('sessions.mjs')) return { code: 0, stdout: JSON.stringify(sessions), stderr: '' };
  if (name.endsWith('inbox.mjs')) return { code: 0, stdout: JSON.stringify(inbox), stderr: '' };
  return { code: 0, stdout: 'ok-out', stderr: '' };
};

const NOW = () => new Date('2026-10-24T09:05:41Z');
const ME = { ok: true, who: 'eric@desk' };
const STAMP = '2026-10-24T09:05Z eric@desk';

function setup({ files, answer, sessions, now, whoami } = {}) {
  const runner = fakeRunner(answer ?? scriptsAnswer());
  const fs = fakeFs({
    [`${WT}/intents/52-orch/metadata.yml`]: metaText(),
    [`${WT}/intents/52-orch/spec.md`]: 'spec',
    [`${ROOT}/intents/29-grid/metadata.yml`]: metaText({ id: '29', slug: 'grid', status: 'draft', intent_accepted: '' }),
    'C:/pub/index.html': '<html></html>',
    'C:/pub/app.js': 'x',
    'C:/pub/level-choice.js': 'z',
    'C:/pub/style.css': 'y',
    ...files,
  });
  const handle = createHandler({ runner, fs, sessions, root: ROOT, port: PORT, publicDir: 'C:/pub', now: now ?? NOW, whoami: whoami ?? (() => ME) });
  return { runner, fs, handle };
}

const get = (url, over = {}) => ({ method: 'GET', url, host: HOST, ...over });
const post = (url, body, over = {}) => ({ method: 'POST', url, host: HOST, origin: ORIGIN, body: body === undefined ? undefined : JSON.stringify(body), ...over });
const payload = (res) => JSON.parse(res.body);

describe('Host and Origin (spec B2, AC3)', () => {
  const routes = [
    get('/api/state'),
    get('/'),
    get('/api/sessions'),
    post('/api/spawn/52'),
    post('/api/remove/52'),
    post('/api/gate/29/intent_accepted'),
    post('/api/ship/52?dry=1'),
    post('/api/ship/52', { live: 'x' }),
    post('/api/sessions', { role: 'auto', id: '52' }),
  ];

  it('answers 403 and runs nothing for a foreign Host on every route', async () => {
    for (const hostile of ['evil.example', `evil.example:${PORT}`, 'localhost:5173', 'localhost']) {
      for (const r of routes) {
        const { runner, fs, handle } = setup();
        const res = await handle({ ...r, host: hostile });
        expect(res.status, `${r.method} ${r.url} ${hostile}`).toBe(403);
        expect(runner.calls).toEqual([]);
        expect(fs.writes).toEqual([]);
      }
    }
  });

  it('answers 403 for a foreign Origin with a matching Host, running nothing', async () => {
    for (const r of routes) {
      const { runner, fs, handle } = setup();
      const res = await handle({ ...r, origin: 'http://evil.example' });
      expect(res.status, `${r.method} ${r.url}`).toBe(403);
      expect(runner.calls).toEqual([]);
      expect(fs.writes).toEqual([]);
    }
  });

  it('answers 403 for a POST without any Origin, running nothing', async () => {
    for (const r of routes.filter((x) => x.method === 'POST')) {
      const { runner, handle } = setup();
      expect((await handle({ ...r, origin: undefined })).status, r.url).toBe(403);
      expect(runner.calls).toEqual([]);
    }
  });

  it('refuses other methods', async () => {
    const { runner, handle } = setup();
    expect((await handle({ method: 'DELETE', url: '/api/spawn/52', host: HOST, origin: ORIGIN })).status).toBe(405);
    expect(runner.calls).toEqual([]);
  });
});

describe('ids and gates are validated before anything runs', () => {
  it('answers 400 for a non-digit id on spawn, remove, gate and ship', async () => {
    for (const bad of ['5a', '52%20--x', 'x', '5.2', '52;ls']) {
      for (const url of [`/api/spawn/${bad}`, `/api/remove/${bad}`, `/api/gate/${bad}/plan_approved`, `/api/ship/${bad}?dry=1`, `/api/ship/${bad}`]) {
        const { runner, handle } = setup();
        expect((await handle(post(url, {}))).status, url).toBe(400);
        expect(runner.calls).toEqual([]);
      }
    }
  });
  it('answers 400 for a key that is not a gate', async () => {
    const { runner, handle } = setup();
    expect((await handle(post('/api/gate/52/status'))).status).toBe(400);
    expect(runner.calls).toEqual([]);
  });
});

describe('spawn and remove (spec B4)', () => {
  it('runs exactly node scripts/spawn-intent.mjs <id> in the main checkout', async () => {
    const { runner, handle } = setup();
    const res = await handle(post('/api/spawn/52'));
    expect(runner.writes()).toEqual([{ cmd: script('spawn-intent.mjs', '52'), cwd: ROOT }]);
    expect(payload(res)).toEqual({ ok: true, code: 0, output: 'ok-out' });
  });
  it('remove adds --remove as its own argument', async () => {
    const { runner, handle } = setup();
    await handle(post('/api/remove/52'));
    expect(runner.writes()).toEqual([{ cmd: script('spawn-intent.mjs', '52', '--remove'), cwd: ROOT }]);
  });
  it('remove is refused while a session runs on the intent, spawn is not', async () => {
    const { runner, handle } = setup({ sessions: { runningFor: (id) => id === '52' } });
    expect((await handle(post('/api/remove/52'))).status).toBe(409);
    expect(runner.calls).toEqual([]);
    expect((await handle(post('/api/spawn/52'))).status).toBe(200);
  });
  it('reports a script failure with its output instead of hiding it', async () => {
    const { handle } = setup({ answer: (f, a) => (a[0].endsWith('spawn-intent.mjs') ? { code: 1, stdout: '', stderr: 'refused: unmerged' } : scriptsAnswer()(f, a)) });
    expect(payload(await handle(post('/api/remove/52')))).toEqual({ ok: false, code: 1, output: 'refused: unmerged' });
  });
  it('allows one write at a time per intent, and a different intent meanwhile', async () => {
    let release;
    const gate = new Promise((r) => (release = r));
    const { runner, handle } = setup({
      answer: async (f, a) => {
        await gate;
        return scriptsAnswer()(f, a);
      },
    });
    const first = handle(post('/api/spawn/52'));
    await Promise.resolve();
    expect((await handle(post('/api/spawn/52'))).status).toBe(409);
    const other = handle(post('/api/spawn/53'));
    release();
    expect((await first).status).toBe(200);
    expect((await other).status).toBe(200);
    expect(runner.writes().map((c) => c.cmd.at(-1))).toEqual(['52', '53']);
  });
});

describe('GET /api/state (spec B3)', () => {
  it('carries origin/main moving from the main row of sessions --json, in the same two script calls (§113 B16)', async () => {
    const moved = { ahead: 2, deliveries: [{ id: '60', who: 'eric@new-lenovo' }], ageSeconds: 120 };
    const main = { id: null, branch: 'main', path: ROOT, status: null, originMain: moved, session: { state: 'no events', since: null, ageSeconds: null, detail: '' } };
    const { runner, handle } = setup({ answer: scriptsAnswer(QUEUE, [...SESSIONS, main]) });
    const body = payload(await handle(get('/api/state')));
    expect(body.originMain).toEqual(moved);
    expect(body.originMainLine).toBe('origin/main moved: +2 (§60 delivered by eric@new-lenovo), fetched 2 min ago — npm run deliver brings main up to date, or git merge --ff-only origin/main');
    expect(runner.calls).toHaveLength(3); // queue, sessions, inbox: nothing added
    expect(Array.isArray(body.worktrees)).toBe(true);
    const quiet = payload(await setup().handle(get('/api/state')));
    expect(quiet.originMain).toBeNull();
    expect(quiet.originMainLine).toBeNull();
  });

  it('runs queue --json and sessions --json and derives each next step, the owner first', async () => {
    const { runner, handle } = setup();
    const res = await handle(get('/api/state'));
    expect(runner.calls.map((c) => c.cmd).sort()).toEqual([script('queue.mjs', '--json', '--no-fetch'), script('sessions.mjs', '--json', '--no-fetch'), script('inbox.mjs', '--json', '--no-merge-check')].sort());
    const body = payload(res);
    expect(body.inbox).toEqual(INBOX); // the page shows what inbox.mjs says, not a copy of its own (§115 B9)
    expect(body.intents.map((i) => [i.id, i.next.step, i.next.owner])).toEqual([
      [29, 'Accept the intent', 'owner'],
      [52, 'Accept the spec', 'owner'],
      [51, 'Nothing: done', 'none'],
    ]);
    expect(body.intents.find((i) => i.id === 52).worktree).toEqual({ exists: true, path: WT, branch: 'feat/52-orch', session: 'working' });
  });
  it('builds rows from the queue groups only: the problems list is no group, and rides on the state (§71 B13)', async () => {
    const lines = ['blocked_by cycle: §15 -> §17 -> §15.', '§18: blocked_by names §99, which is on no branch.'];
    const { handle } = setup({ answer: scriptsAnswer({ ...QUEUE, problems: lines }) });
    const body = payload(await handle(get('/api/state')));
    expect(body.intents.map((i) => i.id)).toEqual([29, 52, 51]);
    expect(body.intents.every((i) => typeof i.id === 'number' && i.group !== 'problems')).toBe(true);
    expect(body.problems).toEqual(lines);
    const blocked = { ...QUEUE, queued: [{ ...QUEUE.queued[0], blocked_by: [{ id: 52, reason: 'needs it' }], blocked_by_open: [52, 7] }] };
    const row = payload(await setup({ answer: scriptsAnswer(blocked) }).handle(get('/api/state'))).intents.find((i) => i.id === 29);
    expect(row.blocked).toEqual({ text: 'blocked by §52 (§7)', reasons: ['§52: needs it'] });
    const without = payload(await setup().handle(get('/api/state')));
    expect(without.problems).toEqual([]);
  });
  it('shows an intent as needs you when the session manager holds a pending request, first in the list', async () => {
    const live = [
      { sid: 's1', intent: '29', state: 'needs you' }, // a reviewer or auto session: no hook event reaches its row
      { sid: 's2', intent: '52', state: 'running' },
    ];
    const { handle } = setup({ sessions: { runningFor: () => false, list: () => live } });
    const body = payload(await handle(get('/api/state')));
    expect(body.intents.map((i) => [i.id, i.session, i.next.step])).toEqual([
      [29, 'needs you', 'Answer the waiting session'],
      [52, 'running', 'Accept the spec'], // a live manager session wins over the hook log's "working" (§58)
      [51, null, 'Nothing: done'],
    ]);
    live[1].state = 'needs you'; // wins over the hook log for an intent with a worktree
    const again = payload(await handle(get('/api/state')));
    const row = again.intents.find((i) => i.id === 52);
    expect([row.session, row.worktree.session, row.next.step]).toEqual(['needs you', 'needs you', 'Answer the waiting session']);
  });
  it('shows a running manager session over the hook log, and only live states count', async () => {
    const hook = [{ ...SESSIONS[0], session: { state: 'not started', since: null, ageSeconds: null, detail: '' } }];
    const live = [{ sid: 's1', intent: '52', state: 'running' }];
    const { handle } = setup({ answer: scriptsAnswer(QUEUE, hook), sessions: { runningFor: () => false, list: () => live } });
    const row = async (id = 52) => payload(await handle(get('/api/state'))).intents.find((i) => i.id === id);
    const running = await row();
    expect([running.session, running.worktree.session]).toEqual(['running', 'running']);
    for (const dead of ['stopped', 'done', 'error']) {
      live[0].state = dead;
      expect((await row()).session).toBe('not started');
    }
    live[0].state = 'running';
    live.push({ sid: 's2', intent: '52', state: 'needs you' }, { sid: 's3', intent: '29', state: 'stopped' });
    expect((await row()).session).toBe('needs you'); // needs you beats running
    live.splice(1, 1);
    expect((await row(29)).session).toBeNull(); // another intent's running session does not leak
  });
  it('reports a failing script as 500 with its message', async () => {
    const { handle } = setup({ answer: () => ({ code: 1, stdout: '', stderr: 'boom' }) });
    const res = await handle(get('/api/state'));
    expect(res.status).toBe(500);
    expect(payload(res).error).toContain('boom');
  });
});

describe('gate buttons (spec B8)', () => {
  it('writes the stamp on the worktree metadata.yml and commits only that file', async () => {
    const { runner, fs, handle } = setup();
    const res = await handle(post('/api/gate/52/spec_accepted'));
    expect(payload(res)).toEqual({ ok: true, output: '§52: spec_accepted recorded (orchestrator)' });
    expect(fs.writes).toEqual([[`${WT}/intents/52-orch/metadata.yml`, metaText({ spec_accepted: STAMP })]]);
    const rel = 'intents/52-orch/metadata.yml';
    const gitCalls = runner.calls.filter((c) => c.cmd[0] === 'git');
    expect(gitCalls).toEqual([
      { cmd: ['git', 'add', '--', rel], cwd: WT },
      { cmd: ['git', 'commit', '-m', '§52: spec_accepted recorded (orchestrator)', '--', rel], cwd: WT },
    ]);
    expect(gitCalls.some((c) => c.cmd.includes('--author') || c.cmd.some((a) => /Co-Authored/.test(a)))).toBe(false);
  });
  it('refuses with whoami\'s message, writing and committing nothing, when this clone is unknown', async () => {
    const { runner, fs, handle } = setup({ whoami: () => ({ ok: false, error: 'This clone has no computer name.' }) });
    const res = await handle(post('/api/gate/52/spec_accepted'));
    expect(res.status).toBe(409);
    expect(payload(res).error).toBe('This clone has no computer name.');
    expect(fs.writes).toEqual([]);
    expect(runner.calls.filter((c) => c.cmd[0] === 'git')).toEqual([]);
  });
  it('writes on main, in the main checkout, for an intent without a branch', async () => {
    const { runner, fs, handle } = setup();
    await handle(post('/api/gate/29/intent_accepted'));
    expect(fs.writes).toEqual([[`${ROOT}/intents/29-grid/metadata.yml`, metaText({ id: '29', slug: 'grid', status: 'accepted', intent_accepted: STAMP })]]);
    expect(runner.calls.filter((c) => c.cmd[0] === 'git').map((c) => c.cwd)).toEqual([ROOT, ROOT]);
  });
  it('refuses a gate whose precondition fails, writing and committing nothing', async () => {
    const { runner, fs, handle } = setup();
    const res = await handle(post('/api/gate/52/plan_approved')); // spec not accepted, no plan.md
    expect(res.status).toBe(409);
    expect(payload(res).error).toBe('spec_accepted comes first');
    expect(fs.writes).toEqual([]);
    expect(runner.calls.filter((c) => c.cmd[0] === 'git')).toEqual([]);
  });
  it('refuses a gate already recorded', async () => {
    const { fs, handle } = setup();
    expect((await handle(post('/api/gate/52/intent_accepted'))).status).toBe(409);
    expect(fs.writes).toEqual([]);
  });
  it('records live_checked only when the review says owed', async () => {
    const files = { [`${WT}/intents/52-orch/review.md`]: 'verdict: attest\nlive-check: owed\n\n## Live check\n- result: pass\n' };
    const { fs, handle } = setup({ files });
    expect((await handle(post('/api/gate/52/live_checked'))).status).toBe(200);
    expect(fs.writes[0][1]).toContain(`live_checked: ${STAMP}\n`);
    const plain = setup();
    expect((await plain.handle(post('/api/gate/52/live_checked'))).status).toBe(409);
  });
  it('records live_checked over an approval the queue says does not count (§116 F2)', async () => {
    const stale = metaText({ intent_accepted: '2026-10-23', spec_accepted: '2026-10-23', plan_approved: '2026-10-23', live_checked: '2026-10-01 eric@desk', status: 'in-review' });
    const files = { [`${WT}/intents/52-orch/plan.md`]: 'plan', [`${WT}/intents/52-orch/metadata.yml`]: stale, [`${WT}/intents/52-orch/review.md`]: 'verdict: attest\nlive-check: owed\n\n## Live check\n\nresult: pass\n' };
    expect((await setup({ files }).handle(post('/api/gate/52/live_checked'))).status).toBe(409);
    const queue = { ...QUEUE, inFlight: [{ ...QUEUE.inFlight[0], status: 'in-review', approval_void: true }] };
    const { fs, handle } = setup({ files, answer: scriptsAnswer(queue) });
    const state = payload(await handle(get('/api/state')));
    expect(state.intents.find((i) => i.id === 52).next.gate).toBe('live_checked');
    expect((await handle(post('/api/gate/52/live_checked'))).status).toBe(200);
    expect(fs.writes[0][1]).toContain(`live_checked: ${STAMP}\n`);
  });

  it('reads and writes main\u2019s record while it speaks for the intent (§116 F8)', async () => {
    const queue = { ...QUEUE, inFlight: [{ ...QUEUE.inFlight[0], status: 'in-review', main_speaks: true }] };
    const main = metaText({ intent_accepted: '2026-10-23', spec_accepted: '2026-10-23', plan_approved: '2026-10-23', status: 'in-review', auto_authorized: '2026-10-24 eric@desk', auto_stopped: 'red verify after the auto merge' });
    const files = { [`${ROOT}/intents/52-orch/metadata.yml`]: main, [`${ROOT}/intents/52-orch/review.md`]: 'verdict: attest\nlive-check: owed\n\n## Live check\n\nresult: pass\n' };
    const { fs, handle } = setup({ files, answer: scriptsAnswer(queue) });
    const state = payload(await handle(get('/api/state')));
    expect(state.intents.find((i) => i.id === 52).autoStopped).toBe('red verify after the auto merge');
    expect((await handle(post('/api/gate/52/live_checked'))).status).toBe(200);
    expect(fs.writes[0][0]).toBe(`${ROOT}/intents/52-orch/metadata.yml`);
  });

  it('refuses live_checked when the review owes a live check but holds no result (§107)', async () => {
    const files = { [`${WT}/intents/52-orch/review.md`]: 'verdict: attest\nlive-check: owed\n\n## Live check\n- owed: rule 1\n' };
    const { fs, handle } = setup({ files });
    expect((await handle(post('/api/gate/52/live_checked'))).status).toBe(409);
    expect(fs.writes).toEqual([]);
  });
  it('GET /api/state offers the live_checked gate only with a live-check result (§107)', async () => {
    const meta = metaText({ status: 'in-review', spec_accepted: '2026-10-24', plan_approved: '2026-10-24' });
    const review = (live) => `verdict: attest\nlive-check: owed\n\n## Live check\n${live}`;
    const next = async (live) => {
      const files = { [`${WT}/intents/52-orch/plan.md`]: 'plan', [`${WT}/intents/52-orch/metadata.yml`]: meta, [`${WT}/intents/52-orch/review.md`]: review(live) };
      const queue = { ...QUEUE, inFlight: [{ ...QUEUE.inFlight[0], status: 'in-review' }] };
      const body = payload(await setup({ files, answer: scriptsAnswer(queue) }).handle(get('/api/state')));
      return body.intents.find((i) => i.id === 52).next;
    };
    expect((await next('- result: pass\n')).gate).toBe('live_checked');
    expect((await next('- owed: rule 1\n')).gate).toBeUndefined();
  });
  it('refuses a branch with no worktree, and an unknown intent', async () => {
    const { runner, fs, handle } = setup({ answer: scriptsAnswer(QUEUE, []) });
    expect((await handle(post('/api/gate/52/spec_accepted'))).status).toBe(409);
    expect((await handle(post('/api/gate/99/spec_accepted'))).status).toBe(404);
    expect(fs.writes).toEqual([]);
    const writing = runner.calls.filter((c) => c.cmd[0] === 'git' && ['add', 'commit', 'reset'].includes(c.cmd[1]));
    expect(writing).toEqual([]);
  });
  it('refuses while a session runs on the intent', async () => {
    const sessions = { runningFor: (id) => id === '52' };
    const { runner, fs, handle } = setup({ sessions });
    expect((await handle(post('/api/gate/52/spec_accepted'))).status).toBe(409);
    expect(fs.writes).toEqual([]);
    expect(runner.calls).toEqual([]);
  });
  it('puts the file back when git refuses the commit', async () => {
    const answer = (file, args, opts) => (file === 'git' && args[0] === 'commit' ? { code: 1, stdout: '', stderr: 'hook failed' } : scriptsAnswer()(file, args, opts));
    const { runner, fs, handle } = setup({ answer });
    const res = await handle(post('/api/gate/52/spec_accepted'));
    expect(res.status).toBe(500);
    expect(fs.map.get(`${WT}/intents/52-orch/metadata.yml`)).toBe(metaText());
    expect(runner.calls.at(-1).cmd).toEqual(['git', 'reset', '-q', '--', 'intents/52-orch/metadata.yml']);
  });
});

describe('ship (spec B9)', () => {
  const dry = ['deliver.mjs', '52', '--dry-run'];
  it('refuses the real ship without a successful dry-run first, running nothing', async () => {
    const { runner, handle } = setup();
    const res = await handle(post('/api/ship/52', { live: 'ran it' }));
    expect(res.status).toBe(409);
    expect(runner.calls).toEqual([]);
  });
  it('runs the dry-run, then the real ship with the words as one argument, and only once', async () => {
    const { runner, handle } = setup();
    await handle(post('/api/ship/52?dry=1'));
    const words = 'I ran it "twice"; rm -rf / && echo $HOME --trailer x';
    const res = await handle(post('/api/ship/52', { live: `  ${words}  ` }));
    expect(payload(res).ok).toBe(true);
    expect(runner.writes()).toEqual([
      { cmd: script(...dry), cwd: ROOT },
      { cmd: script('deliver.mjs', '52', '--live-checked', words), cwd: ROOT },
    ]);
    expect((await handle(post('/api/ship/52', {}))).status).toBe(409); // the dry-run was consumed
    expect(runner.writes()).toHaveLength(2);
  });
  it('runs the real ship without --live-checked when no words are given', async () => {
    const { runner, handle } = setup();
    await handle(post('/api/ship/52?dry=1'));
    await handle(post('/api/ship/52', {}));
    expect(runner.writes()[1].cmd).toEqual(script('deliver.mjs', '52'));
  });
  it('a dry-run that fails does not unlock the real ship', async () => {
    const { runner, handle } = setup({ answer: (f, a) => (a[0].endsWith('deliver.mjs') ? { code: 1, stdout: 'precondition: not reviewed', stderr: '' } : scriptsAnswer()(f, a)) });
    const res = await handle(post('/api/ship/52?dry=1'));
    expect(payload(res)).toEqual({ ok: false, code: 1, output: 'precondition: not reviewed' });
    expect((await handle(post('/api/ship/52', {}))).status).toBe(409);
    expect(runner.writes()).toHaveLength(1);
  });
  it('a dry-run for one id does not unlock another', async () => {
    const { runner, handle } = setup();
    await handle(post('/api/ship/52?dry=1'));
    expect((await handle(post('/api/ship/53', {}))).status).toBe(409);
    expect(runner.writes()).toHaveLength(1);
  });
  it('refuses overlong words and bad bodies before running the real ship', async () => {
    const { runner, handle } = setup();
    await handle(post('/api/ship/52?dry=1'));
    expect((await handle(post('/api/ship/52', { live: 'x'.repeat(501) }))).status).toBe(400);
    expect((await handle({ ...post('/api/ship/52'), body: '[1]' })).status).toBe(400);
    expect((await handle({ ...post('/api/ship/52'), body: '{nope' })).status).toBe(400);
    expect((await handle({ ...post('/api/ship/52'), bodyTooLarge: true })).status).toBe(413);
    expect(runner.writes()).toHaveLength(1);
  });
  it('refuses while a session runs on the intent', async () => {
    const { runner, handle } = setup({ sessions: { runningFor: () => true } });
    expect((await handle(post('/api/ship/52?dry=1'))).status).toBe(409);
    expect(runner.calls).toEqual([]);
  });
});

describe('static page', () => {
  it('serves only the three page files, with a CSP and no sniffing', async () => {
    const { handle } = setup();
    const res = await handle(get('/'));
    expect(res.status).toBe(200);
    expect(res.body).toBe('<html></html>');
    expect(res.headers['Content-Type']).toContain('text/html');
    expect(res.headers['Content-Security-Policy']).toContain("default-src 'self'");
    expect(res.headers['X-Content-Type-Options']).toBe('nosniff');
    expect((await handle(get('/app.js'))).status).toBe(200);
    expect((await handle(get('/level-choice.js'))).status).toBe(200); // the module app.js imports
    expect((await handle(get('/style.css'))).status).toBe(200);
    for (const bad of ['/../server.mjs', '/package.json', '/%2e%2e/x', '/api/nothing']) {
      expect((await handle(get(bad))).status, bad).toBe(404);
    }
  });
});

describe('session routes (spec B5, B6)', () => {
  const fakeSessions = () => {
    const calls = [];
    return {
      calls,
      runningFor: () => false,
      list: () => [{ sid: 's1' }],
      has: (sid) => sid === 's1',
      launch: (a) => {
        calls.push(['launch', a]);
        return { id: 's1', ...a };
      },
      answer: (sid, rid, result) => {
        calls.push(['answer', sid, rid, result]);
        return rid === 'r1';
      },
      stop: (sid) => {
        calls.push(['stop', sid]);
        return sid === 's1';
      },
      subscribe: () => () => {},
    };
  };

  it('is 404 when there is no session manager', async () => {
    const { handle } = setup();
    expect((await handle(get('/api/sessions'))).status).toBe(404);
    expect((await handle(post('/api/sessions', { role: 'auto', id: '52' }))).status).toBe(404);
  });
  it('launches a reviewer in the main checkout with /review <id>', async () => {
    const sessions = fakeSessions();
    const { handle } = setup({ sessions });
    const res = await handle(post('/api/sessions', { role: 'reviewer', id: '52' }));
    expect(res.status).toBe(200);
    expect(sessions.calls).toEqual([['launch', { role: 'reviewer', id: '52', cwd: ROOT, prompt: '/review 52' }]]);
    expect('agent' in sessions.calls[0][1]).toBe(false);
  });
  it('launches an implementer in the worktree', async () => {
    const sessions = fakeSessions();
    const { handle } = setup({ sessions });
    await handle(post('/api/sessions', { role: 'implementer', id: '52' }));
    expect(sessions.calls[0][1].cwd).toBe(WT);
    expect(sessions.calls[0][1].agent).toBe('heraklios-implementer');
    expect(sessions.calls[0][1].prompt).toContain('intent §52 (orch)');
  });
  it('exposes auto_stopped and the Auto decision on each intent (F13)', async () => {
    const { handle } = setup({ files: { [`${WT}/intents/52-orch/metadata.yml`]: metaText({ auto_stopped: 'decision needed' }) } });
    const intent = payload(await handle(get('/api/state'))).intents.find((i) => i.id === 52);
    expect(intent.autoStopped).toBe('decision needed');
    expect(intent.autoLaunch.allowed).toBe(false);
    expect(intent.autoLaunch.reason).toContain('coordinator terminal');
  });
  it('refuses an Auto launch on a stop that needs the owner answer, but not a reviewer launch (F13)', async () => {
    const sessions = fakeSessions();
    const { handle } = setup({ sessions, files: { [`${WT}/intents/52-orch/metadata.yml`]: metaText({ auto_stopped: 'decision needed' }) } });
    const res = await handle(post('/api/sessions', { role: 'auto', id: '52' }));
    expect(res.status).toBe(409);
    expect(payload(res).error).toContain('coordinator terminal');
    expect(sessions.calls).toEqual([]);
    expect((await handle(post('/api/sessions', { role: 'reviewer', id: '52' }))).status).toBe(200);
  });
  it('refuses an Auto launch for an intent another person holds, launching nothing, and disables the button (§110)', async () => {
    const held = { ...QUEUE, inFlight: [{ ...QUEUE.inFlight[0], holder: 'eric@laptop' }] };
    const sessions = fakeSessions();
    const { handle } = setup({ sessions, answer: scriptsAnswer(held) });
    const res = await handle(post('/api/sessions', { role: 'auto', id: '52' }));
    expect(res.status).toBe(409);
    expect(payload(res).error).toContain('held by eric@laptop');
    expect(payload(res).error).toContain('npm run hold -- 52');
    expect(sessions.calls).toEqual([]);
    const state = payload(await handle(get('/api/state')));
    expect(state.me).toEqual({ who: 'eric@desk' });
    expect(state.intents.find((i) => i.id === 52).autoLaunch.allowed).toBe(false);
    // my own holder, or none, launches
    const mine = setup({ sessions, answer: scriptsAnswer({ ...QUEUE, inFlight: [{ ...QUEUE.inFlight[0], holder: 'eric@desk' }] }) });
    expect((await mine.handle(post('/api/sessions', { role: 'auto', id: '52' }))).status).toBe(200);
  });
  it('disables Auto, with whoami\'s message, when this clone is unknown', async () => {
    const { handle } = setup({ whoami: () => ({ ok: false, error: 'no computer name' }) });
    const state = payload(await handle(get('/api/state')));
    expect(state.me).toEqual({ error: 'no computer name' });
    expect(state.intents.find((i) => i.id === 52).autoLaunch).toEqual({ allowed: false, reason: 'no computer name' });
  });
  it('relays the spawn script\'s holder refusal and creates nothing itself (§110)', async () => {
    const answer = (file, args) => (args[0].endsWith('spawn-intent.mjs') ? { code: 1, stdout: '', stderr: 'spawn: §52 is held by eric@laptop. To take it over: npm run hold -- 52' } : scriptsAnswer()(file, args));
    const { handle } = setup({ answer });
    const res = await handle(post('/api/spawn/52'));
    expect(payload(res)).toMatchObject({ ok: false, code: 1 });
    expect(payload(res).output).toContain('held by eric@laptop');
  });
  it('launches an Auto session on an escalate stop (F13)', async () => {
    const sessions = fakeSessions();
    const { handle } = setup({ sessions, files: { [`${WT}/intents/52-orch/metadata.yml`]: metaText({ auto_stopped: 'escalate, owner reads the diff' }) } });
    expect((await handle(post('/api/sessions', { role: 'auto', id: '52' }))).status).toBe(200);
    expect(sessions.calls[0][1].prompt).toBe('/auto 52');
  });
  it('refuses an implementer without a worktree, an unknown role, a bad id and a second session', async () => {
    const sessions = fakeSessions();
    const noWt = setup({ sessions, answer: scriptsAnswer(QUEUE, []) });
    expect((await noWt.handle(post('/api/sessions', { role: 'implementer', id: '52' }))).status).toBe(409);
    const { handle } = setup({ sessions });
    expect((await handle(post('/api/sessions', { role: 'shell', id: '52' }))).status).toBe(400);
    expect((await handle(post('/api/sessions', { role: 'auto', id: '5a' }))).status).toBe(400);
    const busy = setup({ sessions: { ...fakeSessions(), runningFor: () => true } });
    expect((await busy.handle(post('/api/sessions', { role: 'auto', id: '52' }))).status).toBe(409);
    expect(sessions.calls).toEqual([]);
  });
  it('passes an answer through only when it is well formed', async () => {
    const sessions = fakeSessions();
    const { handle } = setup({ sessions });
    const good = { requestId: 'r1', result: { behavior: 'deny', message: 'no' } };
    expect((await handle(post('/api/sessions/s1/answer', good))).status).toBe(200);
    expect(sessions.calls).toEqual([['answer', 's1', 'r1', { behavior: 'deny', message: 'no' }]]);
    for (const bad of [
      { requestId: 'r1', result: { behavior: 'maybe' } },
      { requestId: 'r1', result: { behavior: 'allow', extra: 1 } },
      { requestId: 'r1', result: { behavior: 'allow', updatedInput: [] } },
      { requestId: 'r1' },
      { result: { behavior: 'allow' } },
    ]) {
      expect((await handle(post('/api/sessions/s1/answer', bad))).status).toBe(400);
    }
    expect((await handle(post('/api/sessions/s1/answer', { requestId: 'zz', result: { behavior: 'allow' } }))).status).toBe(404);
  });
  it('stops a session and 404s an unknown one', async () => {
    const sessions = fakeSessions();
    const { handle } = setup({ sessions });
    expect((await handle(post('/api/sessions/s1/stop'))).status).toBe(200);
    expect((await handle(post('/api/sessions/s2/stop'))).status).toBe(404);
    expect((await handle(post('/api/sessions/../stop'))).status).toBe(404);
    expect((await handle(post('/api/sessions/x1/stop'))).status).toBe(400);
    expect((await handle(post('/api/sessions/sx/stop'))).status).toBe(400); // an id must be s<digits>, not just start with s
  });
  it('streams events over SSE only for a known session', async () => {
    const { handle } = setup({ sessions: fakeSessions() });
    const ok = await handle(get('/api/sessions/s1/events'));
    expect(ok.status).toBe(200);
    expect(typeof ok.sse).toBe('function');
    expect((await handle(get('/api/sessions/s9/events'))).status).toBe(404);
  });
});

describe('an intent held by the other computer (§112 B16, AC7)', () => {
  const REASON = 'Held by eric@old-lenovo: work there, or hand it over (npm run hold -- 52)';
  const elsewhere = { ...QUEUE, inFlight: [{ ...QUEUE.inFlight[0], source: 'origin', holder: 'eric@old-lenovo', where: 'elsewhere', remote: { ahead: 0, behind: 0 } }] };
  const sessionsFake = () => {
    const calls = [];
    return { calls, runningFor: () => false, list: () => [], has: () => false, launch: (a) => (calls.push(a), { id: 's1' }), answer: () => false, stop: () => false, subscribe: () => () => {} };
  };

  it('shows location elsewhere, the next step, every button off with the reason, and the fetch time', async () => {
    const { handle } = setup({ answer: scriptsAnswer(elsewhere, [{ id: '52', kind: 'elsewhere', branch: 'origin/feat/52-orch', path: null, session: { state: 'elsewhere (eric@old-lenovo)' } }]) });
    const state = payload(await handle(get('/api/state')));
    const i = state.intents.find((x) => x.id === 52);
    expect(i.location).toEqual({ kind: 'elsewhere', holder: 'eric@old-lenovo', branch: 'origin/feat/52-orch', base: null });
    expect(i.next).toEqual({ step: REASON, owner: 'none' });
    expect(Object.keys(i.buttons)).toEqual(['spawn', 'remove', 'auto', 'implementer', 'reviewer', 'gate', 'ship']);
    for (const b of Object.values(i.buttons)) expect(b).toEqual({ allowed: false, reason: REASON });
    expect(i.worktree.exists).toBe(false); // the elsewhere sessions row is not a worktree
    expect(state).toHaveProperty('fetchedAt', null);
  });

  it('answers 409 with the reason on spawn, remove, ship (dry and real), gate and every launch role, running nothing', async () => {
    const sessions = sessionsFake();
    const { runner, handle } = setup({ sessions, answer: scriptsAnswer(elsewhere) });
    const posts = [
      post('/api/spawn/52'),
      post('/api/remove/52'),
      post('/api/ship/52?dry=1'),
      post('/api/gate/52/spec_accepted'),
      ...['implementer', 'reviewer', 'auto'].map((role) => post('/api/sessions', { role, id: '52' })),
    ];
    for (const r of posts) {
      const res = await handle(r);
      expect(res.status, `${r.method} ${r.url}`).toBe(409);
      expect(payload(res).error).toBe(REASON);
    }
    // only reads: queue/sessions/inbox and `git show`/`ls-tree` of origin's copy; no script and no commit ran
    expect(runner.writes().filter((c) => !['show', 'ls-tree'].includes(c.cmd[1]))).toEqual([]);
    expect(sessions.calls).toEqual([]);
  });

  it('the real ship is refused too, even after a dry-run was recorded for a free intent', async () => {
    const { runner, handle } = setup();
    await handle(post('/api/ship/52?dry=1'));
    runner.answer = scriptsAnswer(elsewhere);
    const res = await handle(post('/api/ship/52', {}));
    expect(res.status).toBe(409);
    expect(payload(res).error).toBe(REASON);
    expect(runner.writes()).toHaveLength(1);
  });

  it('a finished intent is not held elsewhere, and an intent held here has every button on', async () => {
    const mine = { ...QUEUE, inFlight: [{ ...QUEUE.inFlight[0], holder: 'eric@desk', where: 'here' }] };
    const { handle } = setup({ answer: scriptsAnswer(mine) });
    const i = payload(await handle(get('/api/state'))).intents.find((x) => x.id === 52);
    expect(i.location.kind).toBe('worktree');
    expect(i.buttons.spawn).toEqual({ allowed: true, reason: null });
  });
});

describe('the autonomy level routes (§116 AC11)', () => {
  const LEVEL = 'deliver 2026-10-20T08:00Z eric@desk';
  const withLevel = { [`${WT}/intents/52-orch/metadata.yml`]: metaText({ autonomy: LEVEL }) };
  it('lower commits one file and writes the comment', async () => {
    const { runner, fs, handle } = setup({ files: withLevel });
    const res = await handle(post('/api/autonomy/52/lower'));
    expect(payload(res)).toEqual({ ok: true, output: '§52: autonomy lowered to supervised (orchestrator)' });
    expect(fs.writes).toHaveLength(1);
    expect(fs.writes[0][1]).toContain(`autonomy: supervised    # lowered by eric@desk (orchestrator), was ${LEVEL}`);
    const rel = 'intents/52-orch/metadata.yml';
    expect(runner.calls.filter((c) => c.cmd[0] === 'git').map((c) => c.cmd.slice(0, 2).concat(c.cmd.slice(-2)))).toEqual([
      ['git', 'add', '--', rel],
      ['git', 'commit', '--', rel],
    ]);
  });
  it('lower refuses when the level is not deliver, writing nothing', async () => {
    const { runner, fs, handle } = setup();
    const res = await handle(post('/api/autonomy/52/lower'));
    expect(res.status).toBe(409);
    expect(fs.writes).toEqual([]);
    expect(runner.calls.filter((c) => c.cmd[0] === 'git')).toEqual([]);
  });
  it('the gate route accepts supervised or deliver with intent_accepted and nothing else', async () => {
    for (const level of ['full', 'by-auto', 5]) {
      const { fs, handle } = setup();
      expect((await handle(post('/api/gate/29/intent_accepted', { autonomy: level }))).status, String(level)).toBe(400);
      expect(fs.writes).toEqual([]);
    }
    const other = setup();
    expect((await other.handle(post('/api/gate/52/spec_accepted', { autonomy: 'deliver' }))).status).toBe(400);
    expect(other.fs.writes).toEqual([]);
    const { fs, handle } = setup();
    expect((await handle(post('/api/gate/29/intent_accepted', { autonomy: 'deliver' }))).status).toBe(200);
    expect(fs.writes).toHaveLength(1);
    expect(fs.writes[0][1]).toContain(`autonomy: deliver ${STAMP}`);
    expect(fs.writes[0][1]).toContain(`intent_accepted: ${STAMP}`);
  });
  it('no route runs deliver --push, --undo or --auto', async () => {
    const { runner, handle } = setup({ files: withLevel });
    await handle(post('/api/ship/52?dry=1'));
    await handle(post('/api/ship/52', { live: 'x' }));
    await handle(post('/api/autonomy/52/lower'));
    await handle(post('/api/gate/29/intent_accepted', { autonomy: 'deliver' }));
    for (const bad of ['--push', '--undo', '--auto']) {
      expect(runner.calls.some((c) => c.cmd.includes(bad)), bad).toBe(false);
    }
  });
});

describe('the autonomy level on the page\u2019s routes (\u00a7116 F6)', () => {
  const LEVEL = 'deliver 2026-10-20T08:00Z eric@desk';
  const withLevel = { [`${WT}/intents/52-orch/metadata.yml`]: metaText({ autonomy: LEVEL }) };

  it('lower refuses without a known person, writing nothing', async () => {
    const { fs, handle } = setup({ files: withLevel, whoami: () => ({ ok: false, error: 'This clone has no computer name.' }) });
    const res = await handle(post('/api/autonomy/52/lower'));
    expect(res.status).toBe(409);
    expect(payload(res).error).toBe('This clone has no computer name.');
    expect(fs.writes).toEqual([]);
  });

  it('lower refuses a session that starts while the state loads', async () => {
    let asked = 0;
    const { fs, handle } = setup({ files: withLevel, sessions: { runningFor: () => asked++ > 0, list: () => [] } });
    const res = await handle(post('/api/autonomy/52/lower'));
    expect(res.status).toBe(409);
    expect(fs.writes).toEqual([]);
  });

  it('the commit message says the level was chosen', async () => {
    const { handle } = setup();
    const res = await handle(post('/api/gate/29/intent_accepted', { autonomy: 'deliver' }));
    expect(payload(res).output).toBe('\u00a729: intent_accepted recorded with autonomy: deliver (orchestrator)');
  });

  it('a row carries the level, and its Auto confirm says what a run may do', async () => {
    const { handle } = setup({ files: withLevel });
    const row = payload(await handle(get('/api/state'))).intents.find((i) => i.id === 52);
    expect(row.autonomy).toBe('deliver');
    expect(row.autoLaunch.confirmText).toMatch(/autonomy: deliver: the run may record the live check and merge into local main/);
  });
});
