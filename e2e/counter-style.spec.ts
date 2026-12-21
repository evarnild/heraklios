// §108: unit counters come in two styles, Vector (drawn in code) and Scanned
// (the PNG crops). With each style, the army builder, Placement and the Board
// show every unit's counter in that style, at the size they always had; the
// Menu switch changes the style and the choice survives a reload. Every step
// is a canvas click; the dev hook's `counterStyle()` only reads which texture
// each counter image uses and how large it is drawn.
import { expect, test, type Page } from '@playwright/test';
import { UNIT_TYPES } from '../src/data/units';
import { BOARD_COUNTER_WIDTH } from '../src/ui/hexRender';
import { ARMY_COUNTER_HEIGHT } from '../src/ui/armyBuilderLayout';
import { MENU_TEST, clickButton, clickHex, collectErrors, frames, key, startFromMenu, state } from './helpers';

const STYLES = ['vector', 'scanned'] as const;
type Style = (typeof STYLES)[number];

const reading = (page: Page) => page.evaluate(() => window.__heraklios.counterStyle());

async function open(page: Page, style: Style): Promise<string[]> {
  const errors = collectErrors(page);
  await page.addInitScript((s) => {
    localStorage.setItem('heraklios.language', 'en');
    localStorage.setItem('heraklios.counterStyle', s);
  }, style);
  await page.goto('/');
  await page.waitForFunction(() => window.__heraklios?.buttonCount('2') === 1);
  return errors;
}

/** Counters of the active scenes, which must all be in `style`. */
function expectStyle(r: Awaited<ReturnType<typeof reading>>, style: Style, scene: string) {
  const here = r.counters.filter((c) => c.scene === scene);
  expect(r.style).toBe(style);
  expect(here.length, `counters on ${scene}`).toBeGreaterThan(0);
  for (const c of here) expect(c.style, `${c.textureKey} on ${scene}`).toBe(style);
  return here;
}

for (const style of STYLES) {
  test(`the army builder and Placement show ${style} counters at their usual size`, async ({ page }) => {
    const errors = await open(page, style);
    await clickButton(page, '2');
    await page.waitForFunction(() => window.__heraklios.buttonCount('Use default army') === 1);

    const rows = expectStyle(await reading(page), style, 'ArmyBuilder');
    expect(rows).toHaveLength(UNIT_TYPES.length);
    for (const c of rows) {
      expect(c.displayHeight, 'the builder row counter height').toBeCloseTo(ARMY_COUNTER_HEIGHT, 3);
      expect(c.displayWidth).toBeGreaterThan(ARMY_COUNTER_HEIGHT * 0.9);
      expect(c.displayWidth).toBeLessThan(ARMY_COUNTER_HEIGHT * 1.1);
    }

    await clickButton(page, 'Use default army');
    await clickButton(page, 'Confirm army');
    await page.waitForFunction(() => window.__heraklios.buttonCount('Use default army') === 1);
    await clickButton(page, 'Use default army');
    await clickButton(page, 'Confirm army');
    await page.waitForFunction(() => window.__heraklios.scenes().includes('Placement'));
    await page.waitForFunction(() => window.__heraklios.state() !== null);

    const list = expectStyle(await reading(page), style, 'Placement').filter((c) => c.visible);
    expect(list.length, 'a counter in each visible row of the picker').toBeGreaterThanOrEqual(1);
    for (const c of list) {
      expect(c.displayHeight).toBeLessThanOrEqual(30);
      expect(c.displayWidth).toBeLessThanOrEqual(30);
    }

    // A unit placed on the board shows the same style, at the Board's width.
    const taken = new Set((await state(page)).units.map((u) => key(u.position)));
    const legal = (await page.evaluate(() => window.__heraklios.placement())).legalHexes.find((h) => !taken.has(key(h)));
    expect(legal).toBeTruthy();
    await clickHex(page, legal!);
    await page.waitForFunction(() => (window.__heraklios.state() as { units: unknown[] }).units.length === 1);
    await frames(page);
    const placed = (await reading(page)).counters.filter((c) => c.scene === 'Placement' && c.name !== '' && c.visible);
    expect(placed).toHaveLength(1);
    expect(placed[0]!.style).toBe(style);
    expect(placed[0]!.displayWidth).toBeCloseTo(BOARD_COUNTER_WIDTH, 3);
    expect(errors).toEqual([]);
  });

  test(`the Board shows ${style} counters for every unit, ${BOARD_COUNTER_WIDTH} px wide`, async ({ page }) => {
    await page.addInitScript((s) => localStorage.setItem('heraklios.counterStyle', s), style);
    const errors = await startFromMenu(page, MENU_TEST, 'test', 1);
    const live = (await state(page)).units.filter((u) => !u.destroyed);
    const r = await reading(page);
    const board = expectStyle(r, style, 'Board');
    for (const u of live) {
      const c = board.find((x) => x.name === u.id);
      expect(c, `a counter for ${u.id}`).toBeTruthy();
      expect(c!.textureKey).toContain(u.typeId);
      expect(c!.displayWidth).toBeCloseTo(BOARD_COUNTER_WIDTH, 3);
    }
    expect(errors).toEqual([]);
  });
}

test('the Menu switch changes the counter style and the choice survives a reload', async ({ page }) => {
  const errors = collectErrors(page);
  await page.addInitScript(() => localStorage.setItem('heraklios.language', 'en'));
  await page.goto('/');
  await page.waitForFunction(() => window.__heraklios?.buttonCount('Scanned') === 1);
  expect((await reading(page)).style, 'Vector is the default').toBe('vector');

  await clickButton(page, 'Scanned');
  await page.waitForFunction(() => window.__heraklios.counterStyle().style === 'scanned');
  await page.waitForFunction(() => window.__heraklios.buttonCount('Vector') === 1);
  expect(await page.evaluate(() => localStorage.getItem('heraklios.counterStyle'))).toBe('scanned');

  await page.reload();
  await page.waitForFunction(() => window.__heraklios?.buttonCount('Vector') === 1);
  expect((await reading(page)).style).toBe('scanned');
  await clickButton(page, 'Vector');
  await page.waitForFunction(() => window.__heraklios.counterStyle().style === 'vector');
  expect(errors).toEqual([]);
});
