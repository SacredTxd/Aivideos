// Screenshots from places round the museum: node dev/world-shots.mjs [outDir] [q] ["name,x,z,yaw[,y]" ...]
// With no places given it looks out of the campus towards each hall.
import { chromium } from 'playwright';

const out = process.argv[2] ?? 'shots/world';
const q = process.argv[3] ?? 'medium';
const given = process.argv.slice(4).map((s) => { const [name, x, z, yaw, y] = s.split(','); return [name, +x, +z, +yaw, y === undefined ? 0 : +y]; });
const views = given.length ? given : [
  ['east', 34, 1, Math.PI / 2, 0],
  ['south', 0, 30, 0, 0],
  ['west', -34, 1, -Math.PI / 2, 0],
];
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
// the dev server is shared: a stand-in for Vite's client keeps other builders' saves from reloading this page mid-run
const CLIENT = `export const createHotContext = () => ({ accept(){}, acceptExports(){}, dispose(){}, prune(){}, invalidate(){}, on(){}, off(){}, send(){}, data: {} });
const sheets = new Map();
export function updateStyle(id, css) { let s = sheets.get(id); if (!s) { s = document.createElement('style'); document.head.appendChild(s); sheets.set(id, s); } s.textContent = css; }
export function removeStyle(id) { const s = sheets.get(id); if (s) { s.remove(); sheets.delete(id); } }
export const injectQuery = (url) => url;
export class ErrorOverlay {}`;
await page.route('**/@vite/client', (r) => r.fulfill({ contentType: 'application/javascript', body: CLIENT }));
await page.goto(`${process.env.BASE ?? 'http://127.0.0.1:5173/'}?fresh=1&skip=1&manual=1&q=${q}`);
await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 180000 });
for (const [name, x, z, yaw, y] of views) {
  await page.evaluate(([x, z, yaw, y]) => { const v = window.__vsc; v.game.player.teleport(x, z, yaw, y); for (let i = 0; i < 40; i++) v.step(0.05); }, [x, z, yaw, y]);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
  const p = await page.evaluate(() => ({ ...window.__vsc.game.d.engine.info(), at: window.__vsc.game.player.position.toArray().map((n) => +n.toFixed(2)), zone: window.__vsc.hall.current?.id ?? 'campus' }));
  console.log(`${String(name).padEnd(18)} ${p.calls} calls ${Math.round(p.triangles / 1000)}k triangles, in ${p.zone}, at ${p.at}`);
  await page.screenshot({ path: `${out}/${name}.png` });
}
if (errors.length) console.log('errors:\n' + [...new Set(errors)].join('\n'));
await browser.close();
