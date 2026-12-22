// §128 B4, B6, B12, B13, AC9 (plan G1 a): every file that carried the mutant
// rule names `npm run mutant`, none holds the old copy recipe, and /auto's
// re-check names verify:covered. A doc test: it reads the real files.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8').replace(/\r\n/g, '\n');
const flat = (s) => s.replace(/\s+/g, ' ');
/** The text from the heading that starts with `from` to the next one of the same level. */
const section = (text, from) => {
  const start = text.indexOf(`\n${from}`);
  expect(start, from).toBeGreaterThan(-1);
  const level = /^#+ /.exec(from)[0];
  const end = text.indexOf(`\n${level}`, start + from.length);
  return flat(text.slice(start, end === -1 ? undefined : end));
};

const RULE_FILES = [
  '.claude/agents/heraklios-reviewer.md',
  '.claude/agents/heraklios-konmari.md',
  '.codex/agents/heraklios-konmari.toml',
  '.claude/skills/review/SKILL.md',
  '.claude/skills/auto/SKILL.md',
  '.claude/skills/konmari/SKILL.md',
  'REVIEW-POLICY.md',
];

/** Sentences every file that gives the mutant command carries word for word (backticks aside). */
const SHARED = [
  'In Git Bash keep MSYS_NO_PATHCONV=1 in front: without it a --find or --replace that starts with / can be changed on the way in. In PowerShell leave it out.',
  'no result (exit 1) means a red run that named no failing test, for example a crashed worker: run it again.',
  'For killed by a load error, compare the applied line with the mutant you meant. A mutant that does not parse proves nothing: fix the text and run it again.',
  'On a branch cut before §128 there is no mutant script: run MSYS_NO_PATHCONV=1 node <main checkout>/scripts/mutant.mjs with the same options from the worktree, the main checkout written as C:/…',
];
const E2E = 'A mutant that only an e2e scenario can catch stays by hand: copy the file to your scratch folder first, apply the change, run the scenario, copy it back, and check that git status --short is clean.';
/** One line of prose: no backticks, no line breaks. */
const plainOf = (text) => flat(text).replace(/`/g, '');

describe('the mutant command as typed (§128 F2, F12, A3)', () => {
  for (const file of RULE_FILES) {
    it(`${file} puts MSYS_NO_PATHCONV=1 in every recipe and says how to read the result`, () => {
      const text = plainOf(read(file));
      const recipes = text.split('npm run mutant -- --file').length - 1;
      expect(recipes).toBeGreaterThan(0);
      expect(text.split('MSYS_NO_PATHCONV=1 npm run mutant -- --file').length - 1).toBe(recipes);
      for (const sentence of SHARED) expect(text).toContain(sentence);
      expect(text).not.toContain('test unreadable');
    });
  }

  it('an e2e-only mutant is backed up first, and /konmari re-runs it by hand (F16)', () => {
    const six = section(read('.claude/skills/auto/SKILL.md'), '## 6. ').replace(/`/g, '');
    expect(six).toContain(E2E);
    const konmari = read('.claude/skills/konmari/SKILL.md');
    for (const from of ['## 3. ', '## Safety']) {
      expect(section(konmari, from).replace(/`/g, ''), from).toMatch(/e2e scenario[^.]*by hand[^.]*as \/auto step 6 says/);
    }
    for (const file of ['.claude/agents/heraklios-konmari.md', '.codex/agents/heraklios-konmari.toml']) {
      expect(plainOf(read(file)), file).toContain(E2E);
    }
  });
});

describe('the other rework rules', () => {
  const auto = () => read('.claude/skills/auto/SKILL.md');

  it('the KonMari check always runs verify (F4)', () => {
    expect(section(auto(), '### 5a. ')).toContain('The KonMari check always runs `npm run verify` itself and never uses `verify:covered`');
  });

  it('/auto step 6 keeps the skip conditional', () => {
    const six = section(auto(), '## 6. ');
    expect(six).toContain('do **not** run `npm run verify`');
    expect(six).toContain('or any error: run `npm run verify`');
  });

  it('sdlc.md and /review say verify is re-run only when the record does not cover the commit (F5)', () => {
    for (const file of ['sdlc.md', '.claude/skills/review/SKILL.md']) {
      expect(plainOf(read(file)), file).toContain('npm run verify only when its record does not already cover the reviewed commit');
    }
  });

  it('a missing script is no stop, and a run in progress is left alone (A3, A4)', () => {
    const one = section(auto(), '## 1. ').replace(/`/g, '');
    expect(one).toContain('Missing script: "mutant" means the branch predates §128: no stop, go on');
    expect(one).toMatch(/run in progress, not a leftover[^.]*write nothing[^.]*next pass/);
    expect(one).toMatch(/refuses for another reason, or fails \(exit 4\)/);
    expect(section(read('.claude/skills/drain/SKILL.md'), '## 1. ')).toMatch(/is using is skipped[\s\S]*next pass[^.]*never a stop/);
    expect(section(read('.claude/skills/konmari/SKILL.md'), '## 1. ').replace(/`/g, '')).toContain('Missing script');
  });

  it('the mutant stop keeps an earlier reason (F15)', () => {
    const one = section(auto(), '## 1. ');
    expect(one).toContain('`mutant left in worktree, was: <earlier reason>`');
    const row = auto().split('\n').find((l) => l.startsWith('| mutant left in worktree |'));
    expect(row).toContain('`was: <earlier reason>`');
    expect(row).toContain('still needs its answer');
    expect(row).toContain('empty `auto_stopped`');
  });

  it('both KonMari agents stamp the skill’s version (F17)', () => {
    const version = /version: (\S+)/.exec(read('.claude/skills/konmari/SKILL.md'))[1];
    for (const file of ['.claude/agents/heraklios-konmari.md', '.codex/agents/heraklios-konmari.toml']) {
      expect(read(file), file).toContain(`heraklios/konmari@${version} -->`);
    }
  });

  it('the README names the record, the skip and the mutant command (A2)', () => {
    const readme = flat(read('README.md'));
    for (const word of ['npm run verify:covered', 'npm run mutant', 'docs/runbook.md']) expect(readme).toContain(word);
  });
});

describe('the mutant rule in the skills, agents and policy', () => {
  for (const file of RULE_FILES) {
    it(`${file} runs mutants with npm run mutant, with the safety words kept`, () => {
      const text = flat(read(file));
      expect(text).toContain('npm run mutant');
      expect(text).not.toMatch(/\$TMPDIR|\.bak\b/);
      const plain = text.replace(/`/g, '');
      expect(plain).toMatch(/never git checkout --/i);
      expect(plain).toMatch(/git status --short (must be )?(clean|empty)/);
    });
  }

  it('/auto runs verify:covered first and writes the Coordinator, record line', () => {
    const six = section(read('.claude/skills/auto/SKILL.md'), '## 6. ');
    expect(six).toContain('npm run verify:covered -- --commit');
    expect(six).toContain('**Coordinator, record** — npm run verify not re-run:');
    expect(six).toContain('npm run mutant');
    expect(six.indexOf('verify:covered')).toBeLessThan(six.indexOf('npm run check:intent'));
    expect(six).toContain('re-check mismatch');
  });

  it('/auto looks for a left mutant on start or resume and before the second reading', () => {
    const auto = read('.claude/skills/auto/SKILL.md');
    for (const from of ['## 1. ', '## 5. ']) expect(section(auto, from), from).toContain('npm run mutant -- --status');
    expect(section(auto, '## 1. ')).toContain('| mutant left in worktree |');
    expect(section(auto, '## 1. ')).toContain('auto_stopped: mutant left in worktree');
    expect(section(auto, '## 10. ')).toContain('npm run mutant');
  });

  it('/konmari and /drain look for a left mutant too', () => {
    const konmari = read('.claude/skills/konmari/SKILL.md');
    expect(section(konmari, '## 1. ')).toContain('npm run mutant -- --status');
    for (const from of ['## 3. ', '## Safety']) expect(section(konmari, from), from).toContain('npm run mutant');
    expect(section(read('.claude/skills/drain/SKILL.md'), '## 1. ')).toContain('npm run mutant -- --status');
  });

  it('/drain counts npm run mutant as heavy and verify:covered as not', () => {
    const pass = section(read('.claude/skills/drain/SKILL.md'), '## 2. ');
    const heavy = pass.slice(pass.indexOf('**Heavy steps one at a time**'), pass.indexOf('5. **Never poll'));
    expect(heavy).toContain('`npm run mutant`');
    expect(heavy).toContain('`npm run verify:covered` is not heavy');
  });

  it('the Codex reviewer stays read-only', () => {
    expect(read('.codex/agents/heraklios-reviewer.toml')).toContain('Do not modify files');
  });

  it('the runbook says what to do with a left mutant', () => {
    const runbook = flat(read('docs/runbook.md'));
    expect(runbook).toContain('A mutant left by an interrupted run');
    for (const word of ['npm run mutant -- --status', 'npm run mutant -- --restore', 'mutant.bak']) expect(runbook).toContain(word);
  });
});
