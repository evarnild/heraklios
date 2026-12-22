// §116 F10, B11: whatever waits to be pushed is on the inbox, read from the
// merges themselves and not only from the stop. Throwaway repositories only.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { chmodSync } from 'node:fs';
import { join } from 'node:path';
import { owedReadsOf } from './inbox-io.mjs';
import { createWorld } from './test-support/auto-world.mjs';
import { assertInTemp, GIT_ENV } from './test-support/two-clones.mjs';

let w;
beforeEach(() => {
  w = createWorld();
});
afterEach(() => w.destroy());

const pushItem = () => {
  const r = w.run('inbox.mjs', ['--json']);
  expect(r.status, r.out).toBe(0);
  return JSON.parse(r.stdout).find((i) => i.kind === 'push');
};

describe('the "push main" item (F10)', { timeout: 120_000 }, () => {
  it('stays after a rejected push has already emptied the stop', () => {
    w.auto(91);
    w.stop(91);
    w.put(w.origin, 'hooks/pre-receive', '#!/bin/sh\nexit 1\n');
    chmodSync(join(w.origin, 'hooks', 'pre-receive'), 0o755);
    const r = w.ship(['--push']);
    expect(r.status, r.out).toBe(1);
    expect(w.meta(91)).toMatch(/^auto_stopped:$/m);
    expect(pushItem()).toMatchObject({ answer: 'push main', stop: 'push main: §91 auto-delivered' });
  });

  it('is there when the coordinator never wrote the stop, and gone once pushed', () => {
    w.auto(92);
    expect(pushItem()).toMatchObject({ stop: 'push main: §92 auto-delivered' });
    expect(w.ship(['--push']).status).toBe(0);
    expect(pushItem()).toBeUndefined();
  });
});

describe('owed reads are cut at \u00a7116\u2019s merge by date (F12, G5)', { timeout: 120_000 }, () => {
  const gitAt = (day, ...args) => {
    assertInTemp(w.repo);
    const at = `2026-12-${day}T10:00:00+0000`;
    return execFileSync('git', args, { cwd: w.repo, env: { ...GIT_ENV, GIT_AUTHOR_DATE: at, GIT_COMMITTER_DATE: at }, encoding: 'utf8' }).trim();
  };
  /** A sampled review of `id`, merged on `day` into the branch checked out; returns the merge commit. */
  const deliver = (day, id) => {
    const target = gitAt(day, 'branch', '--show-current');
    gitAt(day, 'checkout', '-q', '-b', `w${id}`);
    w.put(w.repo, `intents/${id}-t${id}/review.md`, '# r\n\nverdict: attest\nsampled: yes\n\n## x\n');
    gitAt(day, 'add', '-A');
    gitAt(day, 'commit', '-q', '-m', `\u00a7${id}: work`);
    gitAt(day, 'checkout', '-q', target);
    gitAt(day, 'merge', '-q', '--no-ff', `w${id}`, '-m', `Merge \u00a7${id}: t`);
    return gitAt(day, 'rev-parse', '--short', 'HEAD');
  };

  it('lists a later delivery that arrived through "Merge origin/main into main"', () => {
    const merged = { 110: deliver('01', 110), 116: deliver('02', 116) };
    gitAt('03', 'checkout', '-q', '-b', 'other-computer');
    merged[117] = deliver('03', 117);
    gitAt('04', 'checkout', '-q', 'main');
    merged[130] = deliver('04', 130);
    gitAt('05', 'merge', '-q', '--no-ff', 'other-computer', '-m', 'Merge origin/main into main (\u00a7130 delivery, x)');
    const tryGit = (...args) => {
      try {
        return w.git(w.repo, ...args);
      } catch {
        return null;
      }
    };
    const shipped = Object.entries(merged).map(([id, hash]) => ({ id: Number(id), slug: `t${id}`, title: `T${id}`, merged: hash }));
    expect(owedReadsOf(w.repo, { tryGit }, shipped).map((r) => r.id).sort()).toEqual([116, 117, 130]);
  });
});

describe('the inbox reads the repository (B11, B13)', { timeout: 120_000 }, () => {
  const items = () => JSON.parse(w.run('inbox.mjs', ['--json']).stdout);

  it('keeps "push main" from the stop alone, when the merges are not in origin/main..main', () => {
    w.auto(93);
    w.stop(93);
    w.git(w.repo, 'update-ref', '-d', 'refs/remotes/origin/main');
    expect(pushItem()).toMatchObject({ stop: 'push main: §93 auto-delivered' });
  });

  it('lists an owed sampled read', () => {
    w.auto(116);
    w.auto(117); // the second auto-delivered change is sampled
    expect(items().filter((i) => i.kind === 'owed-read').map((i) => i.id)).toEqual([117]);
  });
});

describe('sdlc:scan reads the by-auto records (B12, B18)', { timeout: 120_000 }, () => {
  const scan = () => {
    const r = w.run('sdlc-scan.mjs', ['--json']);
    expect(r.status, r.out).toBe(0);
    return JSON.parse(r.stdout);
  };
  beforeEach(() => {
    w.put(w.repo, 'package.json', '{"scripts":{}}\n');
    w.commit(w.repo, 'package.json');
  });

  it('counts an auto-delivered change in its own kind, with no metadata problem', () => {
    w.auto(94);
    const report = scan();
    expect(report.perRun['auto-delivered']).toEqual({ attested: { changes: 1, followUps: 0, reverts: 0 } });
    expect(report.perRun.manual).toEqual({});
    expect(report.problems).toEqual([]);
  });

  it('counts its undo, from the review as it was before the revert', () => {
    w.auto(95);
    expect(w.ship(['95', '--undo', '--words', 'u']).status).toBe(0);
    expect(scan().perRun['auto-delivered']).toEqual({ attested: { changes: 0, followUps: 0, reverts: 1 } });
  });
});
