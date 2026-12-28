// The Scream meter on the roller coaster: the start card with its promise about the microphone, a browser that does not
// allow it, and a whole ride with the button instead, on a laptop and on a phone. The microphone's own part is worked
// in tests/unit/scream-meter.test.ts.
import { expect, test, type Page } from '@playwright/test';
import { mode, place, save, step } from './helpers';

const EXTRA = process.env.E2E_QUERY ?? '';
const say = (page: Page) => page.locator('[data-test=scream-say]');

for (const size of [{ name: 'laptop', width: 1280, height: 720 }, { name: 'phone', width: 390, height: 844 }, { name: 'phone on its side', width: 844, height: 390 }])
  test(`Scream meter on a ${size.name}: refused the microphone, ridden with the button`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: () => Promise.reject(Object.assign(new Error('no'), { name: 'NotAllowedError' })) }, configurable: true });
    });
    await page.goto(`/?manual=1&fresh=1&skip=1&q=low${EXTRA}`);
    await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 120_000 });
    await step(page, 0.3);
    await place(page, 12.8, -123.2, Math.PI);
    await page.keyboard.press('KeyE');
    await step(page, 1);
    expect(await mode(page)).toBe('minigame');
    await expect(page.locator('[data-test=mini-promise]')).toContainText('Nothing is recorded, kept or sent.');
    await page.locator('[data-test=mini-start]').click();
    await step(page, 0.1);
    await expect(page.locator('[data-test=mini-task]')).toContainText('did not allow the microphone');
    await page.locator('[data-test=mini-without]').click();
    await step(page, 3);
    // up the hill, and down three times: press as each countdown ends
    for (let drop = 0; drop < 3; drop++) {
      for (let k = 0; k < 400 && (await say(page).textContent()) !== 'Now'; k++) await step(page, 0.1);
      await expect(say(page)).toHaveText('Now');
      // what to do, the meter and the button are all in the picture, and the meter does not lie on the button
      const [panel, dock] = await Promise.all([page.locator('.sm-panel').boundingBox(), page.locator('.mg-dock').boundingBox()]);
      expect(panel!.x).toBeGreaterThanOrEqual(0);
      expect(panel!.x + panel!.width).toBeLessThanOrEqual(size.width);
      expect(dock!.y + dock!.height).toBeLessThanOrEqual(size.height);
      expect(panel!.y + panel!.height).toBeLessThan(dock!.y);
      await page.keyboard.press('Space');
      await step(page, 0.4);
      expect(await page.evaluate(() => (window as any).__vsc.game.player.position.y)).toBeGreaterThan(5);
      for (let k = 0; k < 100 && (await say(page).textContent()) === 'Now'; k++) await step(page, 0.1);
    }
    for (let k = 0; k < 200 && !(await page.locator('[data-test=mini-result]').isVisible()); k++) await step(page, 0.2);
    await expect(page.locator('[data-test=mini-points] li')).toHaveCount(3);
    const score = (await save(page) as any).scores['scream-meter'];
    expect(score).toBeGreaterThan(400);
    expect(score).toBeLessThanOrEqual(500);
    await page.locator('[data-test=mini-leave]').click();
    await step(page, 0.4);
    expect(await mode(page)).toBe('explore');
    expect(errors).toEqual([]);
  });
