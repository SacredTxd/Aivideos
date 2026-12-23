// A first visit: the character is made before the first step, the space bar jumps whatever was clicked last, the view
// goes all the way round and up to the sky, and the day turns to night and to the next morning.
import { expect, test, type Page } from '@playwright/test';
import { mode, step } from './helpers';

const player = (page: Page) => page.evaluate(() => { const p = (window as any).__vsc.game.player; return { y: p.position.y, x: p.position.x, z: p.position.z, yaw: p.camYaw, pitch: p.camPitch }; });
const clock = (page: Page) => page.evaluate(() => { const c = (window as any).__vsc.game.clock; return { day: c.day, minutes: c.minutes, night: c.night }; });
const ready = async (page: Page, query: string): Promise<string[]> => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`/?fresh=1&manual=1&q=low${query}`);
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 90_000 });
  return errors;
};
/** The highest the student gets in the second after the space bar goes down. */
const jump = async (page: Page): Promise<number> => {
  const from = (await player(page)).y;
  await page.keyboard.press('Space');
  return page.evaluate((from) => {
    let top = 0;
    const v = (window as any).__vsc;
    for (let i = 0; i < 60; i++) {
      v.step(1 / 60);
      top = Math.max(top, v.game.player.position.y - from);
    }
    return top;
  }, from);
};

test('the first time in, the student makes their character and then stands on the plaza', async ({ page }) => {
  const errors = await ready(page, '&intro=1');
  await page.locator('[data-test=start-go]').click();
  // the designer is the only way on: no close button, and Esc does nothing
  await expect(page.locator('[data-panel=designer]')).toBeVisible();
  await expect(page.locator('[data-test=look-first]')).toBeVisible();
  await expect(page.locator('[data-panel=designer] [data-test=panel-close]')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-panel=designer]')).toBeVisible();
  await page.locator('[data-test=look-topColour-2]').click();
  await page.locator('[data-test=look-done]').click();
  await expect(page.locator('[data-panel=designer]')).toHaveCount(0);
  expect(await mode(page)).toBe('explore');
  await step(page, 0.3);
  expect(await page.evaluate(() => (window as any).__vsc.hall.current?.id)).toBe('gate');
  expect(await page.evaluate(() => (window as any).__vsc.store.data.look.topColour)).toBe(2);
  // neither the menu nor the start screen offers it any more
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-panel=menu]')).toBeVisible();
  await expect(page.locator('[data-test=menu-designer]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('the space bar jumps, whatever was pressed before it, and the view goes round and up', async ({ page }) => {
  const errors = await ready(page, '&skip=1');
  await step(page, 0.5);
  expect(await jump(page)).toBeGreaterThan(0.6);
  // after a button of the interface has been clicked and its panel closed again
  await page.locator('[data-test=hud-map]').click();
  await expect(page.locator('[data-panel=map]')).toBeVisible();
  await page.locator('[data-test=panel-close]').click();
  await step(page, 0.3);
  expect(await jump(page)).toBeGreaterThan(0.6);
  await expect(page.locator('[data-panel=map]')).toHaveCount(0);

  // drag right across the screen a few times: a full turn, with nothing to stop it
  const before = (await player(page)).yaw;
  for (let i = 0; i < 4; i++) {
    await page.mouse.move(200, 300);
    await page.mouse.down();
    await page.mouse.move(1100, 300, { steps: 8 });
    await page.mouse.up();
    await step(page, 0.1);
  }
  expect(Math.abs((await player(page)).yaw - before)).toBeGreaterThan(Math.PI * 2);
  // and up, until the camera looks well above the horizon
  for (let i = 0; i < 3; i++) {
    await page.mouse.move(600, 200);
    await page.mouse.down();
    await page.mouse.move(600, 650, { steps: 8 });
    await page.mouse.up();
    await step(page, 0.1);
  }
  await step(page, 1);
  const up = await page.evaluate(() => { const c = (window as any).__vsc.game.camera; return -c.matrixWorld.elements[9]; });
  const pitch = (await player(page)).pitch;
  // (which way a drag tips the view is a setting: either end of its range will do here, the sky is one of them)
  expect(Math.abs(up) > 0.6 || Math.abs(pitch) > 0.6).toBe(true);
  expect(errors).toEqual([]);
});

test('the afternoon passes into night, and a student who stays up till midnight wakes the next day', async ({ page }) => {
  const errors = await ready(page, '&skip=1&time=15');
  await step(page, 1);
  expect((await clock(page)).night).toBe(false);
  await expect(page.locator('[data-test=hud-clock]')).toContainText('3:00 pm');
  // the clock waits while a panel is open
  await page.locator('[data-test=hud-clock]').click();
  await expect(page.locator('[data-test=clock-now]')).toContainText('pm');
  const at = (await clock(page)).minutes;
  await step(page, 2);
  expect((await clock(page)).minutes).toBeCloseTo(at, 5);
  await page.locator('[data-test=clock-evening]').click();
  await step(page, 0.5);
  expect((await clock(page)).night).toBe(true);
  await expect(page.locator('[data-test=hud-clock]')).toHaveClass(/is-night/);

  await page.evaluate(() => ((window as any).__vsc.game.clock.minutes = 1439.5));
  await step(page, 1);
  await expect(page.locator('[data-test=dark]')).toHaveClass(/is-on/);
  // nothing can be done in the dark
  await page.keyboard.press('KeyM');
  await expect(page.locator('[data-panel=map]')).toHaveCount(0);
  await step(page, 4);
  await expect(page.locator('[data-test=dark]')).not.toHaveClass(/is-on/);
  const next = await clock(page);
  expect(next.day).toBe(2);
  expect(next.night).toBe(false);
  expect(await mode(page)).toBe('explore');
  // in the hotel, beside a bed
  const [bed, me] = await page.evaluate(() => { const v = (window as any).__vsc; return [v.hall.bed ?? v.hall.spawn, v.game.player.position]; });
  expect(Math.hypot(bed.x - me.x, bed.z - me.z)).toBeLessThan(1);
  expect(errors).toEqual([]);
});
