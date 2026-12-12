// Guard (§94): vite.config.ts and everything it imports must load under Vite's
// `configLoader: 'native'`, which runs the files through Node's type stripping.
// That loader resolves imports as Node does, so an extensionless relative import
// or non-erasable syntax (enum, parameter property) on the config's import chain
// breaks it. The load runs in a child Node process, because vitest's own module
// loader would resolve extensionless imports and hide the problem.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const loader = `
import { loadConfigFromFile, createLogger } from 'vite';
const warnings = [];
const logger = createLogger('warn');
logger.warn = (msg) => { warnings.push(String(msg)); };
logger.warnOnce = logger.warn;
const load = (loader) => loadConfigFromFile(
  { command: 'build', mode: 'production' }, 'vite.config.ts', process.cwd(), 'warn', logger, loader);
const loaded = await load('native');
// Vite emits the configLoader warning only from the bundle loader, and Node's
// type stripping drops \`import type\` lines, so a type-only extensionless import
// breaks nothing natively. The bundle load is what reports those.
await load('bundle');
const plugins = ((loaded && loaded.config.plugins) || []).flat().filter(Boolean).map((p) => p.name);
process.stdout.write('RESULT:' + JSON.stringify({ loaded: Boolean(loaded), plugins, warnings }));
`;

describe('vite.config.ts under configLoader native', () => {
  it('loads with no error, no configLoader warning, and the save API plugin', () => {
    const run = spawnSync(process.execPath, ['--input-type=module', '-e', loader], {
      cwd: root,
      encoding: 'utf8',
      timeout: 60000,
      env: { ...process.env, VITE_CONFIG_NATIVE_IGNORE_WARNING: '' },
    });
    expect(run.stderr + run.stdout.split('RESULT:')[0]).not.toMatch(/ERR_|Error|configLoader/);
    expect(run.status).toBe(0);
    const result = JSON.parse(run.stdout.split('RESULT:')[1]);
    expect(result.loaded).toBe(true);
    expect(result.warnings.filter((w) => w.includes('configLoader'))).toEqual([]);
    expect(result.plugins).toContain('heraklios-save-api');
  }, 70000);
});
