#!/usr/bin/env node
// `npm run review:checks -- [<branch>] [--phrase "<text>"]... [--base <ref>]`
//
// §129 B7: prints the facts a search can find for review passes 3, 6, 7, 9 and
// 11 (REVIEW-POLICY.md → "Passes"), its first line the passes that do not apply.
// It runs no test, writes nothing, fetches nothing and exits 0 whatever it
// lists; a usage error or an unknown branch exits 1. `--base` replaces `main`,
// to look at merges main already holds.
import { execFileSync } from 'node:child_process';
import { formatReport } from './review-checks-lib.mjs';
import { gatherFacts } from './review-checks-io.mjs';

const USAGE = 'usage: npm run review:checks -- [<branch>] [--phrase "<text>"]... [--base <ref>]';

function parseArgs(argv) {
  const out = { branch: null, base: 'main', phrases: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--phrase' || a === '--base') {
      const value = argv[++i];
      if (!value?.trim()) throw new Error(`${a} needs a value`);
      if (a === '--base') out.base = value;
      else out.phrases.push(value);
    } else if (a.startsWith('-') || out.branch !== null) throw new Error(`unexpected argument "${a}"`);
    else out.branch = a;
  }
  return out;
}

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

/** Throws unless `ref` names a commit. */
function known(ref) {
  try {
    git('rev-parse', '--verify', '-q', `${ref}^{commit}`);
  } catch {
    throw new Error(`unknown branch or commit "${ref}"`);
  }
}

try {
  const opts = parseArgs(process.argv.slice(2));
  const root = git('rev-parse', '--show-toplevel');
  const branch = opts.branch ?? git('rev-parse', '--abbrev-ref', 'HEAD');
  known(branch);
  known(opts.base);
  console.log(formatReport(gatherFacts(root, { ...opts, branch })));
} catch (e) {
  console.error(`review:checks: ${e.message}\n${USAGE}`);
  process.exit(1);
}
