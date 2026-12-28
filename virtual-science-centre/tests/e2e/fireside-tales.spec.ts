// The storyteller's corner by the campfire: the two wheels and the tarot table, on a laptop and on a phone, with the
// quest that asks for them. Nothing that is set there is kept.
import { expect, test, type Page } from '@playwright/test';
import { mode, place, step } from './helpers';

const EXTRA = process.env.E2E_QUERY ?? '';

async function open(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto(`/?manual=1&fresh=1&skip=1&q=low&time=20${EXTRA}`);
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 120_000 });
  await step(page, 0.3);
  return errors;
}
/** walk up to one of the three things and use it */
async function use(page: Page, id: string, prompt: string): Promise<void> {
  const p = await page.evaluate((q) => {
    const at = (window as any).__vsc.hall.interactables.find((i: any) => i.id === q).position;
    return { x: at.x, z: at.z };
  }, id);
  await place(page, p.x - 0.5, p.z, Math.PI / 2);
  await expect(page.locator('[data-test=prompt]')).toContainText(prompt);
  await page.keyboard.press('KeyE');
  await step(page, 0.4);
}
/** nothing on the page is wider than the page */
const fits = (page: Page): Promise<boolean> => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

for (const size of [{ name: 'laptop', width: 1280, height: 720 }, { name: 'phone', width: 390, height: 844 }, { name: 'phone on its side', width: 844, height: 390 }])
  test.describe(size.name, () => {
    test.use({ viewport: { width: size.width, height: size.height } });

    test(`Stories by the fire on a ${size.name}: both wheels, three cards, and how the trick works`, async ({ page }) => {
      const errors = await open(page);
      await use(page, 'beach-wheel-animals', 'Look at the twelve animals');
      await expect(page.locator('.zo-card h3')).toHaveText('2020: Metal Rat');
      for (let i = 0; i < 6; i++) await page.locator('[data-test=zodiac-year-more]').click();
      await expect(page.locator('.zo-card h3')).toHaveText('2026: Fire Horse');
      await expect(page.locator('.zo-card')).toContainText('from 17 February 2026 to 5 February 2027');
      await page.locator('.zo-field[aria-label=Dragon]').click();
      await expect(page.locator('.zo-card h3')).toHaveText('2024: Wood Dragon');
      expect(await fits(page)).toBe(true);
      await page.locator('[data-test=zodiac-signs]').click();
      await expect(page.locator('.zo-card h3')).toContainText('Aries');
      await page.locator('.zo-field[aria-label=Leo]').click();
      await expect(page.locator('.zo-card')).toContainText('the Lion');
      await expect(page.locator('.zo-card')).toContainText('the stars of Cancer');
      await page.keyboard.press('Escape');
      await step(page, 0.4);
      expect(await mode(page)).toBe('explore');

      await use(page, 'beach-tarot-table', 'Sit down at the tarot table');
      await page.locator('[data-test=tarot-shuffle]').click();
      for (const i of [2, 9, 20]) {
        await page.locator(`[data-test=tarot-card-${i}]`).scrollIntoViewIfNeeded();
        await page.locator(`[data-test=tarot-card-${i}]`).click();
      }
      await expect(page.locator('.ta-card.is-turned')).toHaveCount(3);
      expect(await fits(page)).toBe(true);
      await page.locator('[data-test=tarot-read]').click();
      await expect(page.locator('.ta-read')).toHaveCount(3);
      await expect(page.locator('[data-test=tarot-why]')).toBeHidden();
      await page.locator('[data-test=tarot-fit-4]').click();
      await page.locator('[data-test=tarot-why]').click();
      await expect(page.locator('.ta-why')).toContainText('You gave your cards 4 out of 5.');
      await expect(page.locator('.ta-why')).toContainText('9,240 ways');
      expect(await fits(page)).toBe(true);
      await page.locator('[data-test=tarot-leave]').click();
      await step(page, 0.4);
      expect(await mode(page)).toBe('explore');
      const kept = await page.evaluate(() => JSON.stringify(localStorage));
      expect(kept).not.toContain('Leo');
      expect(errors).toEqual([]);
    });
  });
