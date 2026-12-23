import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { assertInTemp } from './test-support/two-clones.mjs';
import { formatInbox } from './inbox-lib.mjs';
import { loadInbox, reviewPageLink } from './inbox-io.mjs';
import { eventLogPath } from './session-io.mjs';

describe('reviewPageLink (F6)', () => {
  it('reads the last URL in the Live check section, in either form', () => {
    const text = [
      '# review', '', '## Findings', '- see https://example.test/not-this', '',
      '## Live check', '', 'Evidence page (private): https://claude.ai/artifact/r1', '',
      '- page: https://claude.ai/artifact/r2 (private)', '', '## Not checked', 'https://example.test/after', '',
    ].join('\n');
    expect(reviewPageLink(text)).toBe('https://claude.ai/artifact/r2');
    expect(reviewPageLink('## Live check\n\nEvidence page (private): https://claude.ai/artifact/p108.\n')).toBe('https://claude.ai/artifact/p108');
  });
  it('ignores a link outside the section', () => {
    expect(reviewPageLink('- page: https://example.test/x\n## Live check\nowed\n')).toBeNull();
  });
});

describe('reviewPageLink', () => {
  it('reads the live checker page line', () => {
    expect(reviewPageLink('## Live check\n- page: https://claude.ai/artifact/abc (private to the owner) · evidence\n')).toBe('https://claude.ai/artifact/abc');
  });
  it('is null without one', () => {
    expect(reviewPageLink('no link here')).toBeNull();
    expect(reviewPageLink(null)).toBeNull();
  });
});

// loadInbox against a throwaway repository (never this one): the behind items
// and the live-check link come from git, the same for inbox.mjs and sessions.mjs (§115 F1, B9).
describe('loadInbox', () => {
  const env = {
    ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k))),
    GIT_AUTHOR_NAME: 't',
    GIT_AUTHOR_EMAIL: 't@example.com',
    GIT_COMMITTER_NAME: 't',
    GIT_COMMITTER_EMAIL: 't@example.com',
  };
  let sandbox;
  let repo;
  const git = (...a) => {
    assertInTemp(repo);
    return execFileSync('git', a, { cwd: repo, env, encoding: 'utf8' }).trim();
  };
  const write = (path, text) => {
    mkdirSync(dirname(join(repo, path)), { recursive: true });
    writeFileSync(join(repo, path), text);
  };
  const meta = (extra) => `id: 7\nslug: probe\ntype: adjustment\nstatus: accepted\ntitle: Probe\nintent_accepted: 2026-12-01\nauto_authorized: 2026-12-01\n${extra}`;

  beforeAll(() => {
    sandbox = mkdtempSync(join(tmpdir(), 'h115-inbox-'));
    repo = join(sandbox, 'repo');
    mkdirSync(repo);
    git('init', '-q', '-b', 'main');
    git('config', 'core.autocrlf', 'false');
    write('plan-history.md', 'old §1\n');
    write('intents/7-probe/metadata.yml', meta('auto_stopped: live check owed\n'));
    git('add', '.');
    git('commit', '-q', '-m', 'init');
    git('branch', 'adjust/7-probe');
    write('other.txt', 'x\n');
    // An intent with no branch whose review.md is only on main: its link comes from the main fallback.
    write('intents/8-mainonly/metadata.yml', meta('auto_stopped: live check owed\n').replace('id: 7\nslug: probe', 'id: 8\nslug: mainonly'));
    write('intents/8-mainonly/review.md', '## Live check\n\nEvidence page (private): https://claude.ai/artifact/p8\n');
    git('add', '.');
    git('commit', '-q', '-m', 'main moves');
    git('checkout', '-q', 'adjust/7-probe');
    write('intents/7-probe/review.md', '## Live check\n\nEvidence page (private): https://claude.ai/artifact/p7\n');
    git('add', '.');
    git('commit', '-q', '-m', 'review');
    git('checkout', '-q', 'main');
  });
  afterAll(() => rmSync(sandbox, { recursive: true, force: true }));

  it('lists a session in needs you from the hook log, and a link found only on main', () => {
    const wt = join(sandbox, 'wt7');
    git('worktree', 'add', '-q', wt, 'adjust/7-probe');
    const listed = git('worktree', 'list', '--porcelain').split(/\r?\n/).find((l) => l.startsWith('worktree ') && l.toLowerCase().endsWith('wt7'));
    const line = { ts: '2026-12-01T00:00:00Z', worktree: listed.slice('worktree '.length), event: 'Notification', kind: 'permission_prompt', detail: 'Claude needs your permission' };
    writeFileSync(eventLogPath(repo), `${JSON.stringify(line)}\n`);
    const items = loadInbox(repo);
    expect(items.find((i) => i.kind === 'needs-you')).toMatchObject({ id: 7, answer: 'answer the session for §7' });
    expect(items.find((i) => i.kind === 'live-check' && i.id === 8)).toMatchObject({ link: 'https://claude.ai/artifact/p8' });
  });

  it('lists a rebase item for a branch behind main, and the live-check link from the branch', () => {
    const items = loadInbox(repo);
    // §123: a behind branch carries the update check; this clone has no known person yet, so it is an `update` item with the reason.
    expect(items.find((i) => i.id === 7 && i.stop.startsWith('behind main by 1'))).toMatchObject({ kind: 'update', answer: 'update 7', stop: expect.stringContaining('whoami') });
    expect(items.find((i) => i.kind === 'live-check')).toMatchObject({ id: 7, link: 'https://claude.ai/artifact/p7' });
  });

  it('puts one whoami item first when the clone has no computer name', () => {
    git('config', 'user.email', 'eric@example.com');
    const items = loadInbox(repo);
    expect(items[0]).toMatchObject({ kind: 'whoami', rank: 0, stop: expect.stringContaining('computer name') });
    expect(items.filter((i) => i.kind === 'whoami')).toHaveLength(1);
    expect(items[0].answer).toContain('npm run whoami');
    expect(formatInbox(items).startsWith('!  This clone has no known person')).toBe(true);
  });

  it('lists an intent another person holds as held, once this clone is known (§110 R6-1)', () => {
    const hash = createHash('sha256').update('eric@example.com').digest('hex');
    git('config', 'user.email', 'eric@example.com');
    git('config', 'heraklios.computer', 'box');
    write('maintainers.yml', `maintainers:\n  - eric    sha256:${hash}    box\n`);
    write('intents/9-held/metadata.yml', meta('holder: ana@laptop\n').replace('id: 7\nslug: probe', 'id: 9\nslug: held'));
    git('add', '.');
    git('commit', '-q', '-m', 'held');
    const items = loadInbox(repo);
    expect(items.some((i) => i.kind === 'whoami')).toBe(false);
    expect(items.find((i) => i.id === 9)).toMatchObject({ kind: 'held', stop: 'held by ana@laptop' });
  });
});
