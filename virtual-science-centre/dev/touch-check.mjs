// Checks the touch gestures at phone size with real multi-touch events: thumb joystick, a second finger to look,
// and dragging the crate on the seesaw.   node dev/touch-check.mjs [baseUrl] [width] [height]
import { chromium } from 'playwright';

const [base = 'http://127.0.0.1:5173/', w = '844', h = '390'] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`${base}?fresh=1&skip=1&manual=1&q=low`);
await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 180000 });
const cdp = await context.newCDPSession(page);
const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([id, x, y]) => ({ id, x, y, radiusX: 8, radiusY: 8, force: 1 })) });
const step = (s) => page.evaluate((x) => window.__vsc.step(x), s);
const state = () => page.evaluate(() => { const p = window.__vsc.game.player; return { x: +p.position.x.toFixed(2), z: +p.position.z.toFixed(2), camYaw: +p.camYaw.toFixed(3), camDist: +p.camDist.toFixed(2) }; });
const out = {};
await step(0.3);
out.start = await state();

// 1. left thumb pushes the joystick forward
const sx = +w * 0.16, sy = +h * 0.75;
await touch('touchStart', [[1, sx, sy]]);
for (let i = 1; i <= 6; i++) await touch('touchMove', [[1, sx, sy - i * 10]]);
await step(1.5);
out.afterStick = await state();
out.stickShown = await page.evaluate(() => !document.getElementById('stick').hidden);

// 2. a second finger drags to look while the thumb stays down
const lx = +w * 0.7, ly = +h * 0.45;
await touch('touchStart', [[1, sx, sy - 60], [2, lx, ly]]);
for (let i = 1; i <= 8; i++) await touch('touchMove', [[1, sx, sy - 60], [2, lx - i * 12, ly]]);
await step(0.5);
out.afterLook = await state();
await touch('touchEnd', []);
await step(0.3);
out.stickHidden = await page.evaluate(() => document.getElementById('stick').hidden);
const before = await state();
await step(0.5);
out.stopsWhenReleased = JSON.stringify(before) === JSON.stringify(await state()) || Math.hypot(before.x - (await state()).x, before.z - (await state()).z) < 0.05;

// 3. pinch to zoom
await touch('touchStart', [[1, +w * 0.55, +h * 0.4], [2, +w * 0.75, +h * 0.4]]);
for (let i = 1; i <= 6; i++) await touch('touchMove', [[1, +w * 0.55 - i * 8, +h * 0.4], [2, +w * 0.75 + i * 8, +h * 0.4]]);
await step(0.3);
await touch('touchEnd', []);
out.afterPinch = await state();

// 4. drag the heavy crate towards the pivot on the seesaw
await page.evaluate(() => { const g = window.__vsc.game; g.beginStation('campus-seesaw'); window.__vsc.step(2.5); g.stationNext(); window.__vsc.step(3); });
await page.waitForFunction(() => window.__vsc.game.viewSettled, null, { timeout: 60000 });
await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
const crate = await page.evaluate(() => window.__vsc.screenOf(window.__vsc.hall.rigs['campus-seesaw'].crates.heavy));
const pivot = await page.evaluate(() => { const r = window.__vsc.hall.rigs['campus-seesaw'].root.position; return window.__vsc.screenAt(r.x, r.y + window.__vsc.hall.rigs['campus-seesaw'].pivotHeight, r.z); });
out.readBefore = await page.evaluate(() => window.__vsc.game.run.sim.readout().map((r) => r.value));
await touch('touchStart', [[1, crate.x, crate.y]]);
const dx = (pivot.x - crate.x) * 0.5;
for (let i = 1; i <= 10; i++) { await touch('touchMove', [[1, crate.x + (dx * i) / 10, crate.y]]); await step(0.05); }
await touch('touchEnd', []);
await step(4);
out.readAfter = await page.evaluate(() => window.__vsc.game.run.sim.readout().map((r) => r.value));
out.solved = await page.evaluate(() => window.__vsc.game.run.sim.solved);
await page.waitForTimeout(1200);
await page.screenshot({ path: 'shots/int/touch-seesaw.png' });
console.log(JSON.stringify({ out, errors }, null, 1));
await browser.close();
