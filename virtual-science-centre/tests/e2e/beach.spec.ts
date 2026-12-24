// Sunset beach as part of the one connected museum: down the boardwalk beside the oceanarium, into the shallows as far as the
// buoys and out again, and along the beach walk to the stargazers' camp. Then its two stations: the breeze tank, worked to
// the stamp with its buttons by day, and the campfire, which opens only after dark.
import { expect, test, type Page } from '@playwright/test';
import { mode, open, phase, place, save, step } from './helpers';

const hallNow = (page: Page): Promise<string | null> => page.evaluate(() => (window as any).__vsc.hall.current?.id ?? null);

/** Walk in a straight line to a spot. Returns how far from it the student ended, and how high they stand. */
const go = (page: Page, x: number, z: number): Promise<{ left: number; y: number }> =>
  page.evaluate(
    ([x, z]) => {
      const { game, step } = (window as any).__vsc;
      const p = game.player;
      const goal = p.position.clone().set(x, 0, z);
      let [best, still] = [Infinity, 0];
      for (let t = 0; t < 60 && still < 2.5; t += 0.1) {
        p.walkTo(goal);
        step(0.1);
        const d = Math.hypot(p.position.x - x, p.position.z - z);
        if (d < 0.4) break;
        still = d < best - 0.02 ? 0 : still + 0.1;
        best = Math.min(best, d);
      }
      p.walkTo(null);
      return { left: Math.hypot(p.position.x - x, p.position.z - z), y: p.position.y };
    },
    [x, z] as const,
  );

test('down the boardwalk to the beach, into the shallows and out, and along the beach walk to the camp', async ({ page }) => {
  const errors = await open(page);
  let loads = 0;
  page.on('load', () => loads++);
  const reach = async (x: number, z: number) => {
    const got = await go(page, x, z);
    expect(got.left, `reached (${x}, ${z})`).toBeLessThan(0.45);
    return got.y;
  };
  // from the dock's quay between the oceanarium and the launch pad
  await place(page, -41, 24, 0);
  await reach(-37.7, 32);
  await reach(-37.7, 60);
  await reach(-37.7, 94);
  await reach(-38.4, 101);
  expect(await hallNow(page)).toBe('beach');
  // across the dry sand, down the wet sand and into the sea (its surface is at -0.9 m)
  expect(await reach(-54, 113)).toBeGreaterThan(-0.2);
  expect(await reach(-64, 113)).toBeLessThan(-0.4);
  const knee = await reach(-73, 113);
  expect(knee).toBeLessThan(-1.2);
  expect(knee).toBeGreaterThan(-1.7);
  // the line of buoys ends it: waist deep, and no further
  const deep = await go(page, -90, 113);
  expect(deep.left).toBeGreaterThan(5);
  expect(deep.y).toBeGreaterThan(-2.05);
  expect(deep.y).toBeLessThan(-1.6);
  // along under the buoys, and up the sand again between the lifeguard's chair and the fire
  await reach(-80, 121);
  await reach(-62, 119);
  expect(await reach(-55, 118.6)).toBeGreaterThan(-0.2);
  // round the fire to the choir's stage, one step up
  await reach(-45.6, 126);
  await reach(-46.2, 134);
  expect(await reach(-46.2, 138.4)).toBeGreaterThan(0.15);
  await reach(-45.6, 131);
  await reach(-44.4, 114);
  // behind the launch pad's bank to the camp
  await reach(-34, 113);
  expect(await hallNow(page)).toBeNull();
  await reach(2, 113);
  await reach(36, 113);
  await reach(46, 113.2);
  expect(await hallNow(page)).toBe('camp');
  expect(await mode(page)).toBe('explore');
  expect((await save(page)).halls).toEqual(expect.arrayContaining(['beach', 'camp']));
  expect(loads).toBe(0);
  expect(errors).toEqual([]);
});

/** Answer both checks from the station's own data, and take the stamp. */
async function finish(page: Page, id: string): Promise<void> {
  const next = page.locator('[data-test=station-next]');
  await expect(next).toBeEnabled();
  await next.click();
  await step(page, 0.3);
  expect(await phase(page)).toBe('explain');
  await expect(page.locator('[data-test=station-explain] li').first()).toBeVisible();
  await next.click();
  await step(page, 0.2);
  const checks: { kind: 'mcq' | 'number'; answer: number }[] = await page.evaluate(() => (window as any).__vsc.game.run.station.checks.map((c: any) => ({ kind: c.kind, answer: c.answer })));
  for (const check of checks) {
    if (check.kind === 'mcq') await page.locator(`[data-test=opt-${check.answer}]`).click();
    else {
      await page.locator('[data-test=answer]').fill(String(check.answer));
      await page.locator('[data-test=answer]').press('Enter');
    }
    await expect(page.locator('[data-test=station-feedback]')).toContainText('Correct');
    await page.locator('[data-test=station-check-next]').click();
    await step(page, 0.2);
  }
  expect(await phase(page)).toBe('stamp');
  expect((await save(page)).stamps[id]).toEqual({ firstTry: checks.length });
  await next.click();
  await step(page, 2.5);
  expect(await mode(page)).toBe('explore');
}

const ringOf = (page: Page, id: string): Promise<[number, number, number]> => page.evaluate((id) => (window as any).__vsc.stations.find((s: any) => s.id === id).position, id);

test('the breeze tank by its buttons: the lamp, the smoke by day and by night, the arrows, the stamp', async ({ page }) => {
  const errors = await open(page);
  const [x, , z] = await ringOf(page, 'beach-breeze');
  await place(page, x, z, Math.PI);
  await expect(page.locator('[data-test=prompt]')).toContainText('Start the station');
  await page.keyboard.press('KeyE');
  await step(page, 2.5);
  expect(await phase(page)).toBe('question');
  await page.locator('[data-test=station-next]').click();
  await step(page, 1.5);
  expect(await phase(page)).toBe('try');

  const press = async (id: string, seconds: number): Promise<void> => {
    await page.locator(`[data-test=sim-${id}]`).click();
    await step(page, seconds);
  };
  const read = (label: string): Promise<string> => page.evaluate((label) => (window as any).__vsc.game.run.sim.readout().find((r: any) => r.label === label).value, label);
  const solved = (): Promise<boolean> => page.evaluate(() => !!(window as any).__vsc.game.run.sim.solved);
  // from nine in the morning to three in the afternoon
  await press('on', 1);
  await press('on', 1);
  expect(await read('Time')).toBe('3:00 pm');
  expect(await read('Sand and water')).toBe('49 °C and 30 °C');
  await press('smoke', 9);
  expect(await read('Smoke watched')).toBe('By day');
  // and on to the middle of the night
  for (let i = 0; i < 3; i++) await press('on', 1);
  expect(await read('Time')).toBe('12:00 am');
  expect(await read('Sand and water')).toBe('26 °C and 30 °C');
  for (let t = 0; t < 14 && (await read('Smoke watched')) !== 'By day and by night'; t++) await step(page, 1);
  expect(await read('Smoke watched')).toBe('By day and by night');
  expect(await solved()).toBe(false);
  // the arrows: a wrong place is told, and does not count
  await step(page, 2);
  await press('night', 0.5);
  expect(await page.evaluate(() => (window as any).__vsc.game.run.sim.hint())).toContain('wind from the sea');
  await press('day', 0.5);
  await press('night', 0.5);
  await press('land', 0.5);
  expect(await solved()).toBe(false);
  await press('sea', 1);
  expect(await solved()).toBe(true);
  await finish(page, 'beach-breeze');
  expect(errors).toEqual([]);
});

test('the campfire is out by day, and its station opens at night', async ({ page }) => {
  const errors = await open(page);
  const [x, , z] = await ringOf(page, 'beach-campfire');
  await place(page, x, z, 0);
  await expect(page.locator('[data-test=prompt]')).toBeVisible();
  await page.keyboard.press('KeyE');
  await step(page, 1);
  expect(await mode(page)).not.toBe('station');
  await page.keyboard.press('Escape');
  await step(page, 0.3);

  await page.evaluate(() => ((window as any).__vsc.game.clock.minutes = 20.5 * 60));
  await step(page, 0.5);
  await place(page, x, z, 0);
  await expect(page.locator('[data-test=prompt]')).toContainText('Start the station');
  await page.keyboard.press('KeyE');
  await step(page, 2.5);
  expect(await mode(page)).toBe('station');
  await page.locator('[data-test=station-next]').click();
  await step(page, 1.5);
  expect(await phase(page)).toBe('try');
  await page.evaluate(() => (window as any).__vsc.game.leaveStation());
  await step(page, 0.5);
  expect(await mode(page)).toBe('explore');
  expect(errors).toEqual([]);
});
