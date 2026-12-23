// §132 B9-B11, AC8: the kit's texts name `npm run coverage`, /review does not
// run it, and package.json has the command without touching `verify`. Each
// check is also given a text that must fail it.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8').replace(/\r\n/g, '\n');
const flat = (s) => s.replace(/\s+/g, ' ');
const names = (text) => text.includes('npm run coverage');

/** What /grid's skill is missing (B10). */
function gridProblems(skill) {
  const text = flat(skill);
  const wanted = {
    'the recording command': /npm run coverage -- --write/,
    'that it is heavy': /a heavy command: run it alone/,
    'the history file committed with the grid': /commit `scripts\/coverage-history\.json` with the grid/,
    'the watched figures with date and commit': /watched areas[^.]*`src\/engine`, `src\/data`, `server`[^.]*date and commit/,
    'the Test stage evidence': /Test stage's evidence/,
    'that it adds the table when it is not there': /When the table is not there yet, add it under Measures: `### Coverage \(from npm run coverage\)`, columns date, commit, `src\/engine`, `src\/data`, `server` \(lines \/ branches\)\./,
    'the version in the header': /version: 0\.1\.4 /,
    'the version in the stamp': /heraklios\/grid@0\.1\.4 -->/,
  };
  return Object.keys(wanted).filter((key) => !wanted[key].test(text));
}

/** What is wrong with package.json (B9, rule 14). `verify` is main's own command. */
function packageProblems(pkg) {
  const problems = [];
  if (pkg.scripts.coverage !== 'node scripts/coverage.mjs') problems.push('no coverage script');
  if (pkg.scripts.verify !== 'node scripts/verify-run.mjs') problems.push('verify changed');
  if (pkg.scripts.test !== 'vitest run') problems.push('test changed');
  const provider = pkg.devDependencies['@vitest/coverage-v8'];
  if (!provider || provider !== pkg.devDependencies.vitest) problems.push('coverage-v8 is not at vitest’s exact version');
  if (pkg.dependencies['@vitest/coverage-v8']) problems.push('coverage-v8 ships with the game');
  return problems;
}

describe('the texts name the command (B10, B11)', () => {
  it.each(['.claude/skills/grid/SKILL.md', 'CLAUDE.md', 'docs/runbook.md'])('%s names npm run coverage', (file) => {
    expect(names(read(file))).toBe(true);
    expect(names(read(file).replaceAll('npm run coverage', 'npm run cover'))).toBe(false);
  });

  it('/review does not run it', () => {
    const review = read('.claude/skills/review/SKILL.md');
    expect(names(review)).toBe(false);
    expect(names(`${review}\nthen npm run coverage`)).toBe(true);
  });

  it('/grid records it and copies the watched figures', () => {
    const skill = read('.claude/skills/grid/SKILL.md');
    expect(gridProblems(skill)).toEqual([]);
    expect(gridProblems(skill.replaceAll('0.1.4', '0.1.3').replaceAll('-- --write', ''))).toEqual([
      'the recording command',
      'the version in the header',
      'the version in the stamp',
    ]);
    expect(gridProblems('')).toHaveLength(8);
  });

  it('CLAUDE.md and the runbook call it heavy and separate from verify', () => {
    const says = (text) => /heavy[^\n]*not part of verify/.test(text);
    expect(says(read('CLAUDE.md').split('\n').find((l) => l.startsWith('npm run coverage')))).toBe(true);
    const section = flat(read('docs/runbook.md').split(/\n## /).find((s) => /^\d+\. Test coverage/.test(s)));
    for (const word of ['heavy command', 'separate from `npm run verify`', 'npm run e2e', 'live checks', 'Python', 'scripts/coverage-history.json']) expect(section).toContain(word);
    expect(says('npm run coverage   # coverage by area')).toBe(false);
  });
});

describe('package.json (B9)', () => {
  const pkg = () => JSON.parse(read('package.json'));

  it('has the command, leaves verify and test alone, and pins the provider to vitest', () => {
    expect(packageProblems(pkg())).toEqual([]);
  });

  it.each([
    ['no coverage script', (p) => delete p.scripts.coverage],
    ['verify changed', (p) => (p.scripts.verify += ' && npm run coverage')],
    ['test changed', (p) => (p.scripts.test += ' --coverage')],
    ['coverage-v8 is not at vitest’s exact version', (p) => (p.devDependencies['@vitest/coverage-v8'] = '^5.0.3')],
    ['coverage-v8 ships with the game', (p) => (p.dependencies['@vitest/coverage-v8'] = '5.0.3')],
  ])('would report: %s', (problem, spoil) => {
    const bad = pkg();
    spoil(bad);
    expect(packageProblems(bad)).toEqual([problem]);
  });
});
