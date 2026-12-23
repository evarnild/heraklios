// §131: the agent instructions name steps, interfaces and rules as they are
// now. A doc test: it reads the real files. Each test asks for the new
// sentence as well as the old claim's absence, so deleting a passage fails too.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { STEPS } from './deliver-lib.mjs';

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

describe('the agent interfaces (point 3)', () => {
  // comment leaders off first, so a phrase wrapped inside a comment is still found
  const source = () => flat(read('src/engine/agent.ts').replace(/^\s*\/?\*+\/?/gm, ''));
  it('CLAUDE.md names every interface agent.ts exports', () => {
    const names = [...read('src/engine/agent.ts').matchAll(/^export interface (\w+)/gm)].map((m) => m[1]);
    expect(names.length).toBeGreaterThanOrEqual(3);
    const t = read('CLAUDE.md');
    expect(names.filter((n) => !t.includes(`\`${n}\``))).toEqual([]);
  });
  it('neither file defers computer players to later', () => {
    for (const t of [flat(read('CLAUDE.md')), source()]) {
      expect(t).not.toMatch(/eventually, a bot|a future bot|deferred to Stage 4/);
      expect(t).not.toMatch(/two (separate )?interfaces/);
    }
    expect(flat(read('CLAUDE.md'))).toContain('(human or computer)');
    expect(source()).toContain('BoardScene.runAiSeats');
  });
});

describe('the README rule of the implementer (point 4)', () => {
  it('moves a bullet out of "Known simplifications" only when one is listed', () => {
    const t = read('.claude/agents/heraklios-implementer.md');
    const rule = flat(t.slice(t.indexOf('\n5. '), t.indexOf('\n6. ')));
    expect(rule).toContain('If the work implements an item listed under "Known simplifications"');
    expect(rule).not.toContain('move the implemented item out of');
  });
});

describe('the /deliver bookkeeping commit (point 5)', () => {
  it('names all that can join it', () => {
    const t = flat(read('.claude/skills/deliver/SKILL.md'));
    expect(t).not.toContain('holds `metadata.yml` only');
    const sentence = /The bookkeeping commit holds (.*?)\.(?: |$)/.exec(t)?.[1];
    expect(sentence).toBeDefined();
    for (const part of ['`metadata.yml`', 'lint cap', 'size baseline', '`sampled:`']) expect(sentence).toContain(part);
  });
  it('the step npm run deliver prints does not say it holds metadata.yml', () => {
    expect(STEPS.find((s) => s.id === 'bookkeeping')?.label).toBe('bookkeeping commit');
  });
});

describe('what the agents say about pushing (point 6)', () => {
  it("an agent told to run push-branch has a description that says so, not \"never push\"", () => {
    const told = readdirSync(join(root, '.claude/agents'))
      .map((name) => read(`.claude/agents/${name}`))
      .filter((t) => flat(t).includes("push only the intent's own branch through `npm run push-branch"));
    expect(told.length).toBeGreaterThanOrEqual(1);
    for (const t of told) {
      const description = /^description: (.*)$/m.exec(t)?.[1];
      expect(description).toContain('push-branch');
      expect(description).not.toMatch(/never push/i);
    }
  });
  it('intents/README.md gives the implementer the same one push', () => {
    const t = flat(read('intents/README.md'));
    expect(t).not.toContain('the implementer never pushes');
    expect(t).toContain("the implementer pushes only its intent's own branch, through `npm run push-branch`");
  });
});

describe('AGENTS.md follows CLAUDE.md (point 7)', () => {
  const t = () => flat(read('AGENTS.md'));
  it('names no short list of skills', () => {
    expect(t()).not.toContain('(`intent`, `review`, `grid`)');
    expect(t()).toContain('`.claude/skills/*/SKILL.md`');
    expect(t()).toContain('each within the limits it and `CLAUDE.md` state (some are for the coordinator only)');
  });
  it('lets a gate be recorded on request only, and merges on request only', () => {
    expect(t()).not.toContain('Never record `live_checked:`');
    expect(t()).toContain("only on a maintainer's request in the current conversation");
    expect(t()).toContain('never by a subagent');
    expect(t()).toContain('only when a maintainer explicitly asks for that action in the current conversation');
    expect(t()).toContain('only after the preconditions in `REVIEW-POLICY.md` → "Merging"');
  });
  it('names the one push with its four limits', () => {
    expect(t()).toContain('`npm run push-branch -- <id>`');
    expect(t()).toContain('never forced, never `main`, never another branch, never a raw `git push`');
    expect(t()).toContain('by the callers `CLAUDE.md` names');
    expect(t()).toContain("push `main` once, without force, under `npm run claim`'s checks");
  });
});
