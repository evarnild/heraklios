#!/usr/bin/env node
// `npm run mutant -- --file <path> --find <text> --replace <text> [--name <M-id>]`
// applies one mutant, runs the suite and restores by copy (§128 B7-B9).
// `--status` shows a mutant left behind, `--restore` brings the file back.
// Exit codes: 0 killed or done, 3 survived, 4 the restore failed, 1 refused.
//
// Test seam, not an option: HERAKLIOS_MUTANT_SUITE, a command line that runs in
// place of `npm test` (mutant.test.mjs sets it in a throwaway repository).
import { resolve } from 'node:path';
import { whoami } from './maintainers-io.mjs';
import { applyMutant, clearMutant, diffAgainstBackup, gitOut, hookSignals, prepareMutant, readMutant, restoreNow, restoreState, runSuite, stateDir } from './mutant-io.mjs';
import { parseSuite, RESTORE_COMMAND, restoreAction, resultLine, statusLine } from './mutant-lib.mjs';

const USAGE = 'usage: npm run mutant -- --file <path> --find <text> --replace <text> [--name <M-id>] | --status | --restore';
const VALUED = ['--file', '--find', '--replace', '--name'];

/** The options, each value taken as it is (it may start with `-`); null on anything unknown. */
function parse(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--status' || a === '--restore') opts[a.slice(2)] = true;
    else if (VALUED.includes(a) && i + 1 < argv.length) opts[a.slice(2)] = argv[(i += 1)];
    else return null;
  }
  return opts;
}

function status() {
  const record = readMutant(stateDir(process.cwd()));
  if (!record) return console.log('no mutant');
  if (record.unreadable) return console.log(`a mutant record cannot be read: ${record.file}`);
  console.log(statusLine(record, restoreState(top(), stateDir(process.cwd()), record).pidAlive, Date.now()));
}

const top = () => resolve(gitOut(process.cwd(), 'rev-parse', '--show-toplevel').trim());

function restore() {
  const dir = stateDir(process.cwd());
  const record = readMutant(dir);
  if (!record) return console.log('no mutant');
  const state = restoreState(top(), dir, record);
  const action = restoreAction(state);
  if (action === 'clear') {
    clearMutant(dir);
    return console.log(`mutant ${record.name}: ${record.file} already is the original; record cleared`);
  }
  if (action === 'restore') {
    const r = restoreNow({ top: top(), dir });
    if (r.ok) return console.log(`mutant ${record.name} in ${record.file} restored`);
    console.log(`restore failed: ${r.why}; the record stays`);
    process.exitCode = 4;
    return;
  }
  console.log(`restore refused: ${action.slice('refuse:'.length)}. Nothing was changed.`);
  console.log(`mutant ${record.name} in ${record.file}: file ${state.fileHash}\n  original ${state.origHash}\n  mutant ${state.mutantHash}\n  backup ${state.backupHash}`);
  process.stdout.write(diffAgainstBackup(top(), dir, record));
  process.exitCode = 1;
}

/** Runs the suite over the applied mutant and restores whatever happens. */
async function runApplied(ctx) {
  let child = null;
  hookSignals(ctx, { stop: () => child?.kill() });
  let run;
  let restored;
  try {
    applyMutant(ctx);
    run = await runSuite(ctx.top, process.env.HERAKLIOS_MUTANT_SUITE || 'npm test', (c) => (child = c));
  } finally {
    restored = restoreNow(ctx);
    if (!restored.ok) console.error(`restore failed: ${restored.why}; the record stays. ${RESTORE_COMMAND}`);
  }
  const { name } = ctx.record;
  if (run.code === null) {
    console.log(`${name}: no result, the suite was stopped (${run.signal})`);
    return restored.ok ? 1 : 4;
  }
  const result = parseSuite(run.output, run.code);
  console.log(resultLine(name, result));
  if (!restored.ok) return 4;
  return result.kind === 'survived' ? 3 : 0;
}

async function main() {
  const opts = parse(process.argv.slice(2));
  if (!opts) throw new Error(USAGE);
  if (opts.status) return status();
  if (opts.restore) return restore();
  const who = whoami(process.cwd());
  const ctx = prepareMutant(process.cwd(), opts, who.ok ? who.who : 'unknown');
  if (ctx.error) throw new Error(`refused, nothing changed: ${ctx.error}`);
  process.exitCode = await runApplied(ctx);
}

try {
  await main();
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
