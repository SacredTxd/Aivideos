// Checks that the land still works after the swim mode went into the controller: node dev/swim/land.mjs
// Walking, running and jumping on the campus, the rocket gantry's lift up and down, and the submarine's dive.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const out = 'shots/swim/land';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const CLIENT = `export const createHotContext = () => ({ accept(){}, acceptExports(){}, dispose(){}, prune(){}, invalidate(){}, on(){}, off(){}, send(){}, data: {} });
const sheets = new Map();
export function updateStyle(id, css) { let s = sheets.get(id); if (!s) { s = document.createElement('style'); document.head.appendChild(s); sheets.set(id, s); } s.textContent = css; }
export function removeStyle(id) { const s = sheets.get(id); if (s) { s.remove(); sheets.delete(id); } }
export const injectQuery = (url) => url;
export class ErrorOverlay {}`;
await page.route('**/@vite/client', (r) => r.fulfill({ contentType: 'application/javascript', body: CLIENT }));
await page.goto(`${process.env.BASE ?? 'http://127.0.0.1:5173/'}?fresh=1&skip=1&manual=1&q=medium`);
await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 180000 });

let failed = 0;
const check = (name, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`); };
const step = (seconds) => page.evaluate((s) => { const v = window.__vsc; for (let t = 0; t < s - 1e-6; t += 0.05) v.step(0.05); }, seconds);
const state = () => page.evaluate(() => {
  const v = window.__vsc; const p = v.game.player; const g = document.querySelector('.hud-gauge');
  return { x: p.position.x, y: p.position.y, z: p.position.z, speed: p.speed, grounded: p.grounded, swim: !!p.swim, prompt: document.querySelector('.hud-prompt')?.textContent ?? '', gauge: g && !g.hidden ? g.textContent : '', zone: v.hall.current?.id ?? 'campus' };
});
const put = (x, z, yaw, y) => page.evaluate(([x, z, yaw, y]) => window.__vsc.game.player.teleport(x, z, yaw, y), [x, z, yaw, y]);
const look = (yaw) => page.evaluate((yaw) => { const p = window.__vsc.game.player; p.camYaw = yaw; p.camPitch = 0.3; }, yaw);

/* ---- walking, running, jumping on the forecourt ---- */
await put(0, 6, 0, 0.3);
await step(1);
let a = await state();
await look(Math.PI);
await page.keyboard.down('KeyW');
await step(2);
let b = await state();
check('walks at about 3.2 m/s', Math.abs(b.speed - 3.2) < 0.15 && b.z - a.z > 5, `${b.speed.toFixed(2)} m/s, ${(b.z - a.z).toFixed(1)} m in 2 s`);
await page.keyboard.down('ShiftLeft');
await step(1.5);
b = await state();
check('runs at about 5.6 m/s with Shift', Math.abs(b.speed - 5.6) < 0.2, `${b.speed.toFixed(2)} m/s`);
await page.keyboard.up('ShiftLeft');
await page.keyboard.up('KeyW');
await step(1);
a = await state();
check('stops when the key is let go, on the ground', a.speed < 0.05 && a.grounded && !a.swim, `feet ${a.y.toFixed(2)}`);
await page.keyboard.press('Space');
let top = a.y;
for (let i = 0; i < 12; i++) { await step(0.05); top = Math.max(top, (await state()).y); }
await step(1);
b = await state();
check('jumps about 0.85 m and lands', top - a.y > 0.7 && top - a.y < 1 && Math.abs(b.y - a.y) < 0.02 && b.grounded, `rose ${(top - a.y).toFixed(2)} m`);
await page.keyboard.press('KeyC');
await page.keyboard.down('KeyC');
await step(0.5);
await page.keyboard.up('KeyC');
check('C does nothing on land', Math.abs((await state()).y - b.y) < 0.01);

/* ---- the rocket gantry's lift ---- */
await put(-14.7, 82, Math.PI / 2, 0.3);
await step(1.5);
a = await state();
check('the lift offers a ride up', /lift up/i.test(a.prompt), `${a.prompt} (in ${a.zone}, feet ${a.y.toFixed(2)})`);
await page.keyboard.press('KeyE');
await step(14);
b = await state();
check('the lift carries the student up', b.y > a.y + 8, `from ${a.y.toFixed(2)} to ${b.y.toFixed(2)}`);
await page.screenshot({ path: `${out}/lift-top.png` });
check('and offers the ride down', /lift down/i.test(b.prompt), b.prompt);
await page.keyboard.press('KeyE');
await step(14);
const c = await state();
check('the lift brings the student down again', Math.abs(c.y - a.y) < 0.1, `feet ${c.y.toFixed(2)}`);

/* ---- the submarine's dive ---- */
await put(-104.2, -0.9, Math.PI, 0.35);
await step(1.5);
a = await state();
check('at the helm, the lever offers the dive', /dive/i.test(a.prompt), `${a.prompt} (feet ${a.y.toFixed(2)})`);
await page.keyboard.press('KeyE');
await step(40);
b = await state();
await page.screenshot({ path: `${out}/sub-dive.png` });
check('the submarine dives and the chip shows its depth', /^Depth\d/.test(b.gauge) && parseFloat(b.gauge.replace('Depth', '')) > 5, b.gauge);
check('the student stands in the cabin throughout', Math.abs(b.y - a.y) < 0.05 && !b.swim, `feet ${b.y.toFixed(2)}`);
// rise all the way: the lever is offered again at each stop
for (let i = 0; i < 8; i++) {
  const s = await state();
  if (!/^Depth/.test(s.gauge) || parseFloat(s.gauge.replace('Depth', '')) === 0) break;
  await page.evaluate(() => { const z = window.__vsc.hall.current; const up = z.interactables.find((i) => i.id === 'ocean-helm-rise'); if (up.enabled()) up.onInteract(); });
  await step(30);
}
await step(20);
b = await state();
await page.screenshot({ path: `${out}/sub-docked.png` });
check('and comes back to the dock', /^Depth0\.0/.test(b.gauge) || b.gauge === '', b.gauge);

if (errors.length) console.log('errors:\n' + [...new Set(errors)].join('\n'));
console.log(failed ? `${failed} check(s) FAILED` : 'all checks passed');
await browser.close();
