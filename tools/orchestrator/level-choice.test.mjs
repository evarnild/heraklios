// §116 F13: the level chosen beside Accept outlives the page's 3-second re-render.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createLevelChoices } from './public/level-choice.js';

describe('createLevelChoices', () => {
  it('is supervised until chosen, and keeps the choice per intent id', () => {
    const levels = createLevelChoices();
    expect(levels.get(116)).toBe('supervised');
    levels.set(116, 'deliver');
    expect(levels.get('116')).toBe('deliver');
    expect(levels.get(117)).toBe('supervised');
    levels.set('116', 'supervised');
    expect(levels.get(116)).toBe('supervised');
  });
  it('reads any other value as supervised', () => {
    const levels = createLevelChoices();
    levels.set(1, 'full');
    expect(levels.get(1)).toBe('supervised');
  });
  it('is what the page builds its select from', () => {
    const page = readFileSync(new URL('./public/app.js', import.meta.url), 'utf8');
    expect(page).toContain("from './level-choice.js'");
    expect(page).toContain('level.value = levels.get(intent.id)');
    expect(page).toContain('levels.set(intent.id, level.value)');
  });
});
