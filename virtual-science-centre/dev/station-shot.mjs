// Open a station and photograph each step, using the buttons only (so it also proves the station can be done
// without dragging):
//   node dev/station-shot.mjs <station-id> [outDir] [q] [WxH] [script]
// script: what to press in the "Try it" step, e.g. "fast:4,stop:1" presses the control with id `fast`, runs
// the world for 4 seconds, then presses `stop` and runs for 1 second. A bare number just waits. A step shorter
// than 0.1 s, or one marked with ! ("pour:2!"), takes no picture, for pressing many controls in a row.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const id = process.argv[2];
const out = process.argv[3] ?? 'shots/stations';
const q = process.argv[4] ?? 'medium';
const [W, H] = (process.argv[5] ?? '1280x720').split('x').map(Number);
const script = (process.argv[6] ?? '').split(',').filter(Boolean);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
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
const run = (seconds) => page.evaluate((n) => { for (let i = 0; i < n; i++) window.__vsc.step(0.05); }, Math.round(seconds * 20));
const paint = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
const shot = async (name) => { await paint(); await page.screenshot({ path: `${out}/${id}-${name}.png` }); };
const state = () => page.evaluate(() => { const r = window.__vsc.game.run; return r ? { phase: r.phase, solved: !!r.sim?.solved, readout: r.sim?.readout().map((x) => `${x.label}: ${x.value}`), hint: r.sim?.hint(), controls: r.sim?.controls().map((c) => c.id + (c.disabled ? ' (off)' : '')) } : null; });

const found = await page.evaluate((id) => {
  const v = window.__vsc;
  const s = v.stations.find((x) => x.id === id);
  if (!s) return null;
  const shot = v.hall.shots[id];
  // stand where the station's camera will be, on the floor, facing the exhibit, as a visitor walking up to it
  const [x, y, z] = s.position;
  const dx = shot.position.x - shot.target.x;
  const dz = shot.position.z - shot.target.z;
  const d = Math.hypot(dx, dz) || 1;
  v.game.player.teleport(x + (dx / d) * 2.2, z + (dz / d) * 2.2, Math.atan2(-dx, -dz), y);
  return { title: s.title, ring: [x, y, z] };
}, id);
if (!found) { console.log(`no station "${id}" (is its exhibit built and its anchor set?)`); await browser.close(); process.exit(1); }
console.log(found.title, 'ring at', found.ring.join(', '));
await run(2);
await shot('0-approach');
await page.evaluate((id) => window.__vsc.game.beginStation(id), id);
await run(2.5);
await shot('1-question');
await page.evaluate(() => window.__vsc.game.stationNext());
await run(1);
await shot('2-try');
console.log('try:', JSON.stringify(await state()));
let n = 0;
for (const part of script) {
  const [what, secs] = part.includes(':') ? part.split(':') : [null, part];
  if (what) {
    const ok = await page.evaluate((what) => { const c = window.__vsc.game.run?.sim?.controls().find((x) => x.id === what); if (!c || c.disabled) return false; c.run(); return true; }, what);
    if (!ok) console.log(`control "${what}" is missing or off`);
  }
  const quiet = secs.endsWith('!');
  await run(Number(quiet ? secs.slice(0, -1) : secs));
  n++;
  // one of a row: no picture of it
  if (quiet || Number(secs) < 0.1) continue;
  await shot(`3-do-${n}${what ? '-' + what : ''}`);
  console.log(`after ${part}:`, JSON.stringify(await state()));
}
if ((await state())?.solved) {
  await page.evaluate(() => window.__vsc.game.stationNext());
  await run(1);
  await shot('4-explain');
  await page.evaluate(() => window.__vsc.game.stationNext());
  await run(0.5);
  await shot('5-check');
}
const perf = await page.evaluate(() => window.__vsc.game.d.engine.info());
console.log(`${perf.calls} calls, ${Math.round(perf.triangles / 1000)}k triangles`);
if (errors.length) console.log('errors:\n' + [...new Set(errors)].join('\n'));
await browser.close();
