// §123 B13, B21 (AC6, AC9, AC10): the policy text says the same thing in each place.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const flat = (f) => read(f).replace(/\s+/g, ' ').replace(/(?:^| )> /g, ' ');
const SENTENCE = /(The same `\/auto <id>` or `\/drain` message is also the request to run `npm run update-branch -- <id>`.*?stay a maintainer's\.)/;
const SENTENCE_FILES = ['intents/README.md', 'CLAUDE.md', 'sdlc.md', '.claude/skills/drain/SKILL.md'];
const B21 = [...SENTENCE_FILES, 'REVIEW-POLICY.md', '.claude/skills/auto/SKILL.md', '.claude/skills/deliver/SKILL.md', '.claude/skills/spawn/SKILL.md', '.claude/skills/konmari/SKILL.md'];
const AGENTS = ['heraklios-implementer', 'heraklios-reviewer', 'heraklios-konmari', 'heraklios-live-checker'];

describe('the update authorisation sentence (B21)', () => {
  it('is identical in the four files, and names no more than the update', () => {
    const [first, ...rest] = SENTENCE_FILES.map((f) => SENTENCE.exec(flat(f))?.[1] ?? null);
    expect(first).toContain('a rebase, a conflict resolution and any other merge stay a maintainer\'s');
    for (const other of rest) expect(other).toBe(first);
  });
});

describe('every file B21 lists says the update, and none says the coordinator or the drain rebases', () => {
  for (const f of B21) {
    it(`${f} names update-branch`, () => expect(read(f)).toContain('update-branch'));
    it(`${f} never has the coordinator, the drain or /auto rebasing`, () => {
      expect(flat(f)).not.toMatch(/\b(coordinator|drain|\/auto)\s+(will\s+)?rebases?\b/i);
    });
  }
});

describe('section 10 of /auto keeps update-branch out of the brief bullets (F1)', () => {
  it('the list under "The safety rules in every brief" does not name update-branch', () => {
    const t = read('.claude/skills/auto/SKILL.md');
    const start = t.indexOf('## 10. The safety rules in every brief');
    const section = t.slice(start, t.indexOf('\n## 11.'));
    const list = section.slice(section.indexOf('\n- '), section.indexOf('\n\nNot for a brief'));
    expect(list.length).toBeGreaterThan(200);
    expect(list).not.toContain('update-branch');
    expect(section).toContain('update-branch');
  });
});

describe('the agents and briefs keep their refusal and do not name update-branch (B13)', () => {
  for (const a of AGENTS) {
    it(`${a} (claude and codex) does not name update-branch`, () => {
      expect(read(`.claude/agents/${a}.md`)).not.toContain('update-branch');
      expect(read(`.codex/agents/${a}.toml`)).not.toContain('update-branch');
    });
  }
  it('each still refuses a merge, in its own words', () => {
    expect(read('.claude/agents/heraklios-implementer.md')).toContain('Do NOT merge');
    expect(read('.claude/agents/heraklios-konmari.md')).toContain('never merge, push, rebase');
    expect(read('.claude/agents/heraklios-live-checker.md')).toMatch(/merge, push, rebase or delete/);
    expect(read('.claude/agents/heraklios-reviewer.md')).toContain('`merge`');
    expect(read('.codex/agents/heraklios-implementer.toml')).toContain('Do not merge');
    expect(read('.codex/agents/heraklios-konmari.toml')).toContain('never merge, push, rebase');
    expect(read('.codex/agents/heraklios-live-checker.toml')).toContain('never merge, push, rebase');
  });
  it('the orchestrator launch brief and the session brief keep theirs and do not name update-branch', () => {
    const orch = read('tools/orchestrator/orchestrator-lib.mjs');
    const sess = read('scripts/session-lib.mjs');
    expect(orch).toContain('Never merge, rebase or record a gate');
    expect(sess).toContain('Do not merge into');
    expect(orch).not.toContain('update-branch');
    expect(sess).not.toContain('update-branch');
  });
});

describe('/auto places the update at steps 5, 7 and 8 with the results of B11 (AC9)', () => {
  const text = flat('.claude/skills/auto/SKILL.md');
  const step = (n) => {
    const start = text.search(new RegExp(`## ${n}\\. `));
    return text.slice(start, text.search(new RegExp(`## ${n + 1}\\. `)));
  };
  it('names it in each of the three steps', () => {
    expect(step(5)).toContain('1a. **Update from `main`');
    expect(step(5)).toContain('update-branch');
    expect(step(7)).toContain('first run the update from `main` of step 5, item 1a');
    expect(step(5)).not.toContain('before `/live-check`, run the update');
    expect(step(8)).toContain('update from `main` of step 5, item 1a');
    expect(step(7)).toContain('`not clean`');
    expect(step(8)).toContain('`not clean`');
  });
  it('writes the two stops and the report line', () => {
    expect(text).toContain('`auto_stopped: update from main conflict`');
    expect(text).toContain('`auto_stopped: update from main red`');
    expect(text).toContain('`§<id> update from main: <result>`');
  });
  it('resumes both stops in the table, and keeps the push after an update', () => {
    expect(text).toContain('| update from main red |');
    expect(text).toContain('| update from main conflict |');
    expect(text).toMatch(/`updated`: `npm run push-branch -- <id>`/);
  });
});

describe('/konmari reads a later run first-parent and no-merges (B17, AC6)', () => {
  it('names the log in the brief and in the reviewer read', () => {
    const text = flat('.claude/skills/konmari/SKILL.md');
    expect(text.match(/git log -p --first-parent --no-merges base\.\.HEAD/g)?.length).toBe(2);
    expect(text).not.toMatch(/git diff base\.\.HEAD`\)/);
  });
});

describe('REVIEW-POLICY rule 1 and the drain (B14, B21)', () => {
  it('reads commits along the first parent and accepts a clean update merge', () => {
    const t = flat('REVIEW-POLICY.md');
    expect(t).toContain('git log --first-parent <reviewed-commit>..<branch>');
    expect(t).toContain('Any other merge commit, or any other commit, still blocks');
  });
  it('the drain never rebases and says where a conflict goes', () => {
    const t = flat('.claude/skills/drain/SKILL.md');
    expect(t).toContain('the drain never rebases and never resolves a conflict');
  });
});
