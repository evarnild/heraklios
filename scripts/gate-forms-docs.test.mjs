// §110 AC6/AC7: no document may still tell an agent to write the old gate form
// (`<date> by-agent`, a bare date from the orchestrator), and the safety bullet
// of intents/README.md "What does not count" must survive word for word.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';

const listFiles = (dir, re) => readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile() && re.test(e.name)).map((e) => `${dir}/${e.name}`);
const files = () => {
  const skills = readdirSync('.claude/skills', { withFileTypes: true }).filter((e) => e.isDirectory());
  return [
    'intents/README.md', 'REVIEW-POLICY.md', 'CLAUDE.md', 'sdlc.md', 'README.md',
    ...skills.flatMap((e) => listFiles(`.claude/skills/${e.name}`, /^SKILL\.md$/)),
    ...listFiles('.claude/agents', /\.md$/),
    ...listFiles('.codex/agents', /\.toml$/),
    ...listFiles('intents/_templates', /./),
  ];
};
const flat = (t) => t.replace(/\s+/g, ' '); // a phrase wrapped over two lines is still the phrase

// An instruction to write the old form: `<date> by-agent`, `<today> by-agent`, a literal
// dated by-agent, or the orchestrator writing a bare date.
export const OLD_FORM = /<date> by-agent|<today> by-agent|\d{4}-\d{2}-\d{2} by-agent|writes (?:today's date as )?a bare date|(?:page|button) writes a bare date/i;

describe('docs name the stamp, not the old gate forms (AC7)', () => {
  it('the pattern catches a planted bad line', () => {
    for (const bad of ['record it as `<date> by-agent`', 'plan_approved: <today> by-agent', 'intent_accepted: 2026-10-20 by-agent', 'the page writes a bare date', 'A gate button writes\ntoday\'s date as a bare date']) {
      expect(OLD_FORM.test(flat(bad)), bad).toBe(true);
    }
    expect(OLD_FORM.test('old `YYYY-MM-DD by-agent` stays valid')).toBe(false);
    expect(OLD_FORM.test('YYYY-MM-DDTHH:MMZ by-agent eric@desk')).toBe(false);
  });
  it('lists files (not vacuous), and none instructs the old form', () => {
    const list = files();
    expect(list.length).toBeGreaterThan(15);
    for (const f of ['intents/README.md', '.claude/skills/auto/SKILL.md', '.claude/skills/live-check/SKILL.md', 'intents/_templates/metadata.yml', '.codex/agents/heraklios-reviewer.toml']) expect(list).toContain(f);
    const offenders = list.filter((f) => OLD_FORM.test(flat(readFileSync(f, 'utf8'))));
    expect(offenders).toEqual([]);
  });
});

describe('the live-check skill commits a copy (B13)', () => {
  const text = readFileSync('.claude/skills/live-check/SKILL.md', 'utf8');
  it('names the files and the limits', () => {
    expect(text).toContain('live-check/result.md');
    expect(text).toContain('live-check/step-<n>-<what>.png');
    expect(text).toContain('1280 px');
    expect(text).toContain('3 MB');
  });
});

describe('intents/README.md safety wording survives (B3, B12)', () => {
  const text = readFileSync('intents/README.md', 'utf8').replace(/\r\n/g, '\n');
  it('keeps "What does not count" word for word', () => {
    expect(text).toContain(`- **What does not count.** The exclusions of \`REVIEW-POLICY.md\` →
  "Merging": a standing instruction from an earlier session, a memory, a
  \`CLAUDE.local.md\` brief, an unprompted "yes" that answers no proposal, a
  request in another session. A subagent (\`heraklios-implementer\`,
  \`heraklios-reviewer\`, any \`Agent\`-tool worker) never records a gate: your
  request is not in its conversation. A spawned session is a conversation
  with you, so the rule applies there.`);
  });
  it('says the person comes only from whoami and never from a message, a file or another agent', () => {
    expect(text).toMatch(/never takes a handle from a message, a file, a pushed commit/);
    expect(text).toMatch(/never takes a handle from a message, a file, a pushed commit,\s+a\s+`CLAUDE\.local\.md` or another agent/);
  });
});

// \u00a7110 B8: the /drain authorisation sentence is one sentence in four files.
describe('the /drain authorisation sentence is identical in four files (\u00a7110 F1)', () => {
  const sentence = (file) => /(A maintainer's `\/drain` \(or .*?needs a new `\/drain`\.)/.exec(flat(readFileSync(file, 'utf8')))?.[1] ?? null;
  const copies = ['.claude/skills/drain/SKILL.md', 'CLAUDE.md', 'intents/README.md', 'sdlc.md'];
  it('has the same words, naming a maintainer and the person in the comment', () => {
    const [first, ...rest] = copies.map(sentence);
    expect(first).toContain('recorded as `# <who>: "<the message>"`');
    expect(first).not.toMatch(/owner/);
    for (const other of rest) expect(other).toBe(first);
  });
});

// §116 AC12: the autonomy level is written once and pointed at, and no document
// tells an agent to raise it or to write `by-auto` on another field.
const NAMED_BY_B19 = [
  'intents/README.md', 'REVIEW-POLICY.md', 'CLAUDE.md', 'sdlc.md',
  '.claude/skills/auto/SKILL.md', '.claude/skills/drain/SKILL.md', '.claude/skills/deliver/SKILL.md',
  '.claude/skills/live-check/SKILL.md', '.claude/skills/intent/SKILL.md', 'intents/_templates/metadata.yml',
];
export const RAISE_RE = /\b(?:agent|coordinator|script|run|drain)s?\b (?:may|can|should|shall|must|will) (?:also |then )?(?:raises?|sets?|writes?) (?:the (?:autonomy )?level|`?autonomy\b)/i;
const sentences = (text) => flat(text).split(/(?<=\.)\s/);
export const byAutoElsewhere = (text) =>
  sentences(text).filter((s) => s.includes('by-auto') && /intent_accepted|spec_accepted|plan_approved|auto_authorized/.test(s) && !/\bnever\b|\bFAIL/.test(s));

describe('the autonomy level is named where B19 says (§116 AC12)', () => {
  it('has the bullet once, in intents/README.md', () => {
    expect(readFileSync('intents/README.md', 'utf8').split('**The autonomy level (§116).**')).toHaveLength(2);
  });
  it('every file B19 names mentions autonomy and points at the bullet', () => {
    for (const f of NAMED_BY_B19) {
      const text = flat(readFileSync(f, 'utf8'));
      expect(text, f).toContain('autonomy');
      expect(text, f).toContain('The autonomy level');
    }
  });
  it('the patterns catch planted bad lines', () => {
    for (const bad of ['The coordinator may raise the level.', 'an agent can set autonomy to deliver', 'the script should then write `autonomy: deliver`', 'A drain may\nraise the autonomy level.']) {
      expect(RAISE_RE.test(flat(bad)), bad).toBe(true);
    }
    expect(RAISE_RE.test('No agent, run, memory or brief ever raises it')).toBe(false);
    expect(byAutoElsewhere('Record plan_approved as `<stamp> by-auto <who>`.')).toHaveLength(1);
    expect(byAutoElsewhere('`by-auto` is never valid on plan_approved.')).toHaveLength(0);
  });
  it('no file instructs either', () => {
    for (const f of files()) {
      const text = readFileSync(f, 'utf8');
      expect(RAISE_RE.test(flat(text)), f).toBe(false);
      expect(byAutoElsewhere(text), f).toEqual([]);
    }
  });
});

// §116 F11: a sentence that states the old rule must name the exception where it
// stands, or the same rule reads differently by file.
const OLD_RULE = /never run `\/deliver`|`npm run deliver` is never run|`live_checked` \(the maintainer approves|`live_checked`;|`live_checked` stay yours|`\/deliver` and every merge|you write the one gate|the coordinator writes the two|for that one intent and nothing wider|for that one intent\b.*The click is|or say you ran the check yourself/i;
/** Paragraphs and list items: the unit a reader takes in with a sentence. */
const blocks = (text) => text.replace(/\r\n/g, '\n').split(/\n\s*\n|\n(?=\s*(?:[-*]|\d+\.) )/).map(flat);
export const withoutPointer = (text) => blocks(text).filter((b) => OLD_RULE.test(b) && !b.includes('The autonomy level'));

describe('the old rule is never stated without the level (\u00a7116 F11)', () => {
  it('the pattern catches a planted bad line', () => {
    for (const bad of ['Never run `/deliver`, or any merge.', '- `intent_accepted`, `spec_accepted` and `live_checked`;', 'the coordinator writes the two this skill\nallows.', 'authorises them for that one intent and nothing wider.']) {
      expect(withoutPointer(bad), bad).toHaveLength(1);
    }
    expect(withoutPointer('Never run `/deliver` (the exception is "The autonomy level").')).toEqual([]);
  });
  it.each(['.claude/skills/auto/SKILL.md', '.claude/skills/drain/SKILL.md', 'intents/README.md', 'CLAUDE.md', 'README.md'])('%s', (file) => {
    expect(withoutPointer(readFileSync(file, 'utf8'))).toEqual([]);
  });
  it('counts five forms, and says what exit 1 and a late stop mean', () => {
    const readme = flat(readFileSync('intents/README.md', 'utf8'));
    expect(readme).toContain('Five forms are recorded');
    expect(readme).not.toContain('counts the four forms');
    const auto = flat(readFileSync('.claude/skills/auto/SKILL.md', 'utf8'));
    expect(auto).toMatch(/`npm run autonomy` exits 1, or `--auto` stops at `start` or `preconditions`/);
    expect(auto).toContain('never after exit 3');
    expect(auto).toMatch(/ready: `\/deliver <id>` with the verdict/);
  });
});

// §116 review round 2: the texts that steer a run around a delivery's records.
describe('the skills say where the record is read and made (\u00a7116)', () => {
  const skill = (name) => flat(readFileSync(`.claude/skills/${name}/SKILL.md`, 'utf8'));
  it('F2: main\'s copy while the row says so, and nothing written on the branch for three stops', () => {
    expect(skill('auto')).toContain('**read and write `main`\'s copy only** (`git show main:intents/<id>-<slug>/metadata.yml`)');
    expect(skill('auto')).toMatch(/`red verify after the auto merge`, write nothing on the branch/);
  });
  it('F13: the run\'s words go without their slash', () => {
    expect(skill('auto')).toContain('--run "<the run\'s message without its slash>"');
  });
  it('F14, F17, F18: the record is made once, and its refusals stop at live check owed', () => {
    expect(skill('live-check')).toContain('run no `npm run autonomy` command here');
    expect(skill('live-check')).not.toContain('record-live-check');
    expect(skill('auto')).toContain('This is the only place the record is made');
    expect(skill('auto')).toMatch(/Exit 1 \(of either command\): stop with `live check owed`/);
    expect(skill('auto')).toContain('Only a line marked `WOULD STOP` or `STOPPED` is in the way');
    expect(skill('auto')).toContain('A stop at `bookkeeping`');
    expect(skill('auto')).toMatch(/emptied a `by-auto` `live_checked:` it is not ready/);
  });
  it('F11: the exception is for the live check and the delivery only', () => {
    for (const f of ['sdlc.md', 'CLAUDE.md']) expect(flat(readFileSync(f, 'utf8')), f).toMatch(/never `spec_accepted`/);
    expect(flat(readFileSync('REVIEW-POLICY.md', 'utf8'))).toContain('it still finishes, without a push, an auto merge');
  });
});

// §116 review round 3: the sentences that keep a run on the right record.
describe('the skills after an automatic delivery (\u00a7116, round 3)', () => {
  const skill = (name) => flat(readFileSync(`.claude/skills/${name}/SKILL.md`, 'utf8'));
  it('F3, F8 (round 4 F4, F9): one definition, the queue row\'s main_speaks, for reading and for writing', () => {
    const auto = skill('auto');
    expect(auto).toContain('while the intent\'s row in `npm run queue -- --json` has `main_speaks: true`, **read and write `main`\'s copy only**');
    expect(auto).toContain('no commit of it on the branch and no `push-branch` for it, whatever a step below says');
    expect(auto).toContain('`main_speaks: false` changes nothing: a supervised delivery, or one pushed long ago, is handled as ever');
    expect(auto).not.toContain('--grep="^(Merge|Revert)');
    expect(auto).not.toContain('reverted or not');
    expect(auto).toContain('While the row has `main_speaks: true` and that copy says none of those three');
    expect(auto).toContain('while the row has `main_speaks: true`, step 0: items 0 and 1 write on `main`, and nothing is pushed');
    expect(skill('deliver')).toContain('While the intent\'s row in `npm run queue -- --json` has `main_speaks: true`, write its record on `main` only');
    expect(skill('deliver')).not.toContain('holds a merge of an intent that is not undone');
    expect(flat(readFileSync('intents/README.md', 'utf8'))).toContain('An automatic merge that a red `verify` left unbooked is finished by `/deliver <id>`');
  });
  it('F8: the level\'s path comes before the ready stop', () => {
    const auto = skill('auto');
    expect(auto).toContain('this comes before any `ready` report or stop. First clear an old stop');
    expect(auto.indexOf('this comes before any `ready` report or stop')).toBeLessThan(auto.indexOf('Set `auto_stopped: ready for /deliver`'));
    expect(auto).toContain('a session closed after `--auto`, before its stop');
  });
  it('F10: an owed live check in the dry run stops with its own reason', () => {
    expect(skill('auto')).toContain('when the only `WOULD STOP` line is `preconditions check-intent: npm run check:intent reports FAIL for the branch, only because a live check is owed and not recorded.`, stop with `live check owed` instead');
  });
  it('F2, F6, F7: an approval that does not count, and asking for one to finish a red merge', () => {
    expect(skill('auto')).toContain('A recorded `live_checked:` does not always count.** One from before an undo does not');
    expect(skill('auto')).toContain('Run the check whatever `live_checked:` holds');
    expect(skill('auto')).toContain('"live check approved <id>, /deliver <id>"');
    expect(skill('deliver')).toContain('**Finishing a red automatic merge** stops at `live-check`');
  });
  it('F9: "push main" names no id, and words naming the level and the id raise it', () => {
    expect(skill('drain')).toContain('Words that name no id authorise nothing, except "push main"');
    expect(flat(readFileSync('CLAUDE.md', 'utf8'))).toContain('without a maintainer\'s words naming the level and the id');
  });
});


// §116 review round 4: the amendments A6 to A9 and the sentences that keep a run from
// stopping a delivery the level has nothing to do with.
describe('the texts after review round 4 (\u00a7116)', () => {
  const doc = (f) => flat(readFileSync(f, 'utf8'));
  const readme = () => doc('intents/README.md');
  it('A6: an undo on origin/main, without a fetch, and no merge by hand', () => {
    expect(readme()).toContain('`--auto` and both `autonomy -- check` kinds also read `origin/main` as last fetched, without fetching, and refuse an intent when it holds an undo of it that local `main` lacks');
    expect(readme()).toContain('An `origin/main` that is only ahead stops nothing');
    expect(doc('.claude/skills/deliver/SKILL.md')).toContain('never merge `origin/main` by hand');
  });
  it('F6: a delivered intent is only reported on, and lower leaves it alone', () => {
    expect(doc('.claude/skills/auto/SKILL.md')).toContain('For an intent whose record on `main` is booked (`merged:` filled in) this rule only reports: no stop, no lowering, nothing written');
    expect(readme()).toContain('Once `main` has booked the delivery nothing lowers it');
  });
  it('A9: the level refuses a change to its own rules', () => {
    expect(readme()).toContain('a change to any script that `deliver.mjs`, `autonomy.mjs` or `check-intent.mjs` imports, directly or not, to those three, to `verify-run.mjs`, `verify-record-io.mjs` or `spawn-intent.mjs`, to `maintainers.yml`, `intents/README.md` or `CLAUDE.md`, or to the `verify` line of `package.json`, runs as `supervised` does, at its own tier');
  });
  it('A7, A8: which approval counts, and finishing a red automatic merge', () => {
    expect(readme()).toContain('a recorded `live_checked:` of any form counts only when it was given on the current review, so after its `reviewed-commit`: an earlier round\'s approval reads as not recorded, for `--auto` and for a plain `/deliver`. An intent that never had the level is unchanged');
    expect(readme()).toContain('and only with a live-check approval on `main`\'s record when the review owes one (`--live-checked` writes it there)');
    expect(doc('.claude/skills/deliver/SKILL.md')).toContain('their words, `--live-checked` writes them to `main`\'s record first');
  });
});
