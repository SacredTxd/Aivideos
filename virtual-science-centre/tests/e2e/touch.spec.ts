// The same slice on a tablet with touch: the on-screen interact button, the dialogue button and the station's own buttons.
import { expect, test } from '@playwright/test';
import { mode, open, phase, save, step, talkTo, walkToRing } from './helpers';

test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });

test('on a touch tablet the on-screen buttons run the quest and the station', async ({ page }) => {
  const errors = await open(page);
  // touch layout: a jump button, and an interact button in place of the key hint
  await expect(page.locator('[data-test=hud-jump]')).toBeVisible();
  await talkTo(page, 'guide', 'button');
  expect((await save(page)).quests.balance).toMatchObject({ status: 'active', step: 0 });

  await walkToRing(page, 'campus-seesaw');
  const prompt = page.locator('[data-test=prompt]');
  await expect(prompt).toContainText('Start the station');
  await expect(prompt.locator('.vsc-kbd')).toHaveCount(0);
  const box = await prompt.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(44);
  await prompt.tap();
  await step(page, 2.5);
  expect(await mode(page)).toBe('station');
  await page.locator('[data-test=station-next]').tap();
  await step(page, 1);
  for (let i = 0; i < 10; i++) await page.locator('[data-test=sim-in]').tap();
  await step(page, 5);
  await expect(page.locator('[data-test=station-readout]')).toContainText('Balanced');
  await page.locator('[data-test=station-next]').tap();
  await page.locator('[data-test=station-next]').tap();
  await page.locator('[data-test=answer]').fill('300');
  await page.locator('[data-test=mark]').tap();
  await page.locator('[data-test=station-check-next]').tap();
  await page.locator('[data-test=opt-0]').tap();
  await page.locator('[data-test=station-check-next]').tap();
  await step(page, 0.2);
  expect(await phase(page)).toBe('stamp');
  await page.locator('[data-test=station-next]').tap();
  await step(page, 2.5);
  expect(await mode(page)).toBe('explore');
  const s = await save(page);
  expect(s.stamps['campus-seesaw']).toEqual({ firstTry: 2 });
  expect(s.xp).toBe(20);
  expect(errors).toEqual([]);
});
