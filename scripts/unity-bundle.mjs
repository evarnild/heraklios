// npm run unity:bundle (§85, B5, B6): bundles the supported entry (hostJson.ts)
// into one IIFE JavaScript file with Vite's build API, stamps it, and writes it
// with `engine.stamp.json` and `demo.json` under the Unity project's
// StreamingAssets. `--check` rebuilds in memory, writes nothing, and exits 1
// when the written bundle is stale or disagrees with the committed DTOs.
//
// The stamp is prepended as a statement, not injected with `define`: its
// sourceHash needs the bundler's own input list, which exists only after a build.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';
import { build } from 'vite';
import { findDemo } from './unity-demo-lib.mjs';
import { generateDtos } from './unity-dtos-lib.mjs';
import { buildStamp, compareStamp, gitFacts, protocolMismatch, staleMessage } from './unity-stamp-lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ENTRY = 'scripts/unity-engine-entry.ts';
export const STAMP_GLOBAL = '__HERAKLIOS_STAMP__';
export const OUT_DIR = path.join(ROOT, 'unity/Heraklios/Assets/StreamingAssets/engine');
export const DTO_FILE = path.join(ROOT, 'unity/Heraklios/Assets/Heraklios/Host/Generated/HostDtos.g.cs');

const runGitIn = (root) => (args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });

/** Bundles in memory: `{ code, inputs: [repo-relative paths] }`. */
export async function bundleInMemory(root = ROOT) {
  const result = await build({
    root,
    configFile: false,
    logLevel: 'silent',
    build: {
      write: false,
      minify: false,
      target: 'es2020',
      emptyOutDir: false,
      lib: { entry: path.join(root, ENTRY), formats: ['iife'], name: 'HeraklionEngine', fileName: 'engine' },
    },
  });
  const outputs = (Array.isArray(result) ? result : [result]).flatMap((r) => r.output);
  const chunk = outputs.find((o) => o.type === 'chunk');
  const inputs = Object.keys(chunk.modules)
    .filter((id) => !id.startsWith('\0') && !id.includes('node_modules'))
    .map((id) => path.relative(root, id).replace(/\\/g, '/'))
    .sort();
  return { code: chunk.code, inputs };
}

/** The stamp for a fresh build: the same function serves the build and `--check`. */
export function stampFor({ root = ROOT, inputs, protocolHash, runGit = runGitIn(root) }) {
  const files = inputs.map((rel) => ({ path: rel, content: fs.readFileSync(path.join(root, rel), 'utf8') }));
  const { commit, dirty } = gitFacts(inputs, runGit);
  return buildStamp({ inputs: files, commit, dirty, protocolHash });
}

export const withStamp = (code, stamp) => `globalThis.${STAMP_GLOBAL} = ${JSON.stringify(stamp)};\n${code}`;

/** Runs a bundle in a fresh `node:vm` context (V8, as in Unity) and returns that context. */
export function loadBundle(code) {
  const context = vm.createContext({});
  vm.runInContext(code, context);
  return context;
}

export async function buildAll({ root = ROOT, runGit } = {}) {
  const { protocolHash } = generateDtos({ rootDir: root });
  const { code, inputs } = await bundleInMemory(root);
  const stamp = stampFor({ root, inputs, protocolHash, runGit });
  return { code: withStamp(code, stamp), stamp, inputs };
}

/** `ProtocolHash = "..."` as the committed C# file states it. */
export function dtoProtocolHash(file = DTO_FILE) {
  const match = /ProtocolHash = "([0-9a-f]+)"/.exec(fs.readFileSync(file, 'utf8'));
  if (!match) throw new Error(`unity-bundle: no ProtocolHash in ${file}`);
  return match[1];
}

/** `--check`: null when the written bundle is fresh, else the refusal text. */
export function checkWritten({ fresh, written, dtoHash }) {
  const compared = compareStamp(written, fresh);
  if (!compared.fresh) return staleMessage(compared.reasons);
  const protocol = protocolMismatch(written.protocolHash, dtoHash) ?? protocolMismatch(fresh.protocolHash, dtoHash);
  return protocol;
}

async function main() {
  const check = process.argv.includes('--check');
  const { code, stamp } = await buildAll();
  if (check) {
    const stampFile = path.join(OUT_DIR, 'engine.stamp.json');
    if (!fs.existsSync(stampFile)) {
      process.stderr.write('unity-bundle: no bundle yet. Run: npm run unity:bundle\n');
      process.exit(1);
    }
    const problem = checkWritten({
      fresh: stamp,
      written: JSON.parse(fs.readFileSync(stampFile, 'utf8')),
      dtoHash: dtoProtocolHash(),
    });
    if (problem) {
      process.stderr.write(`unity-bundle: ${problem}\n`);
      process.exit(1);
    }
    process.stdout.write(`unity-bundle: bundle is fresh (${stamp.engineCommit.slice(0, 8)}${stamp.dirty ? ', dirty' : ''})\n`);
    return;
  }
  const demo = findDemo(loadBundle(code).H);
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, 'engine.bundle.js'), code);
  fs.writeFileSync(path.join(OUT_DIR, 'engine.stamp.json'), `${JSON.stringify(stamp, null, 2)}\n`);
  fs.writeFileSync(path.join(OUT_DIR, 'demo.json'), `${JSON.stringify(demo, null, 2)}\n`);
  process.stdout.write(
    `unity-bundle: wrote engine.bundle.js (${Math.round(code.length / 1024)} KB), engine.stamp.json, demo.json ` +
      `(seed ${demo.seed}, ${demo.steps.length} steps); commit ${stamp.engineCommit.slice(0, 8)}${stamp.dirty ? ' (dirty)' : ''}\n`,
  );
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch((e) => {
    process.stderr.write(`unity-bundle: ${e.message}\n`);
    process.exit(1);
  });
}
