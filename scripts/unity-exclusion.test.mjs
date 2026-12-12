// Proof that no TypeScript tool picks up unity/ (§85, B19, AC6). The trap in
// unity/tool-trap/ is the end-to-end proof (a green `npm run verify` with it
// present); these cases pin each config so removing one line fails here, by name.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

describe('unity/ is invisible to the TypeScript tools', () => {
  it('eslint ignores it', async () => {
    const eslint = new ESLint({ cwd: root });
    expect(await eslint.isPathIgnored(path.join(root, 'unity/x.ts'))).toBe(true);
    expect(await eslint.isPathIgnored(path.join(root, 'unity/tool-trap/trap.ts'))).toBe(true);
    expect(await eslint.isPathIgnored(path.join(root, 'src/x.ts'))).toBe(false);
  });

  it('no vitest include glob matches a path under unity/', async () => {
    const { default: config } = await import('../vitest.config.ts');
    const includes = config.test.include;
    expect(includes.length).toBeGreaterThan(0);
    for (const file of ['unity/tool-trap/trap.test.ts', 'unity/Heraklios/Assets/x.test.mjs', 'unity/a/b/c.test.ts']) {
      for (const glob of includes) expect(path.posix.matchesGlob(file, glob), `${glob} matched ${file}`).toBe(false);
    }
    // the check is live: the globs do match a real test
    expect(includes.some((g) => path.posix.matchesGlob('src/engine/hex.test.ts', g))).toBe(true);
  });

  it('tsconfig.json lists no unity path', () => {
    const tsconfig = JSON.parse(fs.readFileSync(path.join(root, 'tsconfig.json'), 'utf8'));
    for (const entry of tsconfig.include) expect(entry).not.toMatch(/unity/);
  });

  it('vite.config.ts and vitest.config.ts watch-ignore unity/, and vite scans two entries', async () => {
    const vite = (await import('../vite.config.ts')).default;
    const vitest = (await import('../vitest.config.ts')).default;
    for (const config of [vite, vitest]) {
      const ignored = config.server?.watch?.ignored ?? [];
      expect(ignored.some((g) => path.posix.matchesGlob('unity/Heraklios/Library/a.dll', g))).toBe(true);
    }
    expect(vite.optimizeDeps?.entries).toEqual(['index.html', 'map-editor.html']);
  });
});
