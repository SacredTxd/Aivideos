// The same slice on a tablet with touch: the on-screen interact button, the dialogue button and the station's own buttons.
// Then a phone held on its side, the shortest screen the centre is laid out for: everything pressed must be in view.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { beamPoint, mode, open, phase, save, step, talkTo, walkToRing } from './helpers';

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

test('in a game on foot the thumb stick walks, as it does outside', async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() => (window as any).__vsc.game.returnToMini('island-dash'));
  await step(page, 2.5);
  expect(await mode(page)).toBe('minigame');
  await page.locator('[data-test=mini-start]').tap();
  await step(page, 1);
  const at = () => page.evaluate(() => (({ x, z }) => ({ x, z }))((window as any).__vsc.game.player.position));
  const from = await at();
  // a thumb put down low on the left and pushed up
  const thumb = (type: string, y: number) => page.evaluate(([t, py]) => document.getElementById('view')!.dispatchEvent(new PointerEvent(t as string, { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: 160, clientY: py as number, bubbles: true })), [type, y] as const);
  await thumb('pointerdown', 600);
  await thumb('pointermove', 550);
  await expect(page.locator('#stick')).toBeVisible();
  await step(page, 1.5);
  await thumb('pointerup', 550);
  const to = await at();
  expect(Math.hypot(to.x - from.x, to.z - from.z)).toBeGreaterThan(2);
  await expect(page.locator('#stick')).toBeHidden();
  expect(errors).toEqual([]);
});

test.describe('on a phone held on its side', () => {
  const size = { width: 844, height: 390 };
  test.use({ hasTouch: true, viewport: size });

  /** the page must never be wider or taller than the screen: nothing to scroll sideways or bounce */
  const fits = (page: Page): Promise<boolean> =>
    page.evaluate(() => {
      const d = document.documentElement;
      return d.scrollWidth <= innerWidth && d.scrollHeight <= innerHeight && scrollX === 0 && scrollY === 0;
    });
  /** the whole of a button is on the screen and big enough for a finger */
  async function reachable(el: Locator): Promise<void> {
    await expect(el).toBeVisible();
    const b = (await el.boundingBox())!;
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.y).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width).toBeLessThanOrEqual(size.width);
    expect(b.y + b.height).toBeLessThanOrEqual(size.height);
    expect(b.height).toBeGreaterThanOrEqual(44);
  }

  test('every station step keeps its main button and the way out on the screen', async ({ page }) => {
    const errors = await open(page);
    expect(await fits(page)).toBe(true);
    await walkToRing(page, 'campus-seesaw');
    await page.locator('[data-test=prompt]').tap();
    await step(page, 2.5);
    expect(await mode(page)).toBe('station');
    const next = page.locator('[data-test=station-next]');
    const leave = page.locator('[data-test=station-leave]');

    // question, then the try view
    await reachable(next);
    await reachable(leave);
    await next.tap();
    await step(page, 1);
    for (let i = 0; i < 10; i++) await page.locator('[data-test=sim-in]').tap();
    await step(page, 5);
    await expect(page.locator('[data-test=station-readout]')).toContainText('Balanced');
    await reachable(next);
    await reachable(leave);
    expect(await fits(page)).toBe(true);

    // explanation and checks: the side panel must not lie over the way out or the question
    await next.tap();
    expect(await phase(page)).toBe('explain');
    await reachable(next);
    await reachable(leave);
    const panel = (await page.locator('.st-side').boundingBox())!;
    for (const piece of [leave, page.locator('.st-cap')]) {
      const b = (await piece.boundingBox())!;
      expect(b.x + b.width).toBeLessThanOrEqual(panel.x);
    }
    await next.tap();
    await page.locator('[data-test=answer]').fill('300');
    await page.locator('[data-test=mark]').tap();
    await reachable(page.locator('[data-test=station-check-next]'));
    await page.locator('[data-test=station-check-next]').tap();
    await page.locator('[data-test=opt-0]').tap();
    await page.locator('[data-test=station-check-next]').tap();
    await step(page, 0.2);

    // the stamp card: all of it, and its button, inside the screen without scrolling
    expect(await phase(page)).toBe('stamp');
    const card = (await page.locator('[data-test=station-stamp]').boundingBox())!;
    expect(card.y).toBeGreaterThanOrEqual(0);
    expect(card.y + card.height).toBeLessThanOrEqual(size.height);
    await reachable(next);
    expect(await fits(page)).toBe(true);
    await next.tap();
    await step(page, 2.5);
    expect(await mode(page)).toBe('explore');
    expect((await save(page)).stamps['campus-seesaw']).toEqual({ firstTry: 2 });
    expect(errors).toEqual([]);
  });

  test('turning the phone upright part-way through a station keeps it usable', async ({ page }) => {
    const errors = await open(page);
    await page.evaluate(() => (window as any).__vsc.game.beginStation('campus-seesaw'));
    await step(page, 2.5);
    await page.locator('[data-test=station-next]').tap();
    await step(page, 1);
    await page.setViewportSize({ width: 390, height: 844 });
    // the camera learns the new shape when the next picture is drawn; after that the game frames the seesaw again
    await step(page, 0.1);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    await step(page, 2.5);
    // both ends of the beam are in the picture, above the dock, and the dock is on the screen
    const dock = (await page.locator('.st-dock').boundingBox())!;
    for (const d of [-2, 2]) {
      const end = await beamPoint(page, d);
      expect(end.x).toBeGreaterThan(0);
      expect(end.x).toBeLessThan(390);
      expect(end.y).toBeGreaterThan(0);
      expect(end.y).toBeLessThan(dock.y);
    }
    expect(dock.x).toBeGreaterThanOrEqual(0);
    expect(dock.x + dock.width).toBeLessThanOrEqual(390);
    expect(dock.y + dock.height).toBeLessThanOrEqual(844);
    await expect(page.locator('[data-test=station-leave]')).toBeVisible();
    expect(await fits(page)).toBe(true);
    await page.locator('[data-test=station-leave]').tap();
    await step(page, 2.5);
    expect(await mode(page)).toBe('explore');
    expect(errors).toEqual([]);
  });
});

