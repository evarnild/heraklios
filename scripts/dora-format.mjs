// §125: the text of the `## DORA` section of `npm run sdlc:scan`, from the
// plain object `computeDora` returns. Pure; B11's small-count rule lives here.

/** Under 48 h in hours, longer in days, one decimal. */
export const duration = (h) => (h < 48 ? `${h.toFixed(1)} h` : `${(h / 24).toFixed(1)} d`);
const days = (d) => `${d} d`;

/** B11: `k of n`, the percentage only when n is at least 20. */
export const rate = (k, n, noun = '') => `${k} of ${n}${noun ? ` ${noun}` : ''}${n >= 20 ? ` (${Math.round((100 * k) / n)}%)` : ''}`;

/** B11: none for n = 0, the values themselves below 5, else median · p25–p75 · longest. */
export function summary(g, fmt = duration) {
  if (g.n === 0) return 'none';
  if (g.n < 5) return g.values.map(fmt).join(', ');
  return `median ${fmt(g.median)} · p25–p75 ${fmt(g.p25)}–${fmt(g.p75)} · longest ${fmt(g.longest.value)} (§${g.longest.id})`;
}

const withCounts = (g, fmt) => `${summary(g, fmt)} · n=${g.n}${g.noData ? `, no data ${g.noData}` : ''}`;

function lines(m, indent) {
  const f = m.changeFailure;
  const dated = m.restore.found.dateOnly ? ` (${m.restore.found.dateOnly} from a date-only found:, counted from 00:00Z)` : '';
  return [
    `${indent}deployment frequency (deliveries on main): ${m.frequency.count} deliveries · ${m.frequency.perWeek} per week · by month: ${Object.entries(m.frequency.byMonth).sort().map(([k, n]) => `${k}=${n}`).join(' ') || 'none'}`,
    `${indent}lead time (first own commit → delivered): ${withCounts(m.leadTime.commit, duration)}`,
    `${indent}lead time (accepted → delivered, stamped gate): ${withCounts(m.leadTime.acceptedStamped, duration)}`,
    `${indent}lead time (accepted → delivered, date-only gate, whole days): ${withCounts(m.leadTime.acceptedDateOnly, days)}`,
    `${indent}change failure rate (deliveries a follow-up fix or a revert names): ${rate(f.failed, f.of, 'deliveries')} · from ${f.followUps} follow-up fix(es), ${f.reverts} revert(s) · fixes naming no cause: ${f.noCause}`,
    `${indent}time to restore (found → fix delivered): ${withCounts(m.restore.found, duration)}${dated}`,
    `${indent}time to restore (drafted (proxy) → fix delivered): ${withCounts(m.restore.proxy, duration)}`,
  ];
}

/** One line per split, in the same formats. */
function splitLine(name, m) {
  const f = m.changeFailure;
  return `  ${name}: ${m.frequency.count} deliveries · lead ${summary(m.leadTime.commit)} (n=${m.leadTime.commit.n}) · failure ${rate(f.failed, f.of, 'deliveries')} · restore found ${summary(m.restore.found)} (n=${m.restore.found.n}), proxy ${summary(m.restore.proxy)} (n=${m.restore.proxy.n})`;
}

/** The section's lines, B9: four blocks, the splits, then the limits. */
export function doraLines(d) {
  const out = ['', `## DORA (deliveries on main, window ${d.window.from} → ${d.window.to})`, ...lines(d, '')];
  out.push(`  not counted: ${d.notCounted.mergeOriginMain} Merge origin/main, ${d.notCounted.updateMerges} update-from-main merges`);
  out.push('by area (a delivery touching src/, server/, unity/, public/ or the game pages is game):');
  for (const [k, m] of Object.entries(d.byArea).sort()) out.push(splitLine(k, m));
  out.push('by review tier:');
  for (const [k, m] of Object.entries(d.byTier).sort()) out.push(splitLine(k, m));
  out.push('limits:');
  if (!d.limits.length) out.push('  none');
  for (const l of d.limits) out.push(`  - ${l.count}: ${l.text}`);
  return out;
}
