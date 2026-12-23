// §129 B13, B14: which findings and surviving mutants of a review.md are not
// settled, and whether the rule applies to that report. Pure: the git facts a
// `Closed:` line needs are passed in (open-findings-io.mjs). Everything it
// cannot read counts as open, so a reader that is too strict stops a delivery
// and one that is wrong never lets a finding through unseen.

/** The first `/review` version whose reports the rule applies to (§129 B14). It never changes after the merge. */
export const CLOSINGS_SINCE = [0, 5, 0];

/** The note for a report whose first line is no readable stamp (§129 G4). */
export const UNSTAMPED_NOTE = 'open findings not checked: review.md has no /review stamp';

const STAMP = /^<!-- generated-by: heraklios\/review@(\d+)\.(\d+)\.(\d+) -->$/;

/** The `/review` version on the report's first line, as numbers, or null. */
export function stampVersion(text) {
  const first = String(text).replace(/^\uFEFF/, '').split('\n')[0].replace(/\r$/, '');
  const m = STAMP.exec(first);
  return m ? m.slice(1).map(Number) : null;
}

const compareVersions = (a, b) => a.map((n, i) => n - b[i]).find((d) => d !== 0) ?? 0;

/** 'yes' when the rule applies, 'no' for an older report, 'unstamped' when there is no readable stamp. */
export function ruleApplies(text) {
  const version = stampVersion(text);
  if (!version) return 'unstamped';
  return compareVersions(version, CLOSINGS_SINCE) >= 0 ? 'yes' : 'no';
}

/** The one place a script writes the words that ask for the follow-up intent (§129 B15). */
export const leftoverWords = (id, numbers) => `/intent --fix the leftovers of §${id}: ${numbers.map((n) => `F${n}`).join(', ')}`;

const quoted = (line) => (line.length > 80 ? `${line.slice(0, 80)}…` : line);

/**
 * The lines of every `## <name>` section of the current round (nothing from
 * `# Round <n> (history)` on), HTML comments that start a line removed. A `## `
 * line inside a code fence does not end a section. Null when there is none.
 */
export function sectionLines(text, name) {
  const lines = String(text).replace(/\r\n/g, '\n').replace(/^<!--[\s\S]*?-->[ \t]*$/gm, '').split('\n');
  const out = [];
  let inside = false;
  let found = false;
  let fence = false;
  for (const line of lines) {
    if (/^\s*```/.test(line)) fence = !fence;
    else if (!fence && /^# Round \d+ \(history\)/.test(line)) break;
    else if (!fence && /^## /.test(line)) {
      inside = line.slice(3).startsWith(name);
      found ||= inside;
      continue;
    }
    if (inside) out.push(line);
  }
  return found ? out : null;
}

const HEAD = /^\*\*F(\d+) · (CRITICAL|HIGH|MEDIUM|LOW)\*\*/;
/** A line that opens with bold text naming a severity: a finding written in another form. */
const BOLD_SEVERITY = /^\s*(?:(?:[-*+]|\d+\.|#+)\s+)?\*\*[^*]*\b(?:CRITICAL|HIGH|MEDIUM|LOW)\b[^*]*\*\*/;

/** Splits the section into blocks at each `**F<n> · <SEVERITY>**`; the lines before the first are `before`. */
function splitBlocks(lines) {
  const before = [];
  const blocks = [];
  for (const line of lines) {
    const head = HEAD.exec(line);
    if (head) blocks.push({ number: Number(head[1]), severity: head[2], lines: [line] });
    else if (blocks.length) blocks.at(-1).lines.push(line);
    else before.push(line);
  }
  return { before: before.filter((l) => l.trim()), blocks };
}

/**
 * The current round's findings: `{ findings, unreadable }`. The section is one
 * line starting `None` or `- none`, or finding blocks; anything else is
 * unreadable, and so is a repeated number.
 */
export function readFindings(text) {
  const lines = sectionLines(text, 'Findings');
  if (!lines) return { findings: [], unreadable: ['there is no "## Findings" section'] };
  const { before, blocks } = splitBlocks(lines);
  if (!blocks.length && before.length === 1 && /^(?:- none|None)\b/i.test(before[0])) return { findings: [], unreadable: [] };
  const unreadable = [];
  if (before.length) unreadable.push(`text before the first finding: "${quoted(before[0])}"`);
  if (!blocks.length && !before.length) unreadable.push('the "## Findings" section is empty');
  const seen = new Set();
  for (const block of blocks) {
    if (seen.has(block.number)) unreadable.push(`F${block.number} is used twice`);
    seen.add(block.number);
    for (const line of block.lines.slice(1)) {
      if (BOLD_SEVERITY.test(line)) unreadable.push(`not a finding's form: "${quoted(line.trim())}"`);
    }
  }
  return { findings: blocks, unreadable };
}

const noCodeSpans = (line) => line.replace(/`[^`]*`/g, '');
const SURVIVED = /\bsurviv(?:ed|es)\b/i;

/** The cells of a table row, code spans removed first so a `|` inside one splits nothing. */
const cellsOf = (line) => noCodeSpans(line).replace(/\\\|/g, '/').trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

/** The bullets of the section, each with its indented continuation lines, and its table rows. */
function rowsAndBullets(lines) {
  const items = [];
  let header = null;
  let bullet = null;
  lines.forEach((line, i) => {
    if (/^\s*\|/.test(line)) {
      bullet = null;
      if (/^[\s|:-]+$/.test(line)) return;
      if (/^[\s|:-]+$/.test(lines[i + 1] ?? '') && /-/.test(lines[i + 1])) header = cellsOf(line);
      else items.push({ source: line, cells: cellsOf(line), header });
      return;
    }
    header = null;
    if (/^\s*(?:[-*+]|\d+\.)\s/.test(line)) {
      bullet = { source: line, cells: null };
      items.push(bullet);
    } else if (bullet && /^\s+\S/.test(line)) bullet.source += ` ${line.trim()}`;
    else bullet = null;
  });
  return items;
}

/**
 * The surviving mutants under `## Mutants`: each table row or bullet whose
 * Result cell (the whole row when there is no such column) says survived.
 * `{ name, numbers, equivalent }`, the F<n> and the reason read outside the
 * first cell (the mutant's own name may look like one) and outside code spans.
 */
export function readSurvivors(text) {
  const survivors = [];
  for (const item of rowsAndBullets(sectionLines(text, 'Mutants') ?? [])) {
    const column = item.header ? item.header.findIndex((c) => /^result\b/i.test(c.replace(/\*/g, ''))) : -1;
    const whole = item.cells ? item.cells.join(' | ') : noCodeSpans(item.source);
    if (!SURVIVED.test(column >= 0 ? (item.cells[column] ?? '') : whole)) continue;
    const rest = item.cells ? item.cells.slice(1).join(' | ') : whole;
    survivors.push({
      name: `survivor "${quoted(item.source.trim())}"`,
      numbers: [...rest.matchAll(/\bF(\d+)\b/g)].map((m) => Number(m[1])),
      equivalent: /\bequivalent\s*(?:—|–| - )\s*\S/i.test(rest),
    });
  }
  return survivors;
}

const CLOSED = /^Closed: (?:fixed ([0-9a-f]{7,40})|follow-up §(\d+)|decided ([a-z]) \([^()]+\))\.?$/;

/** Whether `intentText` names `§<id> F<n>`, alone or in a list (`§9 F2, F3 and F5`). */
export function namesFinding(intentText, id, number) {
  const flat = String(intentText).replace(/\s+/g, ' ');
  const lists = flat.matchAll(new RegExp(`§${id} (F\\d+(?:(?:, and | and |, ?)F\\d+)*)`, 'g'));
  return [...lists].some((m) => m[1].match(/\d+/g).map(Number).includes(number));
}

function followUpProblem({ number }, other, id, facts) {
  if (other === String(id)) return `follow-up §${other} is this intent itself`;
  const found = facts.followUp(other);
  if (!found) return `follow-up §${other} is not on main`;
  if (found.merged || found.status === 'done') return `follow-up §${other} is already delivered`;
  if (found.status === 'abandoned') return `follow-up §${other} is abandoned`;
  if (!namesFinding(found.intent, id, number)) return `follow-up §${other}'s intent.md does not name §${id} F${number}`;
  return null;
}

/** §129 A2: a decision to keep a finding as it is closes only a "Needs decision:" finding with that letter taken. */
function decidedProblem(block, letter) {
  const lines = block.lines.map((l) => l.trim());
  if (!lines.some((l) => /^(?:\*\*)?Needs decision:/.test(l))) return '"decided" closes only a "Needs decision:" finding';
  const at = lines.findIndex((l) => /^(?:\*\*)?Recommend\b/.test(l));
  if (at < 0) return 'it has no "Recommend" line';
  const rest = lines.slice(at);
  const end = rest.findIndex((l) => l === '' || l.startsWith('Closed:'));
  const recommend = rest.slice(0, end < 0 ? rest.length : end).join(' ');
  return new RegExp(`→ taken: ${letter}\\.?$`).test(recommend) ? null : `its "Recommend" line does not end in "→ taken: ${letter}"`;
}

/** Why a finding's block is not settled, or null. */
function blockProblem(block, id, facts) {
  const lines = block.lines.map((l) => l.replace(/`/g, '').trim()).filter(Boolean);
  const closings = lines.filter((l) => /^Closed:/.test(l));
  if (!closings.length) return 'no "Closed:" line';
  if (closings.length > 1) return 'more than one "Closed:" line';
  if (lines.at(-1) !== closings[0]) return '"Closed:" is not the last line of the finding';
  const m = CLOSED.exec(closings[0]);
  if (!m) return `unreadable "${quoted(closings[0])}"`;
  const [, hash, other, letter] = m;
  if (hash) return facts.isFixed(hash) ? null : `fixed ${hash} is not in the reviewed code`;
  if (other) return followUpProblem(block, other, id, facts);
  return decidedProblem(block, letter);
}

/**
 * Everything in the current round that may not ship: `{ number, name, why }`
 * (`number` null for what names no finding). `facts` is `{ isFixed(hash),
 * followUp(id) -> { status, merged, intent } | null }`.
 */
export function openFindings({ text, id, facts }) {
  const { findings, unreadable } = readFindings(text);
  const open = unreadable.map((why) => ({ number: null, name: 'unreadable', why }));
  for (const block of findings) {
    const why = blockProblem(block, id, facts);
    if (why) open.push({ number: block.number, name: `F${block.number}`, why });
  }
  const known = new Set(findings.map((f) => f.number));
  for (const survivor of readSurvivors(text)) {
    if (survivor.equivalent || survivor.numbers.some((n) => known.has(n))) continue;
    open.push({ number: null, name: survivor.name, why: 'it names no finding of "## Findings" and no "equivalent — <why>"' });
  }
  return open;
}

/** The text of the `open-findings` stop: each one named, then the words that ask for a follow-up. */
export function openMessage(id, open) {
  const each = open.map((o) => `${o.name} (${o.why})`).join('; ');
  const numbers = [...new Set(open.map((o) => o.number).filter((n) => n !== null))];
  const words = numbers.length ? `\nFor leftovers, ask: ${leftoverWords(id, numbers)}` : '';
  return `review.md is not settled (REVIEW-POLICY.md → "The report"): ${each}.${words}`;
}
