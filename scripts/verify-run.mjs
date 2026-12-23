#!/usr/bin/env node
// `npm run verify` (§128 B1, B2): build, lint and test, stopping at the first
// red as `&&` did, their output passed through, then one record of the run in
// <git-dir>/heraklios/verify-runs.jsonl for `npm run verify:covered`.
// Refuses while a mutant is left in the worktree.
//
// Test seam, not an option: HERAKLIOS_VERIFY_STEPS, a JSON array of three
// command lines run in place of the steps (verify-run.test.mjs sets it).
import { spawn } from 'node:child_process';
import { readMutant, stateDir } from './mutant-io.mjs';
import { RESTORE_COMMAND } from './mutant-lib.mjs';
import { parseCounts, STEPS } from './verify-record-lib.mjs';
import { appendRecord, dirtyHash, gitFacts, modulesHash } from './verify-record-io.mjs';

const stamp = () => new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
const attempt = (fn) => {
  try {
    return fn();
  } catch {
    return null;
  }
};

/** Colour as on a terminal, which the piped children would otherwise drop. */
function stepEnv() {
  const env = { ...process.env };
  if (process.stdout.isTTY && env.FORCE_COLOR === undefined && env.NO_COLOR === undefined) env.FORCE_COLOR = '1';
  return env;
}

/** Runs one command, passing each stream through byte for byte and keeping a copy. */
function runStep(command) {
  return new Promise((done) => {
    const child = spawn(command, { shell: true, env: stepEnv(), stdio: ['inherit', 'pipe', 'pipe'] });
    const chunks = [];
    for (const name of ['stdout', 'stderr']) {
      child[name].on('data', (c) => {
        chunks.push(c);
        process[name].write(c);
      });
    }
    const finish = (exit) => done({ command, exit, output: Buffer.concat(chunks).toString('utf8') });
    child.on('error', (e) => {
      console.error(`${command}: ${e.message}`);
      finish(1);
    });
    child.on('close', (code) => finish(code ?? 1));
  });
}

/** The record of a run, from the facts before and after it. */
function recordOf({ before, after, results, modules, start }) {
  const clean = before.head === after.head && !before.dirty.length && !after.dirty.length;
  return {
    head: before.head,
    tree: before.tree,
    clean,
    dirtyHash: dirtyHash(after.top),
    steps: results.map(({ command, exit }) => ({ command, exit })),
    ...parseCounts({ lintOutput: results[1]?.output, testOutput: results[2]?.output }),
    node: process.version,
    modules: modules === modulesHash(after.top) ? modules : null,
    start,
    end: stamp(),
  };
}

async function main() {
  const dir = attempt(() => stateDir(process.cwd()));
  const mutant = dir && readMutant(dir);
  if (mutant) {
    console.error(`verify refused: mutant ${mutant.name} is left in ${mutant.file}. Restore it first: ${RESTORE_COMMAND}`);
    return 1;
  }
  const start = stamp();
  const before = attempt(() => gitFacts(process.cwd()));
  const modules = before && modulesHash(before.top);
  const results = [];
  const seam = process.env.HERAKLIOS_VERIFY_STEPS;
  for (const command of seam ? JSON.parse(seam) : STEPS) {
    results.push(await runStep(command));
    if (results.at(-1).exit !== 0) break;
  }
  try {
    appendRecord(dir, recordOf({ before, after: gitFacts(process.cwd()), results, modules, start }));
  } catch (e) {
    console.error(`verify record not written: ${e.message.split('\n')[0]}`);
  }
  return results.at(-1).exit;
}

process.exitCode = await main();
