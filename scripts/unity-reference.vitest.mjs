// Computes the Node parity reference from the UNBUNDLED src/ (§85, B13 step 2):
// `parityPayload` for seeds 7, 42 and 2026 at turnCap 7 (§70's set), and the
// demo replayed on the unbundled facade. Writes the JSON the C# side compares
// with (a gitignored file; recomputed on every run, never committed).
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { createHostJson } from '../src/engine/hostJson.ts';
import { parityPayload } from '../src/engine/parity.ts';
import { replayDemo } from './unity-demo-lib.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = process.env.HERAKLIOS_PARITY_REFERENCE ?? path.join(root, 'unity/out/parity-reference.json');
const demoFile = process.env.HERAKLIOS_DEMO ?? path.join(root, 'unity/Heraklios/Assets/StreamingAssets/engine/demo.json');
const sha256 = (text) => createHash('sha256').update(text, 'utf8').digest('hex');

it('writes the Node parity reference', async () => {
  const cases = [];
  for (const seed of [7, 42, 2026]) {
    const payload = await parityPayload(seed, 7);
    cases.push({ name: `seed${seed}`, seed, turnCap: 7, hash: sha256(payload), payload });
  }
  const demoState = replayDemo(createHostJson(), JSON.parse(fs.readFileSync(demoFile, 'utf8')));
  const reference = { cases, demo: { name: 'demo', hash: sha256(demoState), state: demoState } };
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(reference));
  expect(cases).toHaveLength(3);
});
