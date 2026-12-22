// Takes screenshots of the running game with the pre-installed Chromium (software rendering, so slow).
/* global document, window */
// usage: node tools/shot.mjs <url> <out.png> [--w 1280] [--h 720] [--step 2] [--wait 1500] [--eval "js"] [--touch]
// --step advances the game by that many seconds through the test hook, so shots do not depend on the frame rate.
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf('--' + name);
  return i >= 0 ? args[i + 1] : fallback;
};
const [url, out] = args;
if (!url || !out) {
  console.error('usage: node tools/shot.mjs <url> <out.png> [--w 1280] [--h 720] [--step 2] [--wait 1500] [--eval "js"] [--touch]');
  process.exit(1);
}
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: Number(opt('w', 1280)), height: Number(opt('h', 720)) }, deviceScaleFactor: 1, hasTouch: args.includes('--touch') });
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(url);
await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 120000 });
const step = Number(opt('step', 0));
if (step) await page.evaluate((s) => window.__vsc.step(s), step);
const js = opt('eval', '');
if (js) await page.evaluate(js);
await page.waitForTimeout(Number(opt('wait', 1500)));
await page.screenshot({ path: out });
const perf = await page.evaluate(() => {
  const g = window.__vsc.game;
  return { mode: g.mode, quality: g.quality.name, pos: g.player.position.toArray().map((n) => +n.toFixed(2)) };
});
console.log(JSON.stringify({ out, ...perf, errors }));
await browser.close();
