// The bundle stamp (§85, B6, B7): pure functions, no file system, no git. The
// stamp algorithm lives once, here, in Node; C# only compares values.
//
//   engineCommit  the last commit that touched any input file of the bundle
//   dirty         whether any input file has uncommitted changes
//   sourceHash    SHA-256 over the input files, as the bundler reports them
//   protocolHash  the hash of the DTO type model (unity-dtos-lib.mjs)
//
// I1: "the same commit" means the same engine sources, not the same HEAD. A
// docs-only commit changes none of the inputs, so it leaves the stamp alone.
import { createHash } from 'node:crypto';

const sha256 = (text) => createHash('sha256').update(text).digest('hex');

/** Line endings are normalised so a CRLF checkout and an LF one hash alike. */
const normalise = (content) => content.replace(/\r\n/g, '\n');

/**
 * SHA-256 over `path NUL content-hash` lines, sorted by path. Hashing the names
 * as well as the contents means a renamed or dropped input changes the hash.
 */
export function sourceHashOf(inputs) {
  const lines = inputs
    .map(({ path, content }) => `${path.replace(/\\/g, '/')}\0${sha256(normalise(content))}`)
    .sort();
  return sha256(lines.join('\n'));
}

/** The four-field stamp. `inputs` is `[{ path, content }]`. */
export function buildStamp({ inputs, commit, dirty, protocolHash }) {
  return {
    engineCommit: commit,
    dirty: Boolean(dirty),
    sourceHash: sourceHashOf(inputs),
    protocolHash,
  };
}

/**
 * Compares a stamp with a recomputation from the working tree. Fresh means the
 * three source fields agree; each way of disagreeing is named.
 */
export function compareStamp(stamp, recomputed) {
  const reasons = [];
  if (stamp.sourceHash !== recomputed.sourceHash) reasons.push('an engine source file changed (sourceHash differs)');
  if (stamp.dirty !== recomputed.dirty) {
    reasons.push(`uncommitted changes ${recomputed.dirty ? 'appeared' : 'were committed or reverted'} (dirty differs)`);
  }
  if (stamp.engineCommit !== recomputed.engineCommit) {
    reasons.push('the last commit touching the engine sources differs (engineCommit)');
  }
  return { fresh: reasons.length === 0, reasons };
}

/** The refusal text for a stale bundle, naming the command to run. */
export function staleMessage(reasons) {
  return `engine bundle is stale: ${reasons.join('; ')}. Run: npm run unity:bundle`;
}

/**
 * The bundle and the C# DTOs must come from one type model. Returns null when
 * they agree, else a refusal naming the commands that fix it. Two hashes cannot
 * say which side moved, so the message names both.
 */
export function protocolMismatch(bundleProtocolHash, dtoProtocolHash) {
  if (bundleProtocolHash === dtoProtocolHash) return null;
  return (
    `engine bundle and C# DTOs disagree (bundle protocol ${String(bundleProtocolHash).slice(0, 12)}, ` +
    `DTOs ${String(dtoProtocolHash).slice(0, 12)}). Run: npm run unity:dtos, then npm run unity:bundle`
  );
}

/**
 * Reads the last commit and the dirty flag for a set of files through an
 * injected runner `(args) => stdout`. The same function serves the build and
 * the `--check`, so they cannot look at different file sets.
 */
export function gitFacts(files, runGit) {
  const commit = runGit(['log', '-1', '--format=%H', '--', ...files]).trim() || 'uncommitted';
  const dirty = runGit(['status', '--porcelain', '--', ...files]).trim().length > 0;
  return { commit, dirty };
}
