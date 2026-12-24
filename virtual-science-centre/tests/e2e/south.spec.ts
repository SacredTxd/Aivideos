// The newer places as part of the one connected museum: from the tram stop through the arch to the campus, the hotel
// and the camp beside the plaza, the oceanarium from the dock's quay, and through the main building to the concourse.
// Then a night: a station that opens only after dark, and the bed in the hotel. And a dive that goes too deep.
import { expect, test, type Page } from '@playwright/test';
import { mode, open, place, save, step } from './helpers';

const hallNow = (page: Page): Promise<string | null> => page.evaluate(() => (window as any).__vsc.hall.current?.id ?? null);

/** Walk to a spot as a tap on the ground would, stepping the game until the student is there. */
async function walk(page: Page, x: number, z: number, near = 0.6): Promise<void> {
  await page.evaluate(([x, z]) => {
    const player = (window as any).__vsc.game.player;
    player.walkTo(player.position.clone().set(x, 0, z));
  }, [x, z]);
  let left = Infinity;
  for (let t = 0; t < 60 && left > near; t++) {
    await step(page, 1);
    left = await page.evaluate(([x, z]) => {
      const p = (window as any).__vsc.game.player.position;
      return Math.hypot(p.x - x, p.z - z);
    }, [x, z]);
  }
  expect(left, `walked to within reach of (${x}, ${z})`).toBeLessThan(near);
}

/** each leg: a name, the spots to walk through, and the part it must end in (null for the campus and the concourse) */
const WAY: { name: string; via: [number, number][]; hall: string | null }[] = [
  { name: 'into the hotel', via: [[70, 47], [82, 47], [96, 47]], hall: 'hotel' },
  { name: 'back to the plaza', via: [[88.6, 47], [85.6, 43.6], [81, 43.8], [78, 47], [70, 47]], hall: 'gate' },
  { name: 'into the camp', via: [[69, 60], [69, 69], [69, 74]], hall: 'camp' },
  { name: 'back to the plaza once more', via: [[69, 69], [69, 58]], hall: 'gate' },
  { name: 'under the arch and out to the campus', via: [[50, 43], [43, 32.6], [34, 32.2]], hall: null },
  { name: 'up to the promenade', via: [[34, 1], [0, 1]], hall: null },
  { name: 'through the front door of the main building', via: [[5, -3], [5.2, -10], [2, -16], [2, -22]], hall: 'main' },
  { name: 'out of its back door to the concourse', via: [[2, -28.6], [0, -35.5]], hall: null },
  { name: 'and back through it', via: [[2, -28.6], [2, -16], [5.2, -10], [5, -3], [0, 1]], hall: null },
  { name: 'to the dock', via: [[-34, 1], [-47, 1]], hall: 'ocean' },
  { name: 'along the quay to the oceanarium', via: [[-51.2, 28], [-51.2, 38], [-51.2, 50]], hall: 'aqua' },
];

test('from the tram stop to every place in the south and through the main building, on foot', async ({ page }) => {
  const errors = await open(page);
  let loads = 0;
  page.on('load', () => loads++);
  expect(await hallNow(page)).toBe('gate');
  for (const leg of WAY) {
    for (const [x, z] of leg.via) await walk(page, x, z);
    expect(await hallNow(page), leg.name).toBe(leg.hall);
    expect(await mode(page)).toBe('explore');
  }
  expect((await save(page)).halls.sort()).toEqual(['aqua', 'camp', 'gate', 'hotel', 'main', 'ocean']);
  expect(loads).toBe(0);
  expect(errors).toEqual([]);
});

test('a station that opens at night only, and the bed in the hotel', async ({ page }) => {
  const errors = await open(page);
  const prompt = page.locator('[data-test=prompt]');
  const night = await page.evaluate(() => {
    const s = (window as any).__vsc.stations.find((s: any) => s.hall === 'camp' && s.hours === 'night');
    return { id: s.id, x: s.position[0], z: s.position[2] };
  });
  await place(page, night.x, night.z, 0);
  await expect(prompt).toBeVisible();
  await page.keyboard.press('KeyE');
  await step(page, 1);
  // by day it does not start; the student is shown the clock instead
  expect(await mode(page)).not.toBe('station');
  await page.keyboard.press('Escape');
  await step(page, 0.3);
  expect(await mode(page)).toBe('explore');

  await page.evaluate(() => ((window as any).__vsc.game.clock.minutes = 20.5 * 60));
  await step(page, 0.5);
  await place(page, night.x, night.z, 0);
  await expect(prompt).toContainText('Start the station');
  await page.keyboard.press('KeyE');
  await step(page, 2.5);
  expect(await mode(page)).toBe('station');
  await page.evaluate(() => (window as any).__vsc.game.leaveStation());
  await step(page, 0.5);

  // to bed, and up early the next day
  const bed = await page.evaluate(() => {
    const p = (window as any).__vsc.hall.interactables.find((i: any) => i.prompt === 'Go to bed').position;
    return { x: p.x, z: p.z };
  });
  await place(page, bed.x - 1.9, bed.z + 0.6, Math.PI / 2);
  await expect(prompt).toContainText('Go to bed');
  await page.keyboard.press('KeyE');
  await step(page, 0.5);
  await expect(page.locator('[data-test=dark]')).toHaveClass(/is-on/);
  await step(page, 5);
  const now = await page.evaluate(() => { const c = (window as any).__vsc.game.clock; return { day: c.day, night: c.night }; });
  expect(now).toEqual({ day: 2, night: false });
  expect(await mode(page)).toBe('explore');
  expect(errors).toEqual([]);
});

test('a dive that goes too deep ends the game, and the visit starts again at the gate', async ({ page }) => {
  const errors = await open(page);
  const sub = await page.evaluate(() => {
    const p = (window as any).__vsc.hall.interactables.find((i: any) => i.id === 'ocean-mini-sub').position;
    return { x: p.x, y: p.y, z: p.z };
  });
  await page.evaluate(([x, y, z]) => (window as any).__vsc.game.player.teleport(x, z, 0, y), [sub.x, sub.y, sub.z] as const);
  await step(page, 0.4);
  await expect(page.locator('[data-test=prompt]')).toContainText('Take the small submarine down');
  await page.keyboard.press('KeyE');
  await step(page, 0.3);
  await expect(page.locator('[data-test=dive-out]')).toBeAttached();
  await page.keyboard.press('Enter');
  // out along the seabed, over the edge, and on down
  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('ArrowDown');
  const again = page.locator('[data-test=dive-again]');
  await expect(again).toBeVisible({ timeout: 200_000 });
  await page.keyboard.up('ArrowRight');
  await page.keyboard.up('ArrowDown');
  await again.click();
  await step(page, 1);
  expect(await mode(page)).toBe('explore');
  expect(await hallNow(page)).toBe('gate');
  expect(errors).toEqual([]);
});
