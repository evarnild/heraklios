// Traces the counter silhouettes from the scanned counter sheet.
//
//   node tools/counter-trace/trace.mjs [--scan <jpg>] [--check]
//
// Reads the scan (default: docs/Jeux & stratégie 06 - Heraklios - Encart.jpg,
// which is not in the repository; --scan or the HERAKLIOS_SCAN variable points
// elsewhere), finds the counter grid, averages the yellow copies of each type,
// traces each silhouette, measures its overlap with the averaged scan and writes
// src/ui/counterArt/silhouettes.ts, docs/counter-trace/report.json and
// docs/counter-trace/sheet.png. With --check it writes nothing and says whether
// the files on disk are what a run would write. See README.md.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { openBrowser } from './browser.mjs';
import { alignAndAverage, correlation } from './average.mjs';
import { TYPE_IDS, copiesOf } from './cells.mjs';
import { findGrid, luminance } from './grid.mjs';
import { checkCell, lineWidth, printMetrics, sampleBlockColors } from './measure.mjs';
import { DETAILS } from './details.mjs';
import { detailProblems, detailReport, runTypeDetails } from './detailPass.mjs';
import { composeSheet, cropsOverlay, silhouetteModule, typeTiles } from './outputs.mjs';
import { PARAMS, blockLevels, copiesInk, cropTransform, halfMask, iou, nominalSize, silhouetteOf, toCounterUnits, tracePath } from './pipeline.mjs';

const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..', '..');
const REGION = { x: 0, y: 100, w: 830, h: 3231 };
// Where the first cell lines are, read off the scan (scan x, y, pitch; y is relative to REGION.y).
const START = { x0: 36, y0: 57.4, pitchX: 73.1, pitchY: 76.05 };
const TARGET = 0.9;

function parseArgs(argv) {
  const args = { scan: process.env.HERAKLIOS_SCAN, check: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--scan') args.scan = argv[++i];
    else if (argv[i] === '--check') args.check = true;
  }
  if (!args.scan) {
    const name = 'Jeux & stratégie 06 - Heraklios - Encart.jpg';
    const candidates = [path.join(root, 'docs', name), path.join(root, '..', '..', 'heraklios', 'docs', name)];
    args.scan = candidates.find((c) => fs.existsSync(c)) ?? candidates[0];
  }
  return args;
}

function analyseType(type, ctx) {
  const { gray, grid, nominal, levels } = ctx;
  const w = Math.round((nominal.w - 2 * PARAMS.inset) * PARAMS.scale);
  const h = Math.round((nominal.h - 2 * PARAMS.inset) * PARAMS.scale);
  const copies = copiesInk(gray, REGION.w, REGION.h, grid, nominal, levels, type);
  const aligned = alignAndAverage(copies, w, h, PARAMS.alignRange);
  const sil = silhouetteOf(aligned.mean, w, h);
  return { type, w, h, copies: copies.length, aligned, sil, d: tracePath(sil.field, w, h, nominal) };
}

function agreement(results) {
  // Copies of a type must resemble each other, and differ from the other types.
  const problems = [];
  for (const r of results) {
    const worst = Math.min(...r.aligned.scores);
    if (worst < 0.9) problems.push(`${r.type}: a copy correlates ${worst.toFixed(3)} with the average (cells.mjs wrong?)`);
    for (const o of results) {
      if (o !== r && correlation(r.aligned.mean, o.aligned.mean) > 0.9) problems.push(`${r.type} and ${o.type} look alike`);
    }
  }
  return problems;
}

function checkAllCells(gray, grid, nominal) {
  const failed = [];
  const blocks = [0, 1, 2, 3].map((b) => blockLevels(gray, REGION.w, grid, b));
  for (let r = 0; r < 40; r++) {
    for (let c = 0; c < 10; c++) {
      const lv = blocks[Math.floor(r / 10)];
      const res = checkCell({ gray, w: REGION.w, h: REGION.h }, grid, nominal, r, c, { paper: lv.paper, contrast: 0.3 * (lv.paper - lv.ink) });
      if (!res.ok) failed.push({ block: Math.floor(r / 10), row: r % 10, col: c, sides: res.sides });
    }
  }
  return failed;
}

/**
 * Rasterises every type's fill and every stroke (separately, for the details' own coverage).
 * `masks[i]` is the fill and the strokes together, the Vector the score is measured on;
 * `fills[i]` the fill alone; `strokeMasks[i][k]` the strokes of detail k.
 */
async function rasteriseAll(browser, results, runs, tr, w, h) {
  const items = [];
  results.forEach((r, i) => {
    items.push({ d: r.d, ...tr });
    for (const u of runs[i]) for (const st of u.result.strokes) items.push({ d: st.path, width: st.width, ...tr });
  });
  const flat = await browser.rasterise(items, w, h);
  const masks = [];
  const fills = [];
  const strokeMasks = [];
  let at = 0;
  results.forEach((_, i) => {
    const fill = flat[at++];
    fills.push(fill);
    const all = Uint8Array.from(fill);
    const per = runs[i].map((u) => {
      const m = new Uint8Array(w * h);
      for (let k = 0; k < u.result.strokes.length; k++) {
        const one = flat[at++];
        for (let j = 0; j < m.length; j++) m[j] |= one[j];
      }
      for (let j = 0; j < m.length; j++) all[j] |= m[j];
      return m;
    });
    strokeMasks.push(per);
    masks.push(all);
  });
  return { masks, fills, strokeMasks };
}

const round = (v, n = 4) => Number(v.toFixed(n));

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(args.scan)) {
    console.error(`scan not found: ${args.scan}\nPass --scan <path to the Encart jpg> or set HERAKLIOS_SCAN.`);
    process.exit(2);
  }
  const browser = await openBrowser(args.scan);
  try {
    const region = await browser.region(REGION.x, REGION.y, REGION.w, REGION.h);
    const gray = luminance(region.data, REGION.w, REGION.h);
    const grid = findGrid(gray, REGION.w, REGION.h, START);
    const nominal = nominalSize(grid);
    const levels = blockLevels(gray, REGION.w, grid, 0);
    const ctx = { gray, grid, nominal, levels };
    const failed = checkAllCells(gray, grid, nominal);
    const results = TYPE_IDS.map((t) => analyseType(t, ctx));
    const problems = agreement(results);
    if (failed.length > 0 || problems.length > 0) {
      console.error('crops not whole:', JSON.stringify(failed));
      console.error(problems.join('\n'));
      process.exit(1);
    }
    const tr = cropTransform(nominal);
    const w = results[0].w;
    const h = results[0].h;
    const runs = results.map((r) => runTypeDetails(DETAILS[r.type] ?? [], r, w, h, nominal));
    const { masks, fills, strokeMasks } = await rasteriseAll(browser, results, runs, tr, w, h);
    const colors = [0, 1, 2, 3].map((b) => sampleBlockColors(region.data, REGION.w, grid, nominal, b));
    await finish({ args, browser, results, runs, masks, fills, strokeMasks, colors, ctx, w, h, failed, region });
  } finally {
    await browser.close();
  }
}

async function finish({ args, browser, results, runs, masks, fills, strokeMasks, colors, ctx, w, h, failed, region }) {
  const { gray, grid, nominal, levels } = ctx;
  const scores = {};
  const sharpScores = {};
  const paths = {};
  results.forEach((r, i) => {
    const target = halfMask(r.sil.field);
    // The score is the FILL's overlap, as §108 measured it (§114 decision 1a): a thin stroke is fainter than half ink on the average, so it would count against the overlap by construction. Strokes are judged by `present`.
    sharpScores[r.type] = round(iou(fills[i], target, r.sil.digits));
    scores[r.type] = round(iou(fills[i], halfMask(r.aligned.mean), r.sil.digits));
    paths[r.type] = r.d;
  });
  const metrics = printMetrics(results.map((r) => r.sil.digitBoxes), (p) => toCounterUnits(p, nominal));
  const borderWidth = lineWidth(gray, REGION.w, REGION.h, grid, nominal, levels.paper);
  metrics.borderWidth = round((borderWidth / nominal.w) * 100, 2);
  const aspect = round(nominal.h / nominal.w);
  const strokes = Object.fromEntries(results.map((r, i) => [r.type, runs[i].flatMap((u) => u.result.strokes)]));
  const detailReports = runs.map((list, i) => list.map((u, k) => detailReport(u, strokeMasks[i][k], fills[i], w, h)));
  const detailProblemList = runs.flatMap((list, i) => list.flatMap((u, k) => detailProblems(results[i].type, u.detail, detailReports[i][k], u.result.strokes)));
  const ts = silhouetteModule({ aspect, paths, strokes, colors, scores, metrics });
  const report = {
    params: PARAMS,
    scan: { width: 5006, height: 3331 },
    grid: { verticalLines: grid.xl.map((v) => round(v, 2)), rowLines: grid.ys.length, nominal: { w: round(nominal.w, 3), h: round(nominal.h, 3) }, aspect },
    crops: { total: 400, whole: 400 - failed.length, failed },
    levels: { paper: round(levels.paper, 1), ink: round(levels.ink, 1) },
    colors,
    metrics,
    types: Object.fromEntries(
      results.map((r) => [
        r.type,
        {
          copies: r.copies,
          strokesSha256: createHash('sha256').update(JSON.stringify(strokes[r.type])).digest('hex'),
          score: scores[r.type],
          scoreAgainstTracedField: sharpScores[r.type],
          ...(detailReports[results.indexOf(r)].length > 0 ? { details: detailReports[results.indexOf(r)] } : {}),
          copyCorrelationMin: round(Math.min(...r.aligned.scores), 3),
          shifts: r.aligned.shifts.map((s) => [s.dx, s.dy]),
        },
      ]),
    ),
  };
  const sheet = buildSheet({ results, masks, colors, w, h, detailReports });
  const png = await browser.png(sheet.width, sheet.height, sheet.data, sheet.labels);
  const overlay = cropsOverlay({ rgba: region.data, rw: REGION.w, rh: REGION.h, grid, failed });
  const crops = await browser.jpeg(overlay.width, overlay.height, overlay.data);
  const files = [
    ['src/ui/counterArt/silhouettes.ts', ts],
    ['docs/counter-trace/report.json', `${JSON.stringify(report, null, 2)}\n`],
    ['docs/counter-trace/sheet.png', png],
    ['docs/counter-trace/crops.jpg', crops],
  ];
  for (const t of TYPE_IDS) console.log(`${t.padEnd(20)} copies ${String(copiesOf(t).length).padStart(2)}  score ${scores[t].toFixed(4)}  (traced field ${sharpScores[t].toFixed(4)})`);
  const low = TYPE_IDS.filter((t) => scores[t] < TARGET);
  if (low.length > 0) console.error(`BELOW ${TARGET}: ${low.join(', ')}`);
  for (const p of detailProblemList) console.error(`DETAIL: ${p}`);
  const failing = low.length > 0 || detailProblemList.length > 0;
  if (args.check) {
    // Git may check text files out with CRLF line ends; the content is what counts.
    const text = (buf) => (typeof buf === 'string' ? buf : buf.toString('latin1')).replace(/\r\n/g, '\n');
    const same = (f, content) => {
      const disk = fs.readFileSync(path.join(root, f));
      return /\.(png|jpg)$/.test(f) ? Buffer.compare(disk, content) === 0 : text(disk) === text(content);
    };
    const stale = files.filter(([f, content]) => !fs.existsSync(path.join(root, f)) || !same(f, content));
    console.log(stale.length === 0 ? 'files on disk match a fresh run' : `differ: ${stale.map(([f]) => f).join(', ')}`);
    process.exit(stale.length === 0 && !failing ? 0 : 1);
  }
  for (const [f, content] of files) {
    fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
    fs.writeFileSync(path.join(root, f), content);
  }
  if (failing) process.exit(1);
}

/** A short reading of a type's details for the sheet: `bow string 0.97, hull closed, oars 8 / banks 3`. */
function detailSummary(reports) {
  return reports
    .map((d) => {
      const bits = [`${d.name} ${d.present}`];
      if (d.closed !== undefined) bits.push(d.closed ? 'closed' : 'OPEN');
      if (d.banks !== undefined) bits.push(`${d.oars} oars / ${d.banks} banks`);
      return bits.join(' ');
    })
    .join(', ');
}

function buildSheet({ results, masks, colors, w, h, detailReports }) {
  const tiles = [];
  results.forEach((r, i) => {
    tiles.push(
      ...typeTiles({ mean: r.aligned.mean, vector: masks[i], target: halfMask(r.aligned.mean), digits: r.sil.digits, w, colors: colors[0] }),
    );
  });
  const sheet = composeSheet(tiles, 6, w, h);
  sheet.labels = results.map((r, i) => {
    const o = sheet.origin(i * 3);
    return { x: o.x + 6, y: o.y + h - 8, text: `${r.type} (${r.copies}) scan average | Vector | overlap` };
  });
  results.forEach((_, i) => {
    if (detailReports[i].length === 0) return;
    const o = sheet.origin(i * 3);
    sheet.labels.push({ x: o.x + 6, y: o.y + h - 28, text: detailSummary(detailReports[i]) });
  });
  return sheet;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
