#!/usr/bin/env node
// `npm run verify:covered -- --commit <hash>` (§128 B3): one line saying
// whether the record `npm run verify` wrote covers that commit and the worktree
// as it is now. Exit 0 covered, 3 not covered, 1 usage or error. Never runs the
// suite.
import { gitOut, readMutant, stateDir } from './mutant-io.mjs';
import { coveredVerdict } from './verify-record-lib.mjs';
import { gitFacts, modulesHash, readRecords } from './verify-record-io.mjs';

function resolveCommit(cwd, text) {
  try {
    return gitOut(cwd, 'rev-parse', '--verify', '-q', `${text}^{commit}`).trim();
  } catch {
    return null;
  }
}

/** The verdict for `commitText` in the worktree at `cwd`. */
function verdictFor(cwd, commitText) {
  const { top, head, dirty } = gitFacts(cwd);
  const dir = stateDir(cwd);
  return coveredVerdict({
    records: readRecords(dir),
    head,
    commit: resolveCommit(cwd, commitText),
    commitText,
    dirtyNow: dirty,
    mutant: readMutant(dir),
    modulesNow: modulesHash(top),
    nodeNow: process.version,
  });
}

function main(argv) {
  if (argv.length !== 2 || argv[0] !== '--commit' || argv[1].startsWith('-')) {
    console.error('usage: npm run verify:covered -- --commit <hash>');
    return 1;
  }
  try {
    const { covered, line } = verdictFor(process.cwd(), argv[1]);
    console.log(line);
    return covered ? 0 : 3;
  } catch (e) {
    console.error(e.message);
    return 1;
  }
}

process.exitCode = main(process.argv.slice(2));
