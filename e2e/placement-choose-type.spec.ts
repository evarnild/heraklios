// §100: on the Placement screen the player picks which unit type to place
// next, from the list on the right (a canvas click on a row) or with N /
// Shift+N. The scenario starts from the ship-heavy army (archers 1, phalanges
// 5, elephants 2, galeres 6, biremes 5, triremes 3, quintiremes 1) and checks
// the hook's `current` after every pick, not only the unit counts.
import { expect, test, type Page } from '@playwright/test';
import { legalNavalDeploymentHexes } from '../src/engine/deployment';
import {
  buildShipHeavyArmies,
  chord,
  clickButton,
  clickCanvas,
  clickHex,
  collectErrors,
  frames,
  key,
  state,
  type Hex,
} from './helpers';

const placement = (page: Page) => page.evaluate(() => window.__heraklios.placement());
const units = async (page: Page) => (await state(page)).units;
const scroll = (page: Page) => page.evaluate(() => window.__heraklios.cameraScroll());

/** Clicks a type's row by its canvas centre, as a player would. */
async function clickRow(page: Page, typeId: string): Promise<void> {
  const row = (await placement(page)).picker.rows.find((r) => r.typeId === typeId);
  expect(row, `a row for ${typeId}`).toBeTruthy();
  await clickCanvas(page, { x: row!.x, y: row!.y });
  await frames(page);
}

async function freeHex(page: Page): Promise<Hex> {
  const taken = new Set((await units(page)).map((u) => key(u.position)));
  const hex = (await placement(page)).legalHexes.find((h) => !taken.has(key(h)));
  expect(hex, 'a free legal hex').toBeTruthy();
  return hex!;
}

async function waitUnits(page: Page, n: number): Promise<void> {
  await page.waitForFunction((k) => (window.__heraklios.state() as { units: unknown[] }).units.length === k, n);
}

async function placeLand(page: Page): Promise<void> {
  const before = (await units(page)).length;
  await clickHex(page, await freeHex(page));
  await waitUnits(page, before + 1);
}

const leftOf = async (page: Page, typeId: string) =>
  (await placement(page)).picker.rows.find((r) => r.typeId === typeId)?.left;

/** Before any pick the list shows the roster in order and the first type is current. */
async function expectRosterOrder(page: Page): Promise<void> {
  const p = await placement(page);
  expect(p.current).toBe('archers');
  expect(p.picker.rows.map((r) => [r.typeId, r.left])).toEqual([
    ['archers', 1],
    ['phalanges', 5],
    ['elephants', 2],
    ['galeres', 6],
    ['biremes', 5],
    ['triremes', 3],
    ['quintiremes', 1],
  ]);
}

test('the player picks the unit type to place next (list click, N, Shift+N, undo, redo)', async ({ page }) => {
  const errors = collectErrors(page);
  await buildShipHeavyArmies(page);

  await expectRosterOrder(page);

  const edge = (await state(page)).players[0]!.edge;
  const startScroll = await scroll(page);

  await test.step('a click on the triremes row makes it current without placing', async () => {
    await clickRow(page, 'triremes');
    const p = await placement(page);
    expect(p.current).toBe('triremes');
    expect(p.legalHexes).toEqual(legalNavalDeploymentHexes(edge, []));
    expect(await scroll(page), 'land to sea moves the camera').not.toEqual(startScroll);
    expect(await units(page)).toHaveLength(0);
  });

  await test.step('with a ship staged the list is dimmed and inert', async () => {
    await clickHex(page, await freeHex(page));
    await clickRow(page, 'elephants');
    await chord(page, [], 'n');
    const p = await placement(page);
    expect(p.current).toBe('triremes');
    expect(p.picker.rows.every((r) => r.dimmed)).toBe(true);
    await clickButton(page, 'Cancel');
    await clickRow(page, 'elephants');
    expect((await placement(page)).current).toBe('elephants');
  });

  await test.step('a picked ship stays current after it is placed', async () => {
    await clickRow(page, 'triremes');
    await clickHex(page, await freeHex(page));
    await clickButton(page, 'Turn', 0);
    await clickButton(page, 'Confirm facing');
    await waitUnits(page, 1);
    expect((await units(page))[0]!.typeId).toBe('triremes');
    expect((await placement(page)).current).toBe('triremes');
    expect(await leftOf(page, 'triremes')).toBe(2);
  });

  await test.step('N and Shift+N cycle the remaining types and wrap', async () => {
    await chord(page, [], 'n');
    expect((await placement(page)).current).toBe('quintiremes');
    await chord(page, [], 'n');
    expect((await placement(page)).current).toBe('archers');
    await chord(page, ['Shift'], 'N');
    expect((await placement(page)).current).toBe('quintiremes');
  });

  await test.step('land types: the camera moves on a domain switch only', async () => {
    const atSea = await scroll(page);
    await clickRow(page, 'elephants');
    const onLand = await scroll(page);
    expect(onLand, 'sea to land moves the camera').not.toEqual(atSea);
    await clickRow(page, 'phalanges');
    expect(await scroll(page), 'land to land does not').toEqual(onLand);
    await placeLand(page);
    await placeLand(page);
    expect((await units(page)).slice(1).map((u) => u.typeId)).toEqual(['phalanges', 'phalanges']);
  });

  await test.step('undo brings back the type and the count; redo survives a pick', async () => {
    await chord(page, ['Control'], 'z');
    await waitUnits(page, 2);
    expect((await placement(page)).current).toBe('phalanges');
    expect(await leftOf(page, 'phalanges')).toBe(4);
    await clickRow(page, 'archers');
    expect((await placement(page)).current).toBe('archers');
    await chord(page, ['Control'], 'y');
    await waitUnits(page, 3);
    expect((await placement(page)).current).toBe('phalanges');
    expect(await leftOf(page, 'phalanges')).toBe(3);
  });

  await test.step("the next seat starts with no chosen type", async () => {
    // Seat 0 ends on phalanges; seat 1's first roster type is archers (a chosen
    // type left over from seat 0 would show here).
    await clickButton(page, 'Done placing');
    await page.waitForFunction(() => window.__heraklios.placement().picker.rows.length > 0 && window.__heraklios.placement().current !== 'phalanges');
    expect((await placement(page)).current).toBe('archers');
  });

  expect(errors).toEqual([]);
});
