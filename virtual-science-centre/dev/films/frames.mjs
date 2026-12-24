// Takes pictures of moments of a film: node dev/films/frames.mjs <film> <out prefix> <flat|dome> <quality> <WxH> <seconds[,yaw,pitch]>…
import { chromium } from 'playwright';
const [film, out, view, q, size, ...times] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width, height } });
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader|fallback/i.test(m.text()) && console.log(m.text().slice(0, 1500)));
page.on('pageerror', (e) => console.log(String(e.stack ?? e).slice(0, 700)));
await page.goto(`http://127.0.0.1:${process.env.PORT ?? 5173}/dev/films/frames.html`);
await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 60000 });
const t0 = Date.now();
console.log('seconds', await page.evaluate(([f, q]) => window.ready(f, q), [film, q]), 'ready after', Date.now() - t0, 'ms');
let i = 0;
for (const s of times) {
  const [t, yaw = 0, pitch = 0.2] = s.split(',').map(Number);
  const info = await page.evaluate(([t, v, y, p]) => window.shoot(t, v, y, p, 72), [t, view, yaw, pitch]);
  await page.screenshot({ path: `${out}-${String(i++).padStart(2, '0')}.png` });
  console.log(t, JSON.stringify(info));
}
await browser.close();
