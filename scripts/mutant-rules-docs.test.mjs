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
