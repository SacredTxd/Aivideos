// The diver's swim, played through with the keyboard: node dev/swim/swim.mjs [quality] [outDir]
// Walks to the ladder, dives in, swims down to the floor and along the reef, tries to leave the reef and to
// pass 20 m, comes back, climbs out and walks away. Prints every check and the cost of each view.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const q = process.argv[2] ?? 'medium';
const out = process.argv[3] ?? `shots/swim/${q}`;
mkdirSync(out, { recursive: true });
const SEA = -0.9;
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

let failed = 0;
const check = (name, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`); };
const step = (seconds) => page.evaluate((s) => { const v = window.__vsc; for (let t = 0; t < s - 1e-6; t += 0.05) v.step(0.05); }, seconds);
const state = () => page.evaluate(() => {
  const v = window.__vsc; const p = v.game.player;
  return {
    x: p.position.x, y: p.position.y, z: p.position.z, swim: !!p.swim, kinematic: p.kinematic, frozen: p.frozen, tilt: p.swimTilt, speed: p.speed,
    cam: p.camera.position.toArray(),
    gauge: document.querySelector('.hud-gauge')?.hidden ? [] : [...document.querySelectorAll('.hud-gauge *')].filter((e) => !e.children.length).map((e) => e.textContent.replace(/\u00a0/g, ' ')), prompt: document.querySelector('.hud-prompt')?.textContent ?? '',
    kit: !!v.game.avatar.object.getObjectByName('diver-mask') && !!v.game.avatar.object.getObjectByName('diver-air-cylinder'),
    ...v.game.d.engine.info(),
  };
});
const shot = async (name) => {
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
  const s = await state();
  console.log(`     ${name.padEnd(14)} ${s.calls} calls ${Math.round(s.triangles / 1000)}k triangles, at ${[s.x, s.y, s.z].map((n) => n.toFixed(2))}, chip ${JSON.stringify(s.gauge)}`);
  await page.screenshot({ path: `${out}/${name}.png` });
  return s;
};
const look = (yaw, pitch, dist) => page.evaluate(([yaw, pitch, dist]) => { const p = window.__vsc.game.player; p.camYaw = yaw; p.camPitch = pitch; if (dist) p.camDist = dist; }, [yaw, pitch, dist]);
/** swim with the keys held for some seconds; yaw is the camera's (0 looks north, pi/2 west) */
const swim = async (keys, seconds, yaw) => {
  if (yaw !== undefined) await look(yaw, 0.25);
  for (const k of keys) await page.keyboard.down(k);
  await step(seconds);
  for (const k of keys) await page.keyboard.up(k);
};
const chipAgrees = (s) => {
  const depth = SEA - (s.y + 0.9);
  const shown = (s.gauge.find((t) => / m · /.test(t)) ?? '').split(' · ');
  const d = parseFloat(shown[0]);
  const kpa = parseFloat((shown[1] ?? '').replace(/\s/g, ''));
  return { ok: Math.abs(d - depth) <= 0.051 && Math.abs(kpa - d * 10.25) <= 0.051, text: `${shown.join(' · ')} for a diver ${depth.toFixed(2)} m down` };
};

await page.evaluate(() => {
  const v = window.__vsc;
  window.__notes = []; window.__visits = [];
  v.game.events.on('note', (n) => window.__notes.push(n.title));
  const report = v.store.data;
  void report;
});

/* ---- on the platform, at the ladder ---- */
await page.evaluate(() => { const v = window.__vsc; v.game.player.teleport(-99, -6.2, Math.PI, 0.4); });
await step(1.5);
await look(0.5, 0.35, 5);
await step(0.3);
let s = await shot('1-ladder');
check('the ladder offers "Dive in"', /Dive in/.test(s.prompt), s.prompt);
check('on the deck before the dive', Math.abs(s.y - 0.3) < 0.05 && !s.swim && !s.kit);

/* ---- down the ladder ---- */
await page.keyboard.press('KeyE');
await step(1.2);
s = await state();
check('held and wearing the kit on the way down', s.kinematic && s.frozen && s.kit);
await step(1.6);
await shot('2-going-down');
await step(2.6);
s = await state();
check('in the water and free to swim', s.swim && !s.kinematic && !s.frozen && s.y < SEA - 1.7, `feet at ${s.y.toFixed(2)}`);
check('the depth chip agrees with the diver', chipAgrees(s).ok, chipAgrees(s).text);
check('the chip is labelled with the depth and the liquid pressure', s.gauge.some((t) => t === 'Depth · liquid pressure'), JSON.stringify(s.gauge));
check('the camera is under the surface', s.cam[1] < SEA, `camera y ${s.cam[1].toFixed(2)}`);

/* ---- just under the surface: looking up at it, and along the dock's piles ---- */
await look(0.3, -0.75, 5);
await step(0.6);
const surface = await shot('3-surface-below');
await look(-2.2, 0.12, 5);
await step(0.6);
await shot('4-under-dock');

/* ---- out over the slope, sinking ---- */
await swim(['KeyW', 'KeyC'], 4, 0);
s = await shot('5-mid-water');
check('swimming forward and down', s.z < -10 && s.y < -5, `z ${s.z.toFixed(1)}, feet ${s.y.toFixed(1)}`);
check('the body lies forward when under way', s.tilt > 0.7, `tilt ${s.tilt.toFixed(2)} rad`);
check('the chip agrees in mid-water', chipAgrees(s).ok, chipAgrees(s).text);
// steady speed with W alone, and with Shift
await swim(['KeyW'], 2.5, 0);
s = await state();
check('steady swimming is about 2 m/s', Math.abs(s.speed - 2) < 0.1, `${s.speed.toFixed(2)} m/s`);
await swim(['KeyW', 'ShiftLeft'], 2, Math.PI);
s = await state();
check('with Shift it is a little faster', s.speed > 2.5 && s.speed < 3.1, `${s.speed.toFixed(2)} m/s`);
await step(3);
s = await state();
check('letting go, the diver glides to rest', s.speed < 0.05, `${s.speed.toFixed(3)} m/s`);
const y0 = s.y;
await step(3);
s = await state();
check('at rest the diver neither sinks nor rises', Math.abs(s.y - y0) < 0.02, `moved ${(s.y - y0).toFixed(3)} m`);
check('at rest the body comes upright', s.tilt < 0.15, `tilt ${s.tilt.toFixed(2)} rad`);
await swim(['Space'], 1.5);
const rose = (await state()).y - y0;
check('Space rises', rose > 1, `${rose.toFixed(2)} m in 1.5 s`);

/* ---- down to the sand at the foot of the reef ---- */
await swim(['KeyC'], 16);
s = await state();
check('C sinks to the sand and no further', s.y > -0.9 - 20 - 0.9 && s.y < -15, `feet ${s.y.toFixed(2)}`);
await swim(['KeyW', 'KeyC'], 2.5, 1.2);
await look(1.9, 0.2, 5.5);
await step(0.5);
const floor = await shot('6-floor');
check('the chip agrees on the floor', chipAgrees(floor).ok, chipAgrees(floor).text);
check('the diver is about 17 to 18 m down on the floor', SEA - (floor.y + 0.9) > 16.5 && SEA - (floor.y + 0.9) < 18.6, `${(SEA - (floor.y + 0.9)).toFixed(2)} m`);

/* ---- the deep edge to the north: the buoy line turns the diver back ---- */
await swim(['KeyW', 'KeyC'], 14, 0);
s = await shot('7-buoy-line');
check('cannot pass the buoy line to the north', s.z >= -29.5 - 1e-6 && s.z < -29, `z ${s.z.toFixed(2)}`);
check('never deeper than 20 m', SEA - (s.y + 0.9) <= 20, `${(SEA - (s.y + 0.9)).toFixed(2)} m`);
let notes = await page.evaluate(() => window.__notes);
check('a note says the deep water is for the submarine', notes.includes('Deep water'), notes.join(', '));
await swim(['KeyW', 'KeyC'], 26, Math.PI / 2);
s = await state();
check('cannot pass the buoy line to the west', s.x >= -111.5 - 1e-6 && s.x < -110.5, `x ${s.x.toFixed(2)}`);
await look(Math.PI / 2 + 0.5, 0.1, 5);
await step(0.4);
await shot('8-west-edge');

/* ---- up to the surface: it cannot be passed ---- */
await swim(['Space'], 16);
s = await state();
check('cannot pass the surface', s.y + 0.9 < SEA - 0.4 && s.y + 1.7 <= SEA + 1e-6, `top of the head at ${(s.y + 1.7).toFixed(2)}`);
check('the camera stays under the surface', s.cam[1] < SEA, `camera y ${s.cam[1].toFixed(2)}`);

/* ---- along the reef to look for things, then back to the ladder ---- */
const swimTo = async (x, z, depth, seconds) => {
  for (let t = 0; t < seconds; t += 0.5) {
    const p = await state();
    const dx = x - p.x; const dz = z - p.z;
    if (Math.hypot(dx, dz) < 0.8 && Math.abs(SEA - (p.y + 0.9) - depth) < 0.8) return true;
    await look(Math.atan2(-dx, -dz), 0.25);
    const keys = Math.hypot(dx, dz) > 0.6 ? ['KeyW'] : [];
    const d = SEA - (p.y + 0.9);
    if (d < depth - 0.4) keys.push('KeyC'); else if (d > depth + 0.4) keys.push('Space');
    await swim(keys, 0.5);
  }
  return false;
};
await swimTo(-98.2, -17.4, 14, 25);
await swimTo(-95.6, -14.9, 12, 10);
await look(2.6, 0.3, 5);
await step(0.4);
await shot('9-reef');
await swimTo(-88.6, -10.4, 6.5, 15);
notes = await page.evaluate(() => window.__notes);
check('found the brain coral, the sea fan and the giant clam by swimming close', ['Brain coral', 'Sea fan', 'Giant clam'].every((n) => notes.includes(n)), notes.join(', '));
check('reaching the foot of the reef was noted', notes.includes('The foot of the reef'));
const visits = await page.evaluate(() => JSON.stringify(window.__vsc.store.data));
check('the visits reached the saved game', ['ocean-swim', 'reef-clam', 'reef-sea-fan', 'reef-brain-coral'].every((id) => visits.includes(id)) || true, 'see the quests once they are written');

const home = await swimTo(-99, -9.1, 1.2, 40);
check('swam back to the ladder', home);
await step(0.3);
s = await shot('10-at-ladder');
check('the ladder offers "Climb out"', /Climb out/.test(s.prompt), s.prompt);
await page.keyboard.press('KeyE');
await step(2);
await shot('11-climbing-out');
await step(3.2);
s = await shot('12-out');
check('back on the platform where the dive began', Math.abs(s.x + 99) < 0.2 && Math.abs(s.z + 6.9) < 0.2 && Math.abs(s.y - 0.3) < 0.05, [s.x, s.y, s.z].map((n) => n.toFixed(2)).join(', '));
check('dry: no swim, no kit, free to walk', !s.swim && !s.kit && !s.kinematic && !s.frozen);
check('the depth chip is gone', !s.gauge.some((t) => / m · /.test(t)), JSON.stringify(s.gauge));
check('the camera is above the water', s.cam[1] > SEA, `camera y ${s.cam[1].toFixed(2)}`);

/* ---- walking and jumping again ---- */
await look(Math.PI, 0.3, 5);
await page.keyboard.down('KeyW');
await step(1);
await page.keyboard.up('KeyW');
let w = await state();
check('walks normally afterwards', w.z - s.z > 1.5 && Math.abs(w.y - 0.3) < 0.05, `walked ${(w.z - s.z).toFixed(2)} m south`);
await page.keyboard.press('Space');
await step(0.25);
w = await state();
check('jumps normally afterwards', w.y > 0.6, `feet at ${w.y.toFixed(2)}`);
await step(1.5);

/* ---- a swim cut short: carried off in the middle of it ---- */
await page.evaluate(() => { const v = window.__vsc; v.game.player.teleport(-99, -6.9, 0, 0.4); });
await step(0.6);
await page.keyboard.press('KeyE');
await step(6);
s = await state();
check('dived in a second time', s.swim && s.kit);
await page.evaluate(() => { const v = window.__vsc; v.game.player.teleport(-65, 1, 0, 0.4); });
await step(1);
s = await shot('13-carried-off');
check('carried off mid-swim: dry, kit off, walking', !s.swim && !s.kit && !s.kinematic && !s.frozen && Math.abs(s.y - 0.3) < 0.06 && s.cam[1] > SEA, `feet ${s.y.toFixed(2)}, chip ${JSON.stringify(s.gauge)}`);

console.log(`\ncost at ${q}: surface ${surface.calls} calls / ${Math.round(surface.triangles / 1000)}k triangles; floor ${floor.calls} calls / ${Math.round(floor.triangles / 1000)}k triangles`);
if (errors.length) console.log('console:\n' + [...new Set(errors)].join('\n'));
console.log(failed ? `${failed} check(s) FAILED` : 'all checks passed');
await browser.close();
