// §131: the agent instructions name steps, interfaces and rules as they are
// now. A doc test: it reads the real files. Each test asks for the new
// sentence as well as the old claim's absence, so deleting a passage fails too.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8').replace(/\r\n/g, '\n');
const flat = (s) => s.replace(/\s+/g, ' ');

describe('the step cited for the safety rules (point 1)', () => {
  it('is the number of the /auto heading, in every skill', () => {
    const auto = read('.claude/skills/auto/SKILL.md');
    const heading = /^## (\d+)\. The safety rules/m.exec(auto);
    expect(heading).not.toBeNull();
    const cited = [];
    for (const name of readdirSync(join(root, '.claude/skills'))) {
      const text = flat(read(`.claude/skills/${name}/SKILL.md`));
      for (const p of [/safety rules \(step (\d+)\)/g, /step (\d+)(?:'s)? safety rules/g, /safety rules of (?:`\/auto` )?step (\d+)/g]) {
        for (const m of text.matchAll(p)) cited.push(`${name}: step ${m[1]}`);
      }
    }
    expect(cited.length).toBeGreaterThanOrEqual(4);
    expect(cited.filter((c) => !c.endsWith(`step ${heading[1]}`))).toEqual([]);
  });
});

describe('reviewing a branch another worktree holds (point 2)', () => {
  it('the reviewer agent never detaches for it', () => {
    const t = flat(read('.claude/agents/heraklios-reviewer.md'));
    expect(t).not.toContain('checkout --detach');
    expect(t).toContain('review it there');
    expect(t).toContain('Never detach the main checkout');
  });
  it('the runbook keeps a detached checkout to a scratch worktree', () => {
    const sections = read('docs/runbook.md').split(/^(?=#{2,} )/m).map(flat);
    const detaching = sections.filter((s) => s.includes('checkout --detach'));
    expect(detaching.length).toBeGreaterThanOrEqual(1);
    for (const s of detaching) {
      expect(s).toContain('scratch worktree');
      expect(s).toContain('never in the main checkout');
    }
  });
});
