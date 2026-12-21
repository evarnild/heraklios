// §111 AC6: the rules name the claim exception word for word, and the skills
// point at `npm run claim`. Sits beside gate-forms-docs.test.mjs.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const flat = (t) => t.replace(/\s+/g, ' '); // a phrase wrapped over two lines is still the phrase
const read = (f) => flat(readFileSync(f, 'utf8'));
export const B7 =
  "`/intent` claims its id: asking for `/intent` is the request to commit the new intent's folder on `main` and push `main` once, without force, under `npm run claim`'s checks (\u00a7111).";
const has = (text, phrase) => flat(text).includes(phrase);

describe('§111 docs', () => {
  it('the phrase check fails a planted bad sample', () => {
    expect(has('`/intent` claims its id: asking for `/intent` is the request to push main.', B7)).toBe(false);
    expect(has(`before ${B7.replace(/ {1}/g, '\n')} after`, B7)).toBe(true);
  });
  it('the B7 sentence is in CLAUDE.md, REVIEW-POLICY.md and intents/README.md', () => {
    for (const f of ['CLAUDE.md', 'REVIEW-POLICY.md', 'intents/README.md']) expect(has(readFileSync(f, 'utf8'), B7), f).toBe(true);
  });
  it('the explicit-request rule for merges and pushes survives', () => {
    expect(read('CLAUDE.md')).toContain('An agent merges, pushes, deletes a branch or removes a worktree only when a maintainer explicitly asks for that action in the current conversation, never on its own initiative');
    expect(read('REVIEW-POLICY.md')).toContain('only when a maintainer explicitly asks for that action in the current conversation**, never on its own initiative');
  });
  it('a later claim, hold or abandon push still needs a request that names it', () => {
    expect(read('intents/README.md')).toContain('Any later `npm run claim` by an agent needs a request that names it');
  });
  it('the intent skill names npm run claim and --no-claim', () => {
    const t = read('.claude/skills/intent/SKILL.md');
    expect(t).toContain('npm run claim');
    expect(t).toContain('--no-claim');
  });
  it('spec and build-plan warn through npm run claim -- <id> --status', () => {
    for (const f of ['.claude/skills/spec/SKILL.md', '.claude/skills/build-plan/SKILL.md']) expect(read(f), f).toContain('npm run claim -- <id> --status');
  });
  it('an abandoned claimed folder stays and its id is never reused', () => {
    const t = read('intents/README.md');
    expect(t).toContain('abandoned claimed folder stays on `main`');
    expect(t).toContain('its id is never reused');
  });
  it('the command list has claim, and the next-id text says origin is counted', () => {
    expect(read('CLAUDE.md')).toContain('npm run claim -- <id>');
    expect(read('intents/README.md')).toContain('`origin/main`');
  });
});
