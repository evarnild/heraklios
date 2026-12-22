// The pure half of `npm run mutant` (§128 B7-B9): argument checks, the
// byte-exact single replace, what a restore may do, and the result line read
// from vitest's output. No git and no fs; mutant-io.mjs has those.
import { stripVTControlCharacters } from 'node:util';
import { parseCounts } from './verify-record-lib.mjs';

export const RESTORE_COMMAND = 'npm run mutant -- --restore';

/** Why the arguments are refused, or null. */
export function checkArgs({ file, find, replace }) {
  if (!file) return '--file <path> is needed';
  if (!find) return '--find <text> is needed';
  if (replace === undefined) return '--replace <text> is needed';
  if (/[\r\n]/.test(`${find}${replace}`)) return '--find and --replace may not hold a line break';
  if (replace === find) return '--replace equals --find: nothing would change';
  return null;
}

/** `{buf}` with the one occurrence of `find` replaced (every other byte kept), or `{error}`. */
export function replaceOnce(buf, find, replace) {
  const needle = Buffer.from(find);
  let count = 0;
  for (let i = buf.indexOf(needle); i !== -1; i = buf.indexOf(needle, i + 1)) count += 1;
  if (count !== 1) return { error: `--find occurs ${count} times in the file; it must occur exactly once` };
  const at = buf.indexOf(needle);
  return { buf: Buffer.concat([buf.subarray(0, at), Buffer.from(replace), buf.subarray(at + needle.length)]) };
}

/** B9, in its order: 'restore', 'clear' (the file is already the original) or 'refuse:<why>'. */
export function restoreAction({ backupHash, origHash, mutantHash, fileHash, phase, pidAlive }) {
  if (backupHash !== origHash) return 'refuse:the backup is missing or does not hash to the recorded original';
  if (pidAlive) return 'refuse:the process that applied the mutant is still running';
  if (fileHash === mutantHash || phase === 'restoring') return 'restore';
  if (fileHash === origHash) return 'clear';
  return 'refuse:the file was edited since the mutant was applied';
}

/**
 * What a suite run says: survived (exit 0) with the counts, else killed by the
 * failing tests or by a file that did not load. A red run that names neither is
 * `none`: a crashed suite has judged nothing (§128 A1).
 */
export function parseSuite(output, code) {
  const text = stripVTControlCharacters(output ?? '').replace(/\r\n/g, '\n');
  const { files, tests } = parseCounts({ testOutput: text, lintOutput: '' });
  if (code === 0) return { kind: 'survived', files, tests };
  const fails = [...new Set([...text.matchAll(/^ FAIL {2}(.+?)\s*$/gm)].map((m) => m[1]))];
  const failedTests = fails.filter((f) => f.includes(' > '));
  if (failedTests.length) {
    const summary = [...text.matchAll(/^\s*Tests\s+(\d+) failed\b/gm)].at(-1);
    return { kind: 'killed', first: failedTests[0], more: failedTests.length - 1, failed: summary ? Number(summary[1]) : failedTests.length };
  }
  const broken = fails.map((f) => f.replace(/ \[ .* \]$/, ''));
  if (broken.length) return { kind: 'load', file: broken[0], more: broken.length - 1 };
  return { kind: 'none' };
}

const more = (n) => (n > 0 ? ` +${n} more` : '');

/** The one line `npm run mutant` prints for a run (B8). */
export function resultLine(name, r) {
  if (r.kind === 'survived') return `${name}: survived, ${r.files} files, ${r.tests} tests`;
  if (r.kind === 'killed') return `${name}: killed by ${r.first}${more(r.more)} (${r.failed} failed)`;
  if (r.kind === 'load') return `${name}: killed by a load error in ${r.file}${more(r.more)}`;
  return `${name}: no result, the suite named no failing test`;
}

/**
 * The line and exit code for a finished suite (`{code, signal, output}`, code
 * null when it was stopped): 0 killed, 3 survived, 1 no result.
 */
export function suiteOutcome(name, { code, signal, output }) {
  if (code === null) return { line: `${name}: no result, the suite was stopped (${signal})`, exit: 1 };
  const result = parseSuite(output, code);
  const exit = { survived: 3, none: 1 }[result.kind] ?? 0;
  return { line: resultLine(name, result), exit };
}

/** The text that was applied, as the command received it (a shell may change it on the way in). */
export function appliedLine({ name, file, find, replace }) {
  return `${name}: applied in ${file}: >>>${replace}<<< in place of >>>${find}<<<`;
}

/** The `--status` line of a record. */
export function statusLine(record, alive, now) {
  const minutes = Math.max(0, Math.round((now - Date.parse(record.startedAt)) / 60_000));
  return `mutant ${record.name} in ${record.file}, ${minutes}m old, pid ${record.pid} ${alive ? 'running' : 'not running'}, phase ${record.phase}`;
}
