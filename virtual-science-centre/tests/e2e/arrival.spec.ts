// Coming into a part of the museum: the welcome with its name and tick, the roof of the Chinese medicine hall that
// comes off over the student's head, and the name of a station over the button that starts it.
import { expect, test, type Page } from '@playwright/test';
import { open, place, save, step } from './helpers';

/** Is the hall's roof drawn? Its pieces are the last part of the campus's stone, and are hidden together. */
const roofOn = (page: Page): Promise<boolean> =>
  page.evaluate(() => {
    const stone = (window as any).__vsc.hall.scene.getObjectByName('base').getObjectByName('stone');
    return stone.userData.tail.length > 0 && stone.userData.tail.every((id: number) => stone.getVisibleAt(id));
  });

/** One time that the welcome came up: the long one of a first visit or the short one, its words, and whether its tick was drawn. */
interface Welcome {
  first: boolean;
  again: boolean;
  text: string;
  tick: boolean;
}

/**
 * From now on the page itself keeps note of every welcome that comes up. The sign stays for a few seconds of real time, and on
 * a slow machine the first picture of a hall can take longer than that to draw: a look from outside would then come too late.
 */
const noteWelcomes = (page: Page): Promise<void> =>
  page.evaluate(() => {
    const el = document.querySelector<HTMLElement>('[data-test=hud-arrive]')!;
    const list: unknown[] = ((window as any).__welcomes = []);
    let up = '';
    const look = (): void => {
      const now = el.hidden ? '' : (el.textContent ?? '');
      if (now && now !== up) {
        const tick = el.querySelector('.arr-tick');
        list.push({ first: el.classList.contains('is-first'), again: el.classList.contains('is-again'), text: now, tick: !!tick && tick.getClientRects().length > 0 });
      }
      up = now;
    };
    new MutationObserver(look).observe(el, { attributes: true, attributeFilter: ['hidden', 'class'] });
    look();
  });

/** The welcome with these words in it, as soon as it has come up. */
async function welcomed(page: Page, words: string): Promise<Welcome> {
  const found = await page.waitForFunction((w) => (window as any).__welcomes.find((x: { text: string }) => x.text.includes(w)), words, { timeout: 20_000 });
  return (await found.jsonValue()) as Welcome;
}
const welcomes = (page: Page): Promise<number> => page.evaluate(() => (window as any).__welcomes.length);

test('a welcome with a tick the first time, a shorter one on coming back, and the visit is remembered', async ({ page }) => {
  const errors = await open(page);
  const welcome = page.locator('[data-test=hud-arrive]');
  await noteWelcomes(page);
  // the visit begins on the arrival plaza, which is the first place found
  await place(page, -13.6, 25.7, -Math.PI / 2);
  const first = await welcomed(page, 'Chinese medicine hall');
  expect(first.first).toBe(true);
  expect(first.text).toContain('2 of 18 places found');
  expect(first.tick).toBe(true);
  expect((await save(page)).halls).toEqual(['gate', 'tcm']);
  await expect(welcome).toBeHidden({ timeout: 20_000 });

  // on the way out nothing is said again
  const said = await welcomes(page);
  await place(page, 0, 24, 0);
  await place(page, -13.6, 25.7, Math.PI / 2);
  await expect(welcome).toBeHidden();
  expect(await welcomes(page)).toBe(said);

  // to another part and back: known by now, so the welcome is the short one
  await place(page, 0, 42.5, 0);
  const next = await welcomed(page, '3 of 18 places found');
  expect(next.first).toBe(true);
  await place(page, -13.6, 25.7, -Math.PI / 2);
  const back = await welcomed(page, 'Back at the');
  expect(back.again).toBe(true);
  expect(back.text).toContain('Chinese medicine hall');
  expect((await save(page)).halls).toEqual(['gate', 'tcm', 'rocket']);
  expect(errors).toEqual([]);
});

test('the roof comes off as the student steps in, and the station is named over its button', async ({ page }) => {
  const errors = await open(page);
  await place(page, -22, 29.2, -Math.PI / 2);
  await step(page, 1);
  expect(await roofOn(page)).toBe(true);
  // between the columns of the porch
  await place(page, -23.8, 29.2, -Math.PI / 2);
  await step(page, 1);
  expect(await roofOn(page)).toBe(false);

  const name = page.locator('[data-test=hud-station]');
  await expect(name).toBeHidden();
  const at = await page.evaluate(() => (window as any).__vsc.stations.find((s: any) => s.id === 'tcm-acupuncture').position);
  await place(page, at[0], at[2], 0);
  await expect(page.locator('[data-test=prompt]')).toContainText('Start the station');
  await expect(name).toBeVisible();
  await expect(name).toContainText('Station 2');
  await expect(name).toContainText('How do you find out whether needles really work?');
  // it is a caption: it stands above the button and is not one itself
  expect(await name.evaluate((el) => el.closest('button'))).toBeNull();
  const [caption, button] = [await name.boundingBox(), await page.locator('[data-test=prompt]').boundingBox()];
  expect(caption!.y + caption!.height).toBeLessThanOrEqual(button!.y);
  // the tag over the exhibit has handed the name over
  await expect(page.locator('[data-tag="tcm-acupuncture"]')).toBeHidden();

  // in the station's own view the camera is under the roof, which is back
  await page.keyboard.press('KeyE');
  await step(page, 3);
  expect(await roofOn(page)).toBe(true);
  await page.evaluate(() => (window as any).__vsc.game.leaveStation());
  await step(page, 2);
  expect(await roofOn(page)).toBe(false);
  // outside but facing away, the camera still hangs over the hall and looks out through where the roof was
  await place(page, -19, 29.2, Math.PI / 2);
  await step(page, 1);
  expect(await roofOn(page)).toBe(false);
  // a few steps on, both are clear of it
  await place(page, -15, 29.2, Math.PI / 2);
  await step(page, 1);
  expect(await roofOn(page)).toBe(true);
  expect(errors).toEqual([]);
});
