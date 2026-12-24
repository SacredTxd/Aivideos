// Visits every station and every mini-game and checks that each one opens, at one size and quality:
//   node dev/tour.mjs [outDir] [q] [WxH] [part/of] [only]
// Each is walked up to, opened and photographed at the ring and in its "Try it" step. For each one it prints draw calls
// and triangles, and it lists what is wrong: an exhibit whose station or game does not open, tags or signs of the
// interface that are off the screen or over one another, a scene over the limits (section 11 of the brief), errors.
// part/of runs a share of the list, so that three can run side by side: 1/3, 2/3, 3/3. `only` is a hall or an id, or several with commas.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const [out = 'shots/tour', q = 'medium', size = '1280x720', part = '1/1', only = ''] = process.argv.slice(2);
const [W, H] = size.split('x').map(Number);
const [nth, of] = part.split('/').map(Number);
const LIMIT = { calls: 150, triangles: q === 'low' ? 200_000 : 500_000 };
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const phone = Math.min(W, H) < 600;
const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: phone, isMobile: phone });
const page = await context.newPage();
const errors = [];
let now = 'start';
page.on('pageerror', (e) => errors.push(`${now}: ${String(e).slice(0, 300)}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`${now}: ${m.text().slice(0, 300)}`); });
// the dev server is shared: a stand-in for Vite's client keeps saves from reloading this page mid-run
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
const paint = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
const cost = () => page.evaluate(() => { const i = window.__vsc.game.d.engine.info(); return { calls: i.calls, triangles: i.triangles }; });
const over = (c) => c.calls >= LIMIT.calls || c.triangles >= LIMIT.triangles;
const say = (c) => `${String(c.calls).padStart(3)} calls ${String(Math.round(c.triangles / 1000)).padStart(3)}k`;

/** Tags over the scene that leave the screen or cover one another, in the step on screen now. */
const tags = () => page.evaluate(() => {
  const list = [...document.querySelectorAll('.st-tag, .mg-tag')].filter((e) => !e.hidden && e.getBoundingClientRect().width > 0).map((e) => ({ s: e.textContent.trim().slice(0, 40), r: e.getBoundingClientRect() }));
  const out = [];
  for (const { s, r } of list) if (r.left < -4 || r.right > innerWidth + 4 || r.top < -4) out.push(`tag off the screen: "${s}"`);
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i].r, b = list[j].r;
    const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (w > 6 && h > 6) out.push(`tags cover each other: "${list[i].s}" and "${list[j].s}"`);
  }
  return out;
});

const all = await page.evaluate(() => {
  const v = window.__vsc;
  return [
    ...v.stations.map((s) => ({ id: s.id, hall: s.hall, kind: 'station', night: s.hours === 'night', needs: null })),
    ...v.hall.minigames.map((m) => ({ id: m.id, hall: '', kind: 'game', night: false })),
  ];
});
/** where the student stands beside a game's post, east and south of it, in metres: always on open ground */
const BESIDE = { 'quick-catch': [-1.2, 0] };
const mine = all.filter((x) => !only || only.split(',').some((o) => x.id === o || x.hall === o || x.id.startsWith(`${o}-`))).filter((_, i) => i % of === nth - 1);
const faults = [];
let worst = { calls: 0, triangles: 0, at: '' };
const note = (id, c) => {
  if (c.calls > worst.calls) worst = { ...worst, calls: c.calls, at: id };
  worst.triangles = Math.max(worst.triangles, c.triangles);
  if (over(c)) faults.push(`${id}: over the limits, ${say(c)}`);
};
for (const x of mine) {
  now = x.id;
  // a station that opens at night is visited at 9 pm, everything else at 10 am
  await page.evaluate((night) => { window.__vsc.game.clock.minutes = night ? 21 * 60 : 10 * 60; }, x.night);
  if (x.kind === 'station') {
    await page.evaluate((id) => {
      const v = window.__vsc;
      const s = v.stations.find((s) => s.id === id);
      const shot = v.hall.shots[id];
      const [px, py, pz] = s.position;
      const dx = shot.position.x - shot.target.x, dz = shot.position.z - shot.target.z, d = Math.hypot(dx, dz) || 1;
      v.game.player.teleport(px + (dx / d) * 0.6, pz + (dz / d) * 0.6, Math.atan2(-dx, -dz), py);
    }, x.id);
    await run(1.5);
    await paint();
    const near = await cost();
    await page.screenshot({ path: `${out}/${x.id}-0.png` });
    await page.evaluate((id) => window.__vsc.game.beginStation(id), x.id);
    await run(2);
    const opened = await page.evaluate(() => window.__vsc.game.run?.phase ?? null);
    if (!opened) { faults.push(`${x.id}: does not open`); continue; }
    await page.evaluate(() => window.__vsc.game.stationNext());
    await run(1.2);
    await paint();
    const trying = await cost();
    const state = await page.evaluate(() => { const r = window.__vsc.game.run; return { phase: r?.phase, sim: !!r?.sim, solved: !!r?.sim?.solved }; });
    if (state.phase !== 'try' || !state.sim) faults.push(`${x.id}: no experiment (step ${state.phase})`);
    if (state.solved) faults.push(`${x.id}: solved before anything is done`);
    for (const f of await tags()) faults.push(`${x.id}: ${f}`);
    await page.screenshot({ path: `${out}/${x.id}-1.png` });
    note(x.id, near);
    note(x.id, trying);
    console.log(`${x.id.padEnd(28)} ring ${say(near)}   try ${say(trying)}`);
    await page.evaluate(() => window.__vsc.game.leaveStation());
    await run(0.3);
  } else {
    await page.evaluate(([id, side]) => {
      const v = window.__vsc;
      // the station each game asks for counts as done
      for (const s of v.stations) v.store.data.stamps[s.id] ??= { firstTry: 0 };
      const m = v.hall.minigames.find((g) => g.id === id);
      const [dx, dz] = side;
      v.game.player.teleport(m.position.x + dx, m.position.z + dz, 0);
      v.game.beginMini(id);
    }, [x.id, BESIDE[x.id] ?? [1.1, 0.6]]);
    await run(2);
    const page2 = await page.evaluate(() => (window.__vsc.game.mini ? null : document.querySelector('[data-panel=page]')?.getAttribute('aria-label') ?? 'none'));
    if (page2 === 'none') { faults.push(`${x.id}: does not open`); continue; }
    if (!page2) { await page.evaluate(() => window.__vsc.game.miniStart('hand')); await run(1.5); }
    await paint();
    const playing = await cost();
    for (const f of await tags()) faults.push(`${x.id}: ${f}`);
    await page.screenshot({ path: `${out}/game-${x.id}.png` });
    if (!page2) note(x.id, playing);
    console.log(`${x.id.padEnd(28)} ${page2 ? `page ${page2}` : `play ${say(playing)}`}`);
    if (page2) await page.keyboard.press('Escape');
    else await page.evaluate(() => window.__vsc.game.leaveMini());
    await run(0.3);
  }
}
console.log(`${mine.length} visited; most ${worst.calls} calls (${worst.at}), ${Math.round(worst.triangles / 1000)}k triangles`);
if (faults.length) console.log(`FAULTS\n${faults.join('\n')}`);
if (errors.length) console.log(`ERRORS\n${[...new Set(errors)].join('\n')}`);
await browser.close();
