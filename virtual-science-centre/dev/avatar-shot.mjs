// Screenshots of the character test page. usage: node dev/avatar-shot.mjs <name> "<query>" [--w 1280] [--h 720] [--wait 2500] [--eval "js"]
/* global document, window, console, process */
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf('--' + name);
  return i >= 0 ? args[i + 1] : fallback;
};
const [name, query = ''] = args;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: Number(opt('w', 1280)), height: Number(opt('h', 720)) }, deviceScaleFactor: 1 });
const errors = [];
page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`http://127.0.0.1:5173/dev/avatar.html?${query}`);
await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 120000 });
await page.waitForTimeout(Number(opt('wait', 2500)));
const js = opt('eval', '');
const result = js ? await page.evaluate(js) : await page.evaluate(() => window.__info());
if (name !== '-') await page.screenshot({ path: `shots/avatar/${name}.png` });
console.log(JSON.stringify({ name, result, errors }));
await browser.close();
