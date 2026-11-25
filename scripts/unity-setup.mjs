// npm run unity:setup (§85, B2): restore the pinned NuGet packages, copy the
// five DLLs (and the native licence) into the Unity project's Plugins, then run
// the bundle step. Idempotent: a file already identical is left alone, so an open
// editor does not see a changed DLL. Each step runs after the previous exits.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findTool, pluginCopies } from './unity-tools-lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PLUGINS = path.join(ROOT, 'unity/Heraklios/Assets/Plugins');
const env = { ...process.env, DOTNET_CLI_TELEMETRY_OPTOUT: '1', DOTNET_NOLOGO: '1' };

function run(command, args) {
  const result = spawnSync(command, args, { cwd: ROOT, env, stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`${path.basename(command)} ${args[0]} failed (exit ${result.status ?? 'signal'})`);
}

/** The NuGet global packages folder: NUGET_PACKAGES, else `dotnet nuget locals`, else the default. */
function packagesFolder(dotnet) {
  if (env.NUGET_PACKAGES) return env.NUGET_PACKAGES;
  const out = spawnSync(dotnet, ['nuget', 'locals', 'global-packages', '-l'], { env, encoding: 'utf8' }).stdout ?? '';
  const match = /global-packages:\s*(.+)/.exec(out);
  return match ? match[1].trim() : path.join(os.homedir(), '.nuget', 'packages');
}

function copyIfChanged(from, to) {
  if (!fs.existsSync(from)) throw new Error(`unity-setup: ${from} is missing after restore`);
  if (fs.existsSync(to) && fs.readFileSync(from).equals(fs.readFileSync(to))) return false;
  fs.copyFileSync(from, to);
  return true;
}

function main() {
  const exists = (p) => fs.existsSync(p);
  const dotnet = findTool('dotnet', { env, exists });
  process.stdout.write(`unity-setup: dotnet at ${dotnet.path} (${dotnet.how})\n`);
  try {
    const unity = findTool('unity', { env, exists });
    process.stdout.write(`unity-setup: Unity at ${unity.path} (${unity.how})\n`);
  } catch (e) {
    process.stdout.write(`unity-setup: note: ${e.message}\n(setup does not need the editor; opening the project does)\n`);
  }
  run(dotnet.path, ['restore', 'unity/Restore/Restore.csproj', '--disable-build-servers']);
  fs.mkdirSync(PLUGINS, { recursive: true });
  const packages = packagesFolder(dotnet.path);
  let changed = 0;
  for (const { from, to } of pluginCopies()) {
    if (copyIfChanged(path.join(packages, from), path.join(PLUGINS, to))) changed += 1;
  }
  process.stdout.write(`unity-setup: ${changed} plugin file(s) copied, ${pluginCopies().length - changed} already current\n`);
  spawnSync(dotnet.path, ['build-server', 'shutdown'], { env, stdio: 'ignore' });
  run(process.execPath, ['scripts/unity-bundle.mjs']);
  process.stdout.write('unity-setup: done\n');
}

try {
  main();
} catch (e) {
  process.stderr.write(`${e.message}\n`);
  process.exit(1);
}
