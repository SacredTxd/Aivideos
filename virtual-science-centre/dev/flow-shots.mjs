// Plays the slice once and saves a screenshot at each stage:
//   node dev/flow-shots.mjs [baseUrl] [outDir] [width] [height] [quality] [touch]
// Widths under 700, or a last argument of "touch", run as a phone with a touch screen.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const [base = 'http://127.0.0.1:5173/', out = 'shots/flow', w = '1280', h = '720', q = 'high', touch = ''] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const phone = touch === 'touch' || +w < 700;
const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1, hasTouch: phone, isMobile: phone });
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`${base}?fresh=1&manual=1&q=${q}`);
await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 180000 });
const step = (s) => page.evaluate((x) => window.__vsc.step(x), s);
let n = 0;
const shot = async (name) => {
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-${name}.png` });
};
const tp = (x, z, yaw) => page.evaluate(([x, z, yaw]) => window.__vsc.game.player.teleport(x, z, yaw), [x, z, yaw]);
const click = async (text) => { await page.getByRole('button', { name: text }).first().click(); await step(0.3); };

await step(0.5);
await shot('spawn');
await tp(2.2, -6.6, 0.6); await step(0.4);
await shot('kai-prompt');
await page.keyboard.press('KeyE'); await step(1.5);
await shot('kai-talk');
for (let i = 0; i < 5 && (await page.evaluate(() => window.__vsc.game.mode)) === 'dialogue'; i++) { await page.keyboard.press('Enter'); await step(0.6); await page.keyboard.press('Enter'); await step(0.6); }
await step(0.5);
await shot('quest-given');
await tp(8.6, 14.9, Math.PI / 2); await step(0.5);
await shot('ring');
await page.keyboard.press('KeyE'); await step(2.5);
await shot('question');
await click(/start|try/i); await step(2.5);
await shot('try');
for (let i = 0; i < 10; i++) { await page.keyboard.press('KeyD'); await step(0.08); }
await step(5);
await shot('balanced');
await click(/continue/i); await step(1.5);
await shot('explain');
await click(/check/i); await step(1);
await page.locator('input').first().fill('250'); await page.keyboard.press('Enter'); await step(0.6);
await shot('check-wrong');
await page.locator('input').first().fill('300'); await page.keyboard.press('Enter'); await step(0.6);
await shot('check-right');
await click(/next/i); await step(0.8);
await shot('mcq');
await page.getByRole('button', { name: /0\.5 m/ }).first().click(); await step(0.6);
await shot('mcq-right');
await page.getByRole('button', { name: /finish|next|stamp|passport|done/i }).first().click(); await step(2.5);
await shot('stamp');
await click(/back to the campus/i); await step(3);
await shot('after');
await tp(-21.5, 11.6, Math.PI); await step(0.6);
await shot('herb');
await tp(32.5, 1, Math.PI / 2); await step(0.6);
await shot('gateway-east');
await tp(0, 28.5, 0); await step(0.6);
await shot('gateway-south');
await tp(-32.5, 1, -Math.PI / 2); await step(0.6);
await shot('gateway-west');
await page.keyboard.press('Tab'); await step(0.3);
await shot('passport');
await page.keyboard.press('Escape'); await step(0.2);
await page.keyboard.press('KeyM'); await step(0.3);
await shot('map');
console.log(JSON.stringify({ save: await page.evaluate(() => window.__vsc.store.data), errors }, null, 1));
await browser.close();
