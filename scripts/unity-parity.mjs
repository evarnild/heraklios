// npm run unity:parity [-- --unity] (§85, B13, B14): the parity gate.
//   1. rebundle (never a stale bundle)
//   2. the Node reference, from the unbundled src/, under vitest
//   3. build and run unity/Parity, which replays each case through the C# host
//   with --unity: 4. build the Windows player in batch mode and run its -parity.
// Each step runs after the previous one has exited; never two heavy processes
// at once (docs/runbook.md section 5). `--reference <file>` skips step 2 and
// compares against that file (the deliberate-mismatch proof of AC7).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findTool } from './unity-tools-lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'unity/out');
const ENGINE_DIR = path.join(ROOT, 'unity/Heraklios/Assets/StreamingAssets/engine');
const PARITY_DLL = path.join(ROOT, 'unity/Parity/bin/Release/net11.0/win-x64/Parity.dll');
const PLAYER = path.join(ROOT, 'unity/Heraklios/Build/Heraklios.exe');
const env = { ...process.env, DOTNET_CLI_TELEMETRY_OPTOUT: '1', DOTNET_NOLOGO: '1' };
const args = process.argv.slice(2);
const flagValue = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);

function step(label, command, commandArgs, { allowFailure = false } = {}) {
  process.stdout.write(`\n== ${label}\n`);
  const result = spawnSync(command, commandArgs, { cwd: ROOT, env, stdio: 'inherit' });
  if (result.status !== 0 && !allowFailure) {
    process.stderr.write(`unity-parity: ${label} failed (exit ${result.status ?? 'signal'})\n`);
    process.exit(result.status || 1);
  }
  return result.status ?? 1;
}

function dotnetStep(dotnet, label, dotnetArgs, options) {
  const status = step(label, dotnet, dotnetArgs, options);
  spawnSync(dotnet, ['build-server', 'shutdown'], { env, stdio: 'ignore' });
  return status;
}

function relayVerdict(logFile) {
  if (!fs.existsSync(logFile)) return;
  const lines = fs.readFileSync(logFile, 'utf8').split(/\r?\n/);
  const wanted = /^(parity |PARITY|demo|all \d+ engine calls|engine ready|REFUSED)/;
  process.stdout.write(`\n-- ${path.relative(ROOT, logFile)}\n${lines.filter((l) => wanted.test(l)).join('\n')}\n`);
}

function main() {
  const exists = fs.existsSync;
  const dotnet = findTool('dotnet', { env, exists }).path;
  fs.mkdirSync(OUT, { recursive: true });
  let reference = flagValue('--reference');
  step('1/3 rebundle', process.execPath, ['scripts/unity-bundle.mjs']);
  if (!reference) {
    reference = path.join(OUT, 'parity-reference.json');
    step('2/3 Node reference (unbundled src/, under vitest)', process.execPath, [
      'node_modules/vitest/vitest.mjs', 'run', '--config', 'scripts/unity-reference.vitest.config.mjs',
    ]);
  }
  // The scene's "Run parity" button reads the same reference (a gitignored copy).
  const shared = path.join(ENGINE_DIR, '..', 'parity', 'reference.json');
  fs.mkdirSync(path.dirname(shared), { recursive: true });
  fs.copyFileSync(reference, shared);
  dotnetStep(dotnet, 'build unity/Parity', ['build', 'unity/Parity/Parity.csproj', '-c', 'Release', '-m:1', '--disable-build-servers', '-v', 'q', '-nologo']);
  const status = step('3/3 .NET parity console', dotnet, [PARITY_DLL, ENGINE_DIR, reference, '--demo'], { allowFailure: true });
  if (status !== 0 || !args.includes('--unity')) {
    process.stdout.write(status === 0 ? '\nunity-parity: PARITY OK (.NET)\n' : `\nunity-parity: PARITY FAILED (exit ${status})\n`);
    process.exit(status);
  }
  process.exit(unityStep(reference));
}

function unityStep(reference) {
  const unity = findTool('unity', { env, exists: fs.existsSync }).path;
  const buildLog = path.join(OUT, 'build.log');
  const playerLog = path.join(OUT, 'player.log');
  step('4a build the Windows player (Unity batch mode)', unity, [
    '-batchmode', '-nographics', '-quit', '-projectPath', path.join(ROOT, 'unity/Heraklios'),
    '-executeMethod', 'Heraklios.EditorTools.BuildWindows.Build', '-logFile', buildLog,
  ]);
  const status = step('4b run the player: -parity <reference> -demo', PLAYER, [
    '-batchmode', '-nographics', '-parity', reference, '-demo', '-logFile', playerLog,
  ], { allowFailure: true });
  relayVerdict(playerLog);
  process.stdout.write(status === 0 ? '\nunity-parity: PARITY OK (Unity player)\n' : `\nunity-parity: PARITY FAILED (player exit ${status})\n`);
  return status;
}

main();
