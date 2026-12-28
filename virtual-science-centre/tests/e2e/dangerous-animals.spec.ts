// The tank of dangerous animals in the oceanarium's dark corner: the octopus warns whoever comes close, each sign opens
// its page with what to do, on a laptop and on a phone, and the corner stays inside the drawing limits.
import { expect, test, type Page } from '@playwright/test';
import { place, step } from './helpers';

const EXTRA = process.env.E2E_QUERY ?? '';

async function open(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto(`/?manual=1&fresh=1&skip=1&q=low${EXTRA}`);
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 120_000 });
  await step(page, 0.3);
  return errors;
}
/** how brightly the rings of the octopus are lit, 0..1 */
const rings = (page: Page): Promise<number> =>
  page.evaluate(() => {
    let out = -1;
    (window as any).__vsc.hall.scene.traverse((o: any) => {
      if (o.name === 'aqua-blue-ringed') out = o.material.uniforms.uWarn.value;
    });
    return out;
  });

for (const size of [{ name: 'laptop', width: 1280, height: 720 }, { name: 'phone', width: 390, height: 844 }])
  test.describe(size.name, () => {
    test.use({ viewport: { width: size.width, height: size.height } });
    test(`Dangerous animals on a ${size.name}: the octopus warns, and each page says how to stay safe`, async ({ page }) => {
      const errors = await open(page);
      await place(page, -46, 85.4, Math.PI / 2);
      await step(page, 1.5);
      expect(await rings(page)).toBeLessThan(0.05);
      const f = await page.evaluate(async () => {
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        return (window as any).__vsc.game.d.engine.info();
      });
      expect(f.calls).toBeLessThan(150);
      expect(f.triangles).toBeLessThan(200_000);
      for (const [name, z, text] of [['Box jellyfish', 83.99, '995'], ['Blue-ringed octopus', 85.45, '995'], ['Hollow-cheeked stonefish', 86.91, 'covered shoes']] as const) {
        await place(page, -42.4, z, Math.PI / 2);
        await step(page, 1.5);
        if (name.startsWith('Blue')) expect(await rings(page)).toBeGreaterThan(0.9);
        await expect(page.locator('[data-test=prompt]')).toContainText(`Look closer: ${name}`);
        await page.keyboard.press('KeyE');
        await step(page, 0.4);
        await expect(page.locator('.aa h3')).toHaveText(name);
        await expect(page.locator('.aa-danger')).toContainText(text);
        await expect(page.locator('.aa-danger')).toContainText('In Singapore');
        await page.keyboard.press('Escape');
        await step(page, 0.4);
      }
      expect(errors).toEqual([]);
    });
  });
