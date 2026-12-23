// §129 AC1, AC10, AC11: the review passes stand in one place, every citation of
// a pass names a live one, the words for leftovers are the same everywhere, and
// the scripts that push, delete or merge are on the Reviewed tier. Reads files
// only, no git. Each check has a planted counter-case.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CLOSINGS_SINCE, leftoverWords } from './open-findings-lib.mjs';
import { isKitText } from './review-checks-lib.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');
const flat = (s) => s.replace(/\s+/g, ' ');
const walk = (dir) =>
  readdirSync(join(ROOT, dir)).flatMap((f) => (statSync(join(ROOT, dir, f)).isDirectory() ? walk(`${dir}/${f}`) : [`${dir}/${f}`]));

const POLICY = read('REVIEW-POLICY.md');
/** Every file of the kit's text (review-checks-lib.mjs → isKitText), path -> text. */
const KIT = Object.fromEntries(
  ['CLAUDE.md', 'AGENTS.md', 'README.md', 'REVIEW-POLICY.md', 'sdlc.md', 'intents/README.md', 'docs/architecture.md', 'docs/runbook.md']
    .concat(['intents/_templates', '.claude/skills', '.claude/agents', '.codex/agents', 'scripts'].flatMap(walk))
    .filter(isKitText)
    .map((path) => [path, read(path)]),
);

// ---- the passes -----------------------------------------------------------------

const PASSES = {
  1: 'Intent and plan match; also gives the reason for a ROUTE',
  3: 'Game: rulebook fidelity, engine/presentation boundary, game footguns',
  4: 'Tests prove the rule, and their setup is real',
  6: 'Numbers and citations',
  7: 'Documentation, and the same rule in several files',
  8: 'Guardrails and hygiene',
  9: 'Kit footguns',
  10: 'Architecture',
  11: 'Merges from `main`',
};

const passesSection = (policy) => /\n## Passes\n([\s\S]*?)\n## /.exec(policy)?.[1] ?? '';
const tableRows = (policy) => Object.fromEntries([...passesSection(policy).matchAll(/^\| (\d+) \| (.+?) \| .+? \|$/gm)].map((m) => [m[1], m[2]]));
const bullets = (policy) => Object.fromEntries([...passesSection(policy).matchAll(/^- \*\*(\d+)\. (.+?)\.\*\*/gm)].map((m) => [m[1], m[2]]));
/** What the policy's table and bullets disagree on with the live passes. */
const passProblems = (policy) =>
  [['table', tableRows(policy)], ['bullets', bullets(policy)]].flatMap(([where, got]) =>
    Object.keys({ ...PASSES, ...got })
      .filter((n) => got[n] !== PASSES[n])
      .map((n) => `${where}: pass ${n} is "${got[n]}", wanted "${PASSES[n]}"`),
  );

/** Words one of which stands near a citation of each pass. */
const SUBJECT = {
  1: /plan|intent|ROUTE|refactor|change|konmari/i,
  3: /game|rule|boundary|footgun/i,
  4: /test|mutant|mutation|setup/i,
  6: /number|citation|measure/i,
  7: /doc|same rule|wording|phrase/i,
  8: /guardrail|hygiene|lint|depend|innerHTML/i,
  9: /footgun|kit|push/i,
  10: /architecture|konmari|where this goes|boundar|principle|layer/i,
  11: /merge/i,
};

/** Citations of a retired pass, of a pass beside no word of its subject, and a count of the passes. */
function citationProblems(files) {
  const out = [];
  for (const [path, text] of Object.entries(files)) {
    const t = flat(text);
    if (/\b(?:ten|nine|\d+) passes\b(?! \d)/i.test(t)) out.push(`${path}: names a number of passes`);
    for (const m of t.matchAll(/\bpass(?:es)?[ -](\d{1,2}(?:(?:, | and )\d{1,2})*)(?![\d.])/gi)) {
      const cited = m[1].match(/\d+/g);
      const near = t.slice(Math.max(0, m.index - 200), m.index) + t.slice(m.index + m[0].length, m.index + 200);
      for (const n of cited) {
        if (!(n in PASSES)) out.push(`${path}: cites pass ${n}, which is not one`);
        else if (cited.length === 1 && !SUBJECT[n].test(near)) out.push(`${path}: "${m[0]}" stands by no word of its subject`);
      }
    }
  }
  return out;
}

/** The items of the setup check (B5) and the kit footguns (B6): they stand in the policy only. */
const LIST_ITEMS = [
  "the engine's own step (`advancePhase`)",
  'the upstream, worktree and origin that the real command gives it',
  'a refusal comes from the guard under test',
  'the test does not itself do a step the code should do',
  'fixtures use different values where the code could mix them up',
  'a push that is forced, or to another ref',
  'git run outside a sandbox in a test',
  'a run stopped halfway and started again',
  'a failed command read as an empty answer',
  'a branch with no upstream, or whose upstream is behind',
  'something changing between a fetch and the push or delete',
  "the user's own git settings",
  'Windows: CRLF, encoding, locked files, signals',
  "a hook's time limit under load",
];
const listProblems = (files) =>
  LIST_ITEMS.flatMap((item) => {
    const holders = Object.keys(files).filter((p) => flat(files[p]).includes(item));
    const problems = holders.filter((p) => p !== 'REVIEW-POLICY.md').map((p) => `${p}: holds "${item}"`);
    return holders.includes('REVIEW-POLICY.md') ? problems : [...problems, `REVIEW-POLICY.md: lacks "${item}"`];
  });

/** The old texts of passes 3, 5 and the game list of pass 9, word for word (B3). */
const GAME_TEXT = [
  "Every rule behaviour checked against `docs/research/`, quoting the passage. Re-read the source yourself; don't trust a citation. Compare the French original where the transcription may be OCR-damaged. A quote silently tidied while cited is a finding. A rule fitted to the one worked example rather than the general sentence is the failure §18 made twice — look for it.",
  'rule logic in `src/engine`/`src/data` with tests; `GameState` mutations push history first; die rolls and phase changes stay undo boundaries; `GameState` shape changes update `saveGame.ts` + `saveStorage.ts` + `SAVE_VERSION`; every ambiguous-rule interpretation has a code comment.',
  "Drift state machine: every frame transition *returns* rather than falling through (§21's recurring bug). AI tiers: headless and AI-vs-AI play stay byte-identical where the change is meant to be presentation-only. Map editor: generated `map.ts` was regenerated, not hand-edited.",
];
const gameProblems = (policy) => GAME_TEXT.filter((text) => !flat(passesSection(policy)).includes(text));

describe('§129 T14: the passes of REVIEW-POLICY.md (AC1)', () => {
  it('the table and the bullets list the live passes, by number and name', () => {
    expect(passProblems(POLICY)).toEqual([]);
    expect(flat(passesSection(POLICY))).toContain('2 and 5 are retired');
    expect(flat(passesSection(POLICY))).toContain('Do not apply: 3 (no game path), 11 (no merge of main).');
  });

  it('keeps the game checks of passes 3, 5 and 9 word for word', () => {
    expect(gameProblems(POLICY)).toEqual([]);
  });

  it('every citation of a pass in the kit names a live one, and no file counts them', () => {
    expect(citationProblems(KIT)).toEqual([]);
  });

  it('the setup and footgun lists stand in the policy only', () => {
    expect(listProblems(KIT)).toEqual([]);
  });

  it('says what the command does not check, and that not-run is for a pass that applies', () => {
    const passes = flat(passesSection(POLICY));
    expect(passes).toContain('do both sides state the same form? The command does not check this.');
    expect(passes).toContain('`not run` is for a pass that applies and was not run');
    expect(passes).toContain('A gap is a finding of this pass, not a new kind.');
    expect(passes).toContain('HIGH when that test is the only proof of a behaviour in the spec, or of a guard on a push or delete');
  });

  it('/review runs the command, and both reviewer agents keep the game items under pass 3', () => {
    expect(flat(read('.claude/skills/review/SKILL.md'))).toContain('npm run review:checks -- <branch>');
    for (const file of ['.claude/agents/heraklios-reviewer.md', '.codex/agents/heraklios-reviewer.toml']) {
      const text = flat(read(file));
      expect(text, file).toContain('npm run review:checks');
      expect(text, file).toMatch(/when pass 3 applies/i);
    }
    expect(read('.codex/agents/heraklios-reviewer.toml')).toContain('Do not modify files');
  });

  it('fails planted copies: a retired number, a renamed pass, a second list, a lost game sentence', () => {
    expect(citationProblems({ 'a.md': 'Pass 2 is the type check. Review pass 5 judges the rule. Passes 3, 5 and 9.' })).toHaveLength(3);
    expect(citationProblems({ 'a.md': 'Review pass 11 judges the colour.' })).toEqual(['a.md: "pass 11" stands by no word of its subject']);
    expect(citationProblems({ 'a.md': 'Run all ten passes.' })).toEqual(['a.md: names a number of passes']);
    expect(passProblems(POLICY.replace('| 9 | Kit footguns |', '| 9 | Script footguns |'))).toHaveLength(1);
    expect(passProblems(POLICY.replace('- **6. Numbers and citations.**', '- **6. Numbers.**'))).toHaveLength(1);
    expect(listProblems({ ...KIT, 'a.md': 'Check for a failed command read as an empty answer.' })).toEqual(['a.md: holds "a failed command read as an empty answer"']);
    expect(gameProblems(POLICY.replace('Map editor', 'The editor'))).toHaveLength(1);
  });
});

// ---- the words for leftovers, and the version -----------------------------------

const skill = (name) => flat(read(`.claude/skills/${name}/SKILL.md`));
const LEFTOVERS = leftoverWords('<id>', [2, 3]);
const wordProblems = (files) =>
  Object.entries(files).flatMap(([path, text]) => {
    const all = flat(text).split('the leftovers of §').length - 1;
    const right = flat(text).split(LEFTOVERS).length - 1;
    return right >= 1 && all === right ? [] : [`${path}: ${right} of ${all} uses of the words are "${LEFTOVERS}"`];
  });

describe('§129 T16: the leftovers (AC10)', () => {
  const files = Object.fromEntries(['auto', 'review', 'deliver'].map((n) => [n, read(`.claude/skills/${n}/SKILL.md`)]));

  it('/auto, /review and /deliver give the words leftoverWords builds', () => {
    expect(wordProblems(files)).toEqual([]);
    expect(wordProblems({ x: files.auto.replace('F2, F3', 'F2 and F3') })).toHaveLength(1);
  });

  it('/auto resumes a blocked dry run with no new round, after one commit', () => {
    const row = read('.claude/skills/auto/SKILL.md').split('\n').find((l) => l.startsWith('| ship dry-run blocked |'));
    expect(row).toContain('no new round');
    expect(row).toContain('§<id>: findings closed');
    expect(skill('deliver')).toContain('§<id>: findings closed');
  });

  it('/auto never claims an id or drafts the follow-up by itself', () => {
    const auto = skill('auto');
    expect(auto).not.toContain('npm run claim');
    const own = auto.split(LEFTOVERS).join('').replace('(`/intent` drafts one)', '');
    expect(own).not.toContain('/intent');
  });
});

describe('§129 T17: the /review version a round is stamped with (G3)', () => {
  it('/auto step 5 reads the skill and the template in the worktree when the passes start', () => {
    const five = flat(/\n## 5\. [\s\S]*?(?=\n## 6\. )/.exec(read('.claude/skills/auto/SKILL.md'))[0]);
    expect(five).toContain('When the round\'s passes start, read `.claude/skills/review/SKILL.md` and `intents/_templates/review.md` **in the worktree**');
    expect(five).toContain('the version that worktree copy states');
  });

  it("the skill's version is not lower than the one the open-findings rule starts at", () => {
    const version = /\n {2}version: (\S+)/.exec(read('.claude/skills/review/SKILL.md'))[1].split('.').map(Number);
    const behind = version.map((n, i) => n - CLOSINGS_SINCE[i]).find((d) => d !== 0) ?? 0;
    expect(behind).toBeGreaterThanOrEqual(0);
  });

  it('the policy states the closing forms, the numbering and the fourth precondition', () => {
    const policy = flat(POLICY);
    for (const form of ['Closed: fixed <hash>', 'Closed: follow-up §<id>', 'Closed: decided <letter> (<who>)', 'open-findings']) {
      expect(policy, form).toContain(form);
    }
    expect(policy).toContain('a new finding takes the next number never used');
    expect(policy).not.toContain('a new round numbers its findings from F1');
    expect(flat(read('sdlc.md'))).toContain('Closed:');
    expect(flat(read('intents/README.md'))).toContain('`Closed:` lines');
  });
});

// ---- the safety scripts ----------------------------------------------------------

const ROW_NAMES = ['deliver', 'deliver-lib', 'deliver-cleanup', 'deliver-evidence', 'main-sync', 'main-sync-lib', 'push-branch', 'push-branch-lib', 'update-branch', 'update-branch-io', 'update-branch-lib', 'claim', 'claim-lib', 'branch-copy-io', 'branch-commit-io', 'spawn-intent'];
const reviewedRow = () => POLICY.split('\n').find((l) => l.startsWith('| **Reviewed** |'));

/** What a script may do that is hard to undo, by the quoted words of its git calls. */
const DANGER = {
  push: /(['"`])push\1/,
  merge: /(['"`])merge\1/,
  rebase: /(['"`])rebase\1/,
  'update-ref': /(['"`])update-ref\1/,
  'branch delete': /(['"`])branch\1.*(['"`])-[dD]\2/,
  'worktree remove': /(['"`])worktree\1.*(['"`])remove\2/,
  'recursive delete': /\brm(?:dir)?(?:Sync)?\(.*\brecursive\b/,
};
/** Files that match and need no second reading, each word with its reason. */
const EXCEPTIONS = {
  'scripts/dora-lib.mjs': { merge: 'a value, not a git call' },
  'scripts/inbox-lib.mjs': { rebase: 'an item kind, not a git call' },
  'scripts/session-io.mjs': { 'recursive delete': 'its own temporary message folder' },
};
function unlisted(files, row) {
  return Object.entries(files).flatMap(([path, text]) => {
    if (row.includes(`\`${path}\``)) return [];
    const code = text.split('\n').filter((l) => !/^\s*(?:\/\/|\/?\*)/.test(l));
    return Object.keys(DANGER)
      .filter((word) => !EXCEPTIONS[path]?.[word] && code.some((l) => DANGER[word].test(l)))
      .map((word) => `${path}: ${word}`);
  });
}
const SCRIPTS = Object.fromEntries(
  readdirSync(join(ROOT, 'scripts'))
    .filter((f) => f.endsWith('.mjs') && !f.endsWith('.test.mjs'))
    .map((f) => [`scripts/${f}`, read(`scripts/${f}`)]),
);

describe('§129 T18: the scripts that push, delete, merge or rebase are Reviewed (AC11)', () => {
  it('the row names each of them, and they exist', () => {
    for (const name of ROW_NAMES) {
      expect(reviewedRow(), name).toContain(`\`scripts/${name}.mjs\``);
      expect(SCRIPTS, name).toHaveProperty([`scripts/${name}.mjs`]);
    }
    expect(POLICY.split('\n').find((l) => l.startsWith('| **Attested** |'))).toContain('`scripts/**` not listed below');
  });

  it('no other script holds such a call, and no exception is unused', () => {
    expect(unlisted(SCRIPTS, reviewedRow())).toEqual([]);
    for (const [path, words] of Object.entries(EXCEPTIONS)) {
      for (const word of Object.keys(words)) expect(SCRIPTS[path], `${path} ${word}`).toMatch(DANGER[word]);
    }
  });

  it('finds planted scripts, but not a comment', () => {
    const planted = {
      'scripts/p.mjs': "git(root, 'push', 'origin', b);",
      'scripts/b.mjs': "run(root, ['branch', '-d', name]);",
      'scripts/r.mjs': 'rmSync(dir, { recursive: true, force: true });',
      'scripts/w.mjs': "git(root, 'worktree', 'remove', p);",
      'scripts/c.mjs': "// git(root, 'push')\n * never 'merge'",
    };
    expect(unlisted(planted, reviewedRow())).toEqual(['scripts/p.mjs: push', 'scripts/b.mjs: branch delete', 'scripts/r.mjs: recursive delete', 'scripts/w.mjs: worktree remove']);
    expect(unlisted({ 'scripts/dora-lib.mjs': "git(root, 'push');" }, reviewedRow())).toEqual(['scripts/dora-lib.mjs: push']);
  });
});
