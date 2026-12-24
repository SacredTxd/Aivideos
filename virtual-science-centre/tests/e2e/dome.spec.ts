// The Dome theatre: no seat without a ticket, a ticket pulled out of the machine by hand, the show in the dome and on the
// flat screen, the film to its end, and getting up again.
import { expect, test, type Page } from '@playwright/test';
import { mode, open, place, step } from './helpers';

const film = (page: Page) => page.evaluate(() => {
  const f = (window as any).__vsc.game.film;
  return f && { id: f.id, view: f.view, playing: f.playing, time: f.time, seconds: f.seconds, caption: f.caption };
});
const clock = (page: Page): Promise<number> => page.evaluate(() => (window as any).__vsc.game.clock.minutes);
/** in front of a seat in the third row, looking at the screen */
const inside = async (page: Page): Promise<void> => {
  await page.evaluate(() => (window as any).__vsc.game.player.teleport(136.62, 36.9, Math.PI / 2, 1.2));
  await step(page, 0.3);
};

test('a ticket from the machine, the film in the dome and flat, and out again', async ({ page }) => {
  test.setTimeout(400_000);
  const errors = await open(page);

  // no ticket yet
  await inside(page);
  await expect(page.locator('[data-test=prompt]')).toContainText('Sit down');
  await page.keyboard.press('KeyE');
  await step(page, 0.4);
  await expect(page.locator('body')).toContainText('A ticket first');
  expect(await mode(page)).toBe('explore');

  // the machine beside the walk: the fixed times of three films, and a ticket that is pulled out of the slot
  await place(page, 118.9, 30.2, Math.PI);
  await expect(page.locator('[data-test=prompt]')).toContainText('Get a ticket');
  await page.keyboard.press('KeyE');
  await step(page, 0.4);
  await expect(page.locator('.dt-film')).toHaveCount(3);
  await expect(page.locator('.dt-time')).toHaveCount(12);
  await page.locator('[data-test=ticket-aurora-630]').click();
  const paper = page.locator('.dt-ticket');
  await expect(paper).toContainText('10:30 am');
  // (once it is printed it hangs still)
  await expect(paper).not.toHaveClass(/is-printing/, { timeout: 20_000 });
  const box = (await paper.boundingBox())!;
  await paper.hover({ position: { x: box.width / 2, y: box.height * 0.25 } });
  await page.mouse.down();
  for (const k of [0.4, 0.55, 0.7, 0.85]) await page.mouse.move(box.x + box.width / 2, box.y + box.height * k);
  await page.mouse.up();
  await expect(paper).toBeHidden({ timeout: 10_000 });
  await step(page, 0.5);
  expect(await mode(page)).toBe('explore');

  // a seat: the lights go down, and the film begins at its time
  await inside(page);
  await step(page, 0.6);
  await expect(page.locator('[data-test=prompt]')).toContainText('Take a seat for the 10:30 am show');
  await page.keyboard.press('KeyE');
  await expect
    .poll(async () => {
      await step(page, 0.5);
      return mode(page);
    }, { timeout: 180_000 })
    .toBe('film');
  await step(page, 3);
  const first = (await film(page))!;
  expect(first).toMatchObject({ id: 'aurora', view: 'dome', playing: true });
  expect(await clock(page)).toBeGreaterThanOrEqual(630);
  expect(await clock(page)).toBeLessThan(635);

  // looking round with the mouse, as anywhere in the museum
  const yaw = (): Promise<number> => page.evaluate(() => {
    const e = (window as any).__vsc.game.camera.matrixWorld.elements;
    return Math.atan2(e[8], e[10]);
  });
  const ahead = await yaw();
  await page.mouse.move(640, 300);
  await page.mouse.down();
  await page.mouse.move(440, 300, { steps: 4 });
  await page.mouse.up();
  await step(page, 1);
  expect(Math.abs((await yaw()) - ahead)).toBeGreaterThan(0.15);

  // subtitles, pause, back, and the flat screen
  await page.evaluate(() => (window as any).__vsc.game.windFilm(20));
  // (on to the next line of the commentary)
  await expect
    .poll(async () => {
      await step(page, 0.5);
      return (await film(page))!.caption;
    }, { timeout: 60_000 })
    .not.toBe('');
  await step(page, 0.2);
  await expect(page.locator('[data-test=film-words]')).not.toBeEmpty();
  await page.keyboard.press('KeyC');
  await step(page, 0.1);
  await expect(page.locator('[data-test=film-words]')).toBeHidden();
  await page.keyboard.press('KeyC');
  await page.locator('[data-test=film-pause]').click();
  await step(page, 0.2);
  const still = (await film(page))!.time;
  await step(page, 2);
  expect((await film(page))!.time).toBe(still);
  await page.keyboard.press('KeyJ');
  await step(page, 0.1);
  expect((await film(page))!.time).toBeCloseTo(still - 10, 0);
  await page.locator('[data-test=film-view]').click();
  await step(page, 0.3);
  expect((await film(page))!.view).toBe('flat');
  await expect(page.locator('[data-test=film-view]')).toContainText('Dome view');
  await page.keyboard.press('KeyK');
  await step(page, 0.3);
  expect((await film(page))!.playing).toBe(true);

  // leaving before the end keeps the ticket, and nothing is counted
  await page.keyboard.press('Escape');
  await step(page, 3);
  expect(await mode(page)).toBe('explore');
  expect(await film(page)).toBeNull();
  await expect(page.locator('[data-test=prompt]')).toContainText('Take a seat for the 10:30 am show');

  // back in, still on the flat screen, and this time to the very end
  await page.keyboard.press('KeyE');
  await expect
    .poll(async () => {
      await step(page, 0.5);
      return mode(page);
    }, { timeout: 120_000 })
    .toBe('film');
  await step(page, 2);
  expect((await film(page))!.view).toBe('flat');
  await page.evaluate(() => {
    const g = (window as any).__vsc.game;
    g.windFilm(g.film.seconds - g.film.time - 3);
  });
  await step(page, 8);
  expect(await mode(page)).toBe('explore');
  expect(await clock(page)).toBeGreaterThan(670);
  // the ticket is used up
  await step(page, 0.6);
  await expect(page.locator('[data-test=prompt]')).toContainText('Sit down');
  expect(errors).toEqual([]);
});
