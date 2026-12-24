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

test('a welcome with a tick the first time, a shorter one on coming back, and the visit is remembered', async ({ page }) => {
  const errors = await open(page);
  const welcome = page.locator('[data-test=hud-arrive]');
  // the visit begins on the arrival plaza, which is the first place found
  await place(page, -13.6, 25.7, -Math.PI / 2);
  await expect(welcome).toBeVisible();
  await expect(welcome).toHaveClass(/is-first/);
  await expect(welcome).toContainText('Chinese medicine hall');
  await expect(welcome).toContainText('2 of 15 places found');
  await expect(welcome.locator('.arr-tick')).toBeVisible();
  expect((await save(page)).halls).toEqual(['gate', 'tcm']);
  await expect(welcome).toBeHidden({ timeout: 20_000 });

  // on the way out nothing is said again
  await place(page, 0, 24, 0);
  await place(page, -13.6, 25.7, Math.PI / 2);
  await expect(welcome).toBeHidden();

  // to another part and back: known by now, so the welcome is the short one
  await place(page, 0, 42.5, 0);
  await expect(welcome).toHaveClass(/is-first/);
  await expect(welcome).toContainText('3 of 15 places found');
  await place(page, -13.6, 25.7, -Math.PI / 2);
  await expect(welcome).toHaveClass(/is-again/, { timeout: 20_000 });
  await expect(welcome).toContainText('Back at the');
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
