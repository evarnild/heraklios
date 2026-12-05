// Finding `dotnet` and the Unity editor (§85, B2, assumption 8). Pure: the file
// system and the environment are injected, so the lookup is tested without either.
//
// Order: the environment override (HERAKLIOS_DOTNET, HERAKLIOS_UNITY), then
// PATH, then the default Windows locations. For Unity the order is the other
// way round: a `Unity.exe` on PATH may be Unity Hub's shim, not the editor of
// the project's version, so the exact editor path wins over it. A missing tool throws, naming the
// tool, where it looked and how to install it; it never returns a guess.
import path from 'node:path';

export const UNITY_VERSION = '6000.6.12f1';

const HINTS = {
  dotnet: 'Install the .NET SDK (https://dotnet.microsoft.com/download) or set HERAKLIOS_DOTNET to dotnet.exe.',
  unity: `Install Unity ${UNITY_VERSION} through Unity Hub or set HERAKLIOS_UNITY to Unity.exe.`,
};

const ENV_NAMES = { dotnet: 'HERAKLIOS_DOTNET', unity: 'HERAKLIOS_UNITY' };

/** Where each tool lives by default on Windows. Unity Hub's editor folder is on any drive. */
export function defaultLocations(tool, version = UNITY_VERSION) {
  if (tool === 'dotnet') return ['C:\\Program Files\\dotnet\\dotnet.exe'];
  return ['C', 'D', 'E'].flatMap((drive) => [
    `${drive}:\\Program Files\\Unity\\Hub\\Editor\\${version}\\Editor\\Unity.exe`,
    `${drive}:\\Program Files\\Unity Hub\\${version}\\Editor\\Unity.exe`,
  ]);
}

function pathCandidates(tool, env) {
  const names = tool === 'dotnet' ? ['dotnet.exe', 'dotnet'] : ['Unity.exe'];
  const dirs = (env.PATH ?? env.Path ?? '').split(path.delimiter).filter(Boolean);
  return dirs.flatMap((dir) => names.map((name) => path.join(dir, name)));
}

/**
 * `{ path, how }`, where `how` says which rule found it. `exists(p)` and `env`
 * are injected. Throws a message naming the tool, the places tried and the hint.
 */
export function findTool(tool, { env, exists, version = UNITY_VERSION }) {
  const override = env[ENV_NAMES[tool]];
  if (override) {
    if (exists(override)) return { path: override, how: `${ENV_NAMES[tool]}` };
    throw new Error(`${tool}: ${ENV_NAMES[tool]} points at ${override}, which does not exist. ${HINTS[tool]}`);
  }
  const onPath = () => pathCandidates(tool, env).find(exists);
  const known = () => defaultLocations(tool, version).find(exists);
  const order = tool === 'unity'
    ? [[known, 'default location'], [onPath, 'PATH']]
    : [[onPath, 'PATH'], [known, 'default location']];
  for (const [look, how] of order) {
    const found = look();
    if (found) return { path: found, how };
  }
  const tried = defaultLocations(tool, version).join(', ');
  throw new Error(`${tool} not found on PATH or at ${tried}. ${HINTS[tool]}`);
}

export const PACKAGE_VERSIONS = {
  'microsoft.clearscript.v8': '7.5.1.1',
  'microsoft.clearscript.core': '7.5.1.1',
  'microsoft.clearscript.v8.icudata': '7.5.1.1',
  'microsoft.clearscript.v8.native.win-x64': '7.5.1.1',
  'newtonsoft.json': '13.0.3',
};

/**
 * The files `unity:setup` copies into Assets/Plugins, as `{ from, to }` paths
 * relative to the NuGet packages folder and the Plugins folder: the four managed
 * DLLs ClearScript's V8 build needs, the native V8 library, and the native
 * package's own License.txt (B21: the notice file that package ships).
 */
export function pluginCopies() {
  const v = PACKAGE_VERSIONS;
  const at = (pkg, ...rest) => path.posix.join(pkg, v[pkg], ...rest);
  return [
    { from: at('microsoft.clearscript.core', 'lib/netstandard2.1/ClearScript.Core.dll'), to: 'ClearScript.Core.dll' },
    { from: at('microsoft.clearscript.v8', 'lib/netstandard2.1/ClearScript.V8.dll'), to: 'ClearScript.V8.dll' },
    { from: at('microsoft.clearscript.v8.icudata', 'lib/netstandard1.0/ClearScript.V8.ICUData.dll'), to: 'ClearScript.V8.ICUData.dll' },
    { from: at('newtonsoft.json', 'lib/netstandard2.0/Newtonsoft.Json.dll'), to: 'Newtonsoft.Json.dll' },
    { from: at('microsoft.clearscript.v8.native.win-x64', 'runtimes/win-x64/native/ClearScriptV8.win-x64.dll'), to: 'ClearScriptV8.win-x64.dll' },
    { from: at('microsoft.clearscript.v8.native.win-x64', 'License.txt'), to: 'ClearScriptV8.License.txt' },
  ];
}
