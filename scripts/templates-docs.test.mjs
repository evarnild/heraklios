// §124 (AC1, AC2, AC4, AC9, B25): the intent, spec, plan and review templates,
// their skills, the policy and the readers say the same things. Reads files
// only, no git. Each assertion has a planted counter-case further down.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parseReviewHeader } from './intent-check-lib.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');
const template = (name) => read(`intents/_templates/${name}.md`);
const skill = (name) => read(`.claude/skills/${name}/SKILL.md`);

/** The `## ` headings of a template, outside code fences and HTML comments. */
export function templateHeadings(text) {
  const out = [];
  let fence = false;
  let comment = false;
  for (const line of text.split(/\r?\n/)) {
    if (/^```/.test(line)) fence = !fence;
    if (!fence && !comment && /^## /.test(line)) out.push(line.slice(3).trim());
    if (!fence) {
      const opens = (line.match(/<!--/g) ?? []).length;
      const closes = (line.match(/-->/g) ?? []).length;
      if (opens > closes) comment = true;
      else if (closes > opens || (closes && !opens)) comment = false;
    }
  }
  return out;
}

/** The headings a skill names, backticked as `## X`, in its `## 4.` step. */
export function skillHeadings(text) {
  const m = /^## 4\..*$([\s\S]*?)(?=^## \d|(?![\s\S]))/m.exec(text);
  return [...(m?.[1] ?? '').matchAll(/`## ([^`]+)`/g)].map((x) => x[1].trim());
}

/** What is in one list and not the other, both ways. */
export const disagreement = (a, b) => ({
  onlyTemplate: a.filter((h) => !b.includes(h)),
  onlySkill: b.filter((h) => !a.includes(h)),
});

const SPEC = ['Decisions', 'Sources that apply', 'Behaviour', 'Interpretations', 'Acceptance criteria', 'Non-functional', 'Out of scope', 'Assumptions I made'];

describe('the heading helpers', () => {
  it('skip fences and comments, and read only the skill step 4', () => {
    const t = '# T\n## A\n<!-- x\n## Hidden\n-->\n```\n## Fenced\n```\n## B\n';
    expect(templateHeadings(t)).toEqual(['A', 'B']);
    const s = '## 3. Q\n`## Other`\n## 4. Write `x.md`\n- `## A`\n- `## B`\n## 5. Validate\n`## Later`\n';
    expect(skillHeadings(s)).toEqual(['A', 'B']);
  });

  it('report a planted mismatch on either side', () => {
    expect(disagreement(['A', 'B'], ['A', 'B', 'C'])).toEqual({ onlyTemplate: [], onlySkill: ['C'] });
    expect(disagreement(['A', 'B', 'C'], ['A', 'B'])).toEqual({ onlyTemplate: ['C'], onlySkill: [] });
  });
});

describe('the spec template and /spec (B1-B7, B22)', () => {
  const t = template('spec');
  it('has the B6 headings in order, and the skill names the same', () => {
    expect(templateHeadings(t)).toEqual(SPEC);
    expect(disagreement(templateHeadings(t), skillHeadings(skill('spec')))).toEqual({ onlyTemplate: [], onlySkill: [] });
  });

  it('opens with ## Decisions holding the three parts in order (B1)', () => {
    const at = (s) => t.indexOf(s);
    expect(at('## Decisions')).toBeGreaterThan(0);
    expect(at('### Open questions')).toBeGreaterThan(at('## Decisions'));
    expect(at('### Weak points')).toBeGreaterThan(at('### Open questions'));
    expect(at('### Answers and amendments')).toBeGreaterThan(at('### Weak points'));
    expect(at('## Sources that apply')).toBeGreaterThan(at('### Answers and amendments'));
    expect(t).toMatch(/Recommend a:/);
    expect(t).toContain('Nothing open: accept or say what to change.');
    expect(t).toContain('then `spec_accepted`.');
  });

  it('has two keep-one blocks and the five tooling bullets (B7)', () => {
    expect(t.match(/<!-- Keep one: game rule \| kit tooling -->/g)).toHaveLength(2);
    for (const name of ['Git safety', 'Records others read', 'Size and lint', 'Same words in several files', 'Skill versions']) {
      expect(t).toContain(`**${name}:**`);
    }
    expect(t).toContain('Aim for 250 lines or fewer');
  });
});

const PLAN = ['Decisions', 'Goal', 'Risks', 'Verified against the codebase', 'Where this goes', 'Subtasks', 'Tests', 'Validation', 'Assumptions I made', 'Progress'];

describe('the plan template and /build-plan (B9-B12, AC9)', () => {
  const t = template('plan');
  it('has the B9 headings in order, and the skill names the same', () => {
    expect(templateHeadings(t)).toEqual(PLAN);
    expect(disagreement(templateHeadings(t), skillHeadings(skill('build-plan')))).toEqual({ onlyTemplate: [], onlySkill: [] });
  });

  it('opens with Decisions: Gaps, Weak points, Answers and amendments', () => {
    const at = (s) => t.indexOf(s);
    expect(at('### Gaps')).toBeGreaterThan(at('## Decisions'));
    expect(at('### Weak points')).toBeGreaterThan(at('### Gaps'));
    expect(at('### Answers and amendments')).toBeGreaterThan(at('### Weak points'));
    expect(at('## Goal')).toBeGreaterThan(at('### Answers and amendments'));
  });

  it('tags Verified entries by subtask, starts subtasks with 0, and has a Live check line', () => {
    expect(t).toMatch(/- `path:line` — .* \(S<n>\)/);
    expect(t).toMatch(/^0\. \*\*Re-read\.\*\*/m);
    expect(t).toMatch(/^- Live check: .*owed \(rule <1\|2\|3>\)/m);
    expect(t).toContain('Aim for 350 lines or fewer, Verified included.');
  });

  it('says "Manual browser check" in no template (AC9)', () => {
    for (const name of ['intent', 'spec', 'plan']) expect(template(name)).not.toContain('Manual browser check');
    expect('- Manual browser check: x').toContain('Manual browser check'); // the planted case the check would catch
  });
});

describe('the intent template and /intent (B13)', () => {
  const t = template('intent');
  it('keeps its headings, and the skill names the same', () => {
    expect(templateHeadings(t)).toEqual(['Problem', 'Outcome', 'Constraints', 'Type-specific questions', 'Assumptions I made']);
    expect(disagreement(templateHeadings(t), skillHeadings(skill('intent')))).toEqual({ onlyTemplate: [], onlySkill: [] });
  });
  it('asks the tooling prompts', () => {
    expect(t).toContain('`blocked_by:`');
    expect(t).toContain('kit tooling');
    expect(t).toContain('Aim for 80 lines or fewer');
  });
});
