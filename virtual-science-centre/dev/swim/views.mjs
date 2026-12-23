// Pictures of the reef from chosen places, and what each costs to draw: node dev/swim/views.mjs [quality] [outDir] [touch]
// Dives in by the ladder, then puts the diver at each place in turn (the swim's own limits still apply).
import { chromium, devices } from 'playwright';
import { mkdirSync } from 'node:fs';

const q = process.argv[2] ?? 'medium';
const out = process.argv[3] ?? `shots/swim/views-${q}`;
const touch = process.argv[4] === 'touch';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = touch
  ? await (await browser.newContext({ ...devices['iPhone 13 landscape'] })).newPage()
  : await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
const CLIENT = `export const createHotContext = () => ({ accept(){}, acceptExports(){}, dispose(){}, prune(){}, invalidate(){}, on(){}, off(){}, send(){}, data: {} });
const sheets = new Map();
export function updateStyle(id, css) { let s = sheets.get(id); if (!s) { s = document.createElement('style'); document.head.appendChild(s); sheets.set(id, s); } s.textContent = css; }
export function removeStyle(id) { const s = sheets.get(id); if (s) { s.remove(); sheets.delete(id); } }
export const injectQuery = (url) => url;
export class ErrorOverlay {}`;
await page.route('**/@vite/client', (r) => r.fulfill({ contentType: 'application/javascript', body: CLIENT }));
await page.goto(`${process.env.BASE ?? 'http://127.0.0.1:5173/'}?fresh=1&skip=1&manual=1&q=${q}`);
await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 180000 });
const step = (seconds) => page.evaluate((s) => { const v = window.__vsc; for (let t = 0; t < s - 1e-6; t += 0.05) v.step(0.05); }, seconds);
const shot = async (name) => {
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
  const s = await page.evaluate(() => { const v = window.__vsc; const p = v.game.player; return { at: p.position.toArray().map((n) => +n.toFixed(2)), chip: document.querySelector('.hud-gauge')?.hidden ? '' : document.querySelector('.hud-gauge')?.textContent, ...v.game.d.engine.info() }; });
  console.log(`${name.padEnd(16)} ${s.calls} calls ${Math.round(s.triangles / 1000)}k triangles, at ${s.at}, chip "${s.chip}"`);
  await page.screenshot({ path: `${out}/${name}.png` });
};
await page.evaluate(() => { window.__vsc.game.player.teleport(-99, -6.9, 0, 0.4); });
await step(0.6);
await page.evaluate(() => window.__vsc.game.interact());
await step(5.4);
/** name, x, feet y, z, camera yaw, pitch, distance, [seconds held with W first] */
const views = [
  ['surface-below', -99, -2.95, -11, 0.3, -0.8, 5],
  ['under-dock', -99, -3.4, -9.5, -2.3, 0.1, 5],
  ['slope', -92, -7, -11, 0.2, 0.22, 6],
  ['clam', -88.6, -6.6, -8.2, 0, 0.5, 4],
  ['brain-coral', -96.2, -11.5, -13.4, 0.75, 0.3, 5.5],
  ['floor', -88, -18.6, -25, 0.9, 0.12, 6],
  ['buoy-sign', -97.2, -18.6, -25.6, 0, 0.1, 4.5],
  ['looking-up', -90, -18.6, -24, 0.4, -0.9, 5],
];
for (const [name, x, y, z, yaw, pitch, dist] of views) {
  await page.evaluate(([x, y, z, yaw, pitch, dist]) => { const p = window.__vsc.game.player; p.position.set(x, y, z); p.swimV.set(0, 0, 0); p.camYaw = yaw; p.camPitch = pitch; p.camDist = dist; }, [x, y, z, yaw, pitch, dist]);
  await step(1.6);
  await shot(name);
}
// beside the turtle and over the ray, wherever they are just now
for (const who of ['turtle', 'ray']) {
  await page.evaluate((who) => {
    const v = window.__vsc; const p = v.game.player;
    let root = v.game.avatar.object; while (root.parent) root = root.parent;
    const at = root.getObjectByName(`ocean-reef-${who}`).position;
    p.position.set(at.x + 2.2, at.y - 0.2, at.z + 1.6); p.swimV.set(0, 0, 0); p.camYaw = Math.atan2(2.2, 1.6); p.camPitch = 0.25; p.camDist = 4.5;
  }, who);
  await step(0.4);
  await shot(who);
}
// swimming along, to see the pose
await page.evaluate(() => { const p = window.__vsc.game.player; p.position.set(-80, -9, -14); p.swimV.set(0, 0, 0); p.camYaw = Math.PI / 2; p.camPitch = 0.15; p.camDist = 4; });
await page.keyboard.down('KeyW');
await step(2.5);
await page.evaluate(() => { const p = window.__vsc.game.player; p.camYaw = 0.1; });
await step(0.1);
await shot('swimming');
await page.keyboard.up('KeyW');
if (errors.length) console.log('console:\n' + [...new Set(errors)].join('\n'));
await browser.close();
