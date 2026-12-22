// Screenshots of every panel at three sizes, for checking the panels by eye. Not part of the test suite.
// usage: node dev/panels-shots.mjs [desktop|phone|tablet|large ...]
import { chromium } from 'playwright';

const BASE = 'http://127.0.0.1:5173/?fresh=1&q=low&world=grey&avatar=stub';
const SIZES = {
  desktop: { viewport: { width: 1280, height: 720 } },
  phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
  tablet: { viewport: { width: 1024, height: 768 }, hasTouch: true },
  large: { viewport: { width: 1280, height: 720 }, large: true },
  small: { viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true },
};
const PROGRESS = `const s = window.__vsc.store; s.data.xp = 75; s.data.stamps['campus-seesaw'] = { firstTry: 2 }; s.data.quests.balance = { status: 'done', step: 0, got: [] }; s.data.quests.herbs = { status: 'active', step: 0, got: ['mint', 'pandan'] }; s.data.badges = ['first-stamp']; s.save();`;

const want = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
for (const [name, size] of Object.entries(SIZES)) {
  if (want.length && !want.includes(name)) continue;
  const { large, ...ctxOptions } = size;
  const context = await browser.newContext({ ...ctxOptions, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.on('console', (m) => m.type() === 'error' && errors.push(`${name}: ${m.text()}`));
  page.on('pageerror', (e) => errors.push(`${name}: ${e}`));
  const ready = () => page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 120000 });
  const shot = async (file) => {
    if (large) await page.evaluate(() => document.documentElement.classList.add('vsc-large'));
    await page.waitForTimeout(900);
    await page.screenshot({ path: `shots/panels/${name}-${file}.png` });
  };

  // start screen, first visit
  await page.goto(BASE);
  await ready();
  await shot('start');
  // start screen, returning (the save is filled, then the panel is drawn again by opening it from settings and closing)
  await page.evaluate(PROGRESS);
  await page.locator('[data-test=start-settings]').click();
  await shot('settings-top');
  await page.locator('[data-test=set-reset]').scrollIntoViewIfNeeded();
  await page.locator('[data-test=set-reset]').click();
  await shot('settings-reset');
  await page.locator('[data-test=set-reset-cancel]').click();
  await page.locator('[data-test=panel-close]').click();
  await shot('start-returning');
  // designer, from the start screen
  await page.locator('[data-test=start-designer]').click();
  await page.waitForTimeout(2500);
  await shot('designer');
  await page.locator('[data-test=look-surprise]').click();
  await page.waitForTimeout(600);
  await shot('designer-surprise');
  await page.locator('[data-test=look-done]').click();
  await page.locator('[data-test=start-go]').click();
  await page.waitForTimeout(1500);
  // menu
  await page.keyboard.press('Escape');
  await shot('menu');
  await page.locator('[data-test=menu-help]').click();
  await shot('help');
  await page.keyboard.press('Escape');
  // passport, with progress
  await page.keyboard.press('Tab');
  await shot('passport');
  await page.keyboard.press('Escape');
  // map
  await page.keyboard.press('KeyM');
  await shot('map');
  await page.keyboard.press('Escape');
  // performance readout over the world
  await page.keyboard.press('F3');
  await page.waitForTimeout(1200);
  await shot('perf');
  // passport, empty save
  await page.goto(BASE + '&skip=1');
  await ready();
  await page.keyboard.press('Tab');
  await shot('passport-empty');
  await context.close();
}
console.log(JSON.stringify({ errors }, null, 1));
await browser.close();
