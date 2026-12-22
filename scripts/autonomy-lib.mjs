// §116: the autonomy level and what it lets the coordinator do. Pure: no fs, no
// git. It imports only maintainers-lib and stops-lib, never intent-check-lib
// (which imports this file), so there is no cycle.
import { isKnownPerson, parseNamedStamp } from './maintainers-lib.mjs';

const unset = (v) => v === undefined || v === '' || (Array.isArray(v) && v.length === 0);

const LEVEL_FORMS = '`supervised` (or empty), `deliver <YYYY-MM-DDTHH:MMZ> <handle>@<computer>` or `deliver <YYYY-MM-DDTHH:MMZ> by-agent <handle>@<computer>`';

/**
 * Reads `autonomy:` (§116 B1, B2). Absent, empty or `supervised` is today's
 * gates. `deliver <stamp> <who>` (a maintainer wrote it) and `deliver <stamp>
 * by-agent <who>` (an agent, on their words) are the raised level. Anything
 * else is malformed, never "supervised": `full`, a bare `deliver`, a bare
 * date, a `by-auto` level (an agent or script must never raise it), or a
 * person not in `people`.
 *
 * @returns {{state:'supervised'}|{state:'deliver',stamp:string,by:'owner'|'agent',who:string}|{state:'malformed',reason:string}}
 */
export function parseAutonomy(value, people = null) {
  if (unset(value) || value === 'supervised') return { state: 'supervised' };
  const bad = (reason) => ({ state: 'malformed', reason: `${reason}; the forms are ${LEVEL_FORMS}` });
  if (typeof value !== 'string') return bad('not a text value');
  const m = /^deliver (.+)$/.exec(value);
  if (!m) return bad(`"${value}" is not a level`);
  const named = parseNamedStamp(m[1]);
  if (!named) return bad(`"${m[1]}" is not a stamp and a person`);
  if (named.by === 'auto') return bad('a by-auto level would let a script raise itself');
  if (people && !isKnownPerson(people, named.who)) return bad(`${named.who} is not in maintainers.yml`);
  return { state: 'deliver', stamp: named.stamp, by: named.by, who: named.who };
}

/**
 * §107: the current round's live-check result: the first `result: <value>` line
 * (with or without a leading `- `) in the `## Live check` section, before the
 * first `# Round <n> (history)` heading. Returns `pass`, `fail`,
 * `pass pending owner` or null.
 */
export function liveCheckResult(text) {
  const current = text.split(/^# Round \d+ \(history\)/m)[0];
  let inSection = false;
  for (const raw of current.split(/\r?\n/)) {
    if (/^## /.test(raw)) inSection = /^## Live check\s*$/.test(raw);
    else if (inSection) {
      const m = /^(?:- )?result:\s*(pass pending owner|pass|fail)\s*$/.exec(raw);
      if (m) return m[1];
    }
  }
  return null;
}

/** The fields a maintainer's own words record: `by-auto` is never one of them. */
const NO_AUTO_FIELDS = ['intent_accepted', 'spec_accepted', 'plan_approved', 'auto_authorized'];

/**
 * §116 B2, B9: error strings (without the file prefix) for a malformed
 * `autonomy:` and for `by-auto` on a field that is not `live_checked:` or
 * `delivered:`.
 */
export function autonomyProblems({ metadata, people = null }) {
  const out = [];
  const level = parseAutonomy(metadata.autonomy, people);
  if (level.state === 'malformed') out.push(`autonomy ${level.reason}; got ${JSON.stringify(metadata.autonomy)}.`);
  for (const field of NO_AUTO_FIELDS) {
    const v = metadata[field];
    if (typeof v === 'string' && parseNamedStamp(v)?.by === 'auto') out.push(`${field}: \`by-auto\` is valid only on \`live_checked:\` and \`delivered:\`; got ${JSON.stringify(v)}.`);
  }
  return out;
}
