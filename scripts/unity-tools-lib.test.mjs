import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { defaultLocations, findTool, pluginCopies, UNITY_VERSION } from './unity-tools-lib.mjs';

const files = (...present) => (p) => present.includes(p);
const dotnetOnPath = path.join('C:\\tools\\dotnet', 'dotnet.exe');

describe('findTool', () => {
  it('finds dotnet on PATH', () => {
    const found = findTool('dotnet', { env: { PATH: 'C:\\tools\\dotnet' }, exists: files(dotnetOnPath) });
    expect(found).toEqual({ path: dotnetOnPath, how: 'PATH' });
  });

  it('reads the Windows spelling of the variable, Path', () => {
    const found = findTool('dotnet', { env: { Path: 'C:\\tools\\dotnet' }, exists: files(dotnetOnPath) });
    expect(found).toEqual({ path: dotnetOnPath, how: 'PATH' });
  });

  it('falls back to the default location when it is not on PATH', () => {
    const found = findTool('dotnet', { env: { PATH: '' }, exists: files('C:\\Program Files\\dotnet\\dotnet.exe') });
    expect(found.how).toBe('default location');
  });

  it('finds Unity at a default location on another drive', () => {
    const where = `D:\\Program Files\\Unity Hub\\${UNITY_VERSION}\\Editor\\Unity.exe`;
    expect(findTool('unity', { env: {}, exists: files(where) })).toEqual({ path: where, how: 'default location' });
  });

  it('prefers the exact editor path to a Unity.exe on PATH (it may be the Hub shim)', () => {
    const exact = `C:\\Program Files\\Unity\\Hub\\Editor\\${UNITY_VERSION}\\Editor\\Unity.exe`;
    const shim = path.join('C:\\shim', 'Unity.exe');
    expect(findTool('unity', { env: { PATH: 'C:\\shim' }, exists: files(shim, exact) }).path).toBe(exact);
    expect(findTool('unity', { env: { PATH: 'C:\\shim' }, exists: files(shim) }).how).toBe('PATH');
  });

  it('lets the environment override win over PATH and the default', () => {
    const exists = files(dotnetOnPath, 'X:\\mine\\dotnet.exe', 'C:\\Program Files\\dotnet\\dotnet.exe');
    const found = findTool('dotnet', { env: { PATH: 'C:\\tools\\dotnet', HERAKLIOS_DOTNET: 'X:\\mine\\dotnet.exe' }, exists });
    expect(found).toEqual({ path: 'X:\\mine\\dotnet.exe', how: 'HERAKLIOS_DOTNET' });
  });

  it('refuses an override that does not exist, rather than falling through', () => {
    const exists = files('C:\\Program Files\\dotnet\\dotnet.exe');
    expect(() => findTool('dotnet', { env: { HERAKLIOS_DOTNET: 'X:\\gone\\dotnet.exe' }, exists })).toThrow(/X:\\gone/);
  });

  it('names the tool, the places tried and the install hint when it is missing', () => {
    expect(() => findTool('unity', { env: {}, exists: files() })).toThrow(/unity not found.*Unity Hub.*HERAKLIOS_UNITY/s);
    expect(() => findTool('dotnet', { env: {}, exists: files() })).toThrow(/dotnet not found.*Program Files.*\.NET SDK/s);
  });

  it('looks for the version the project names', () => {
    expect(defaultLocations('unity', '6000.0.1f1').every((p) => p.includes('6000.0.1f1'))).toBe(true);
  });
});

describe('UNITY_VERSION', () => {
  it('is the editor version the Unity project is saved with', () => {
    const file = new URL('../unity/Heraklios/ProjectSettings/ProjectVersion.txt', import.meta.url);
    const text = fs.readFileSync(file, 'utf8');
    expect(/^m_EditorVersion: (\S+)/m.exec(text)?.[1]).toBe(UNITY_VERSION);
  });
});

describe('pluginCopies', () => {
  it('names the five DLLs and the native licence, from the pinned versions', () => {
    const copies = pluginCopies();
    expect(copies.map((c) => c.to)).toEqual([
      'ClearScript.Core.dll', 'ClearScript.V8.dll', 'ClearScript.V8.ICUData.dll',
      'Newtonsoft.Json.dll', 'ClearScriptV8.win-x64.dll', 'ClearScriptV8.License.txt',
    ]);
    expect(copies.every((c) => /\/(7\.5\.1\.1|13\.0\.3)\//.test(c.from))).toBe(true);
  });
});
