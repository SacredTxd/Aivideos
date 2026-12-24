// What a frame costs and what it is spent on: node dev/frame-cost.mjs [q] [top] ["name,x,z,yaw" ...]
// For each place it prints the frame's draw calls and triangles (as the game counts them), then how they split
// between the main picture and the sun's shadow map, by part of the world, and the heaviest meshes.
// With no places given it goes round the forecourt, the promenade, every opening, the concourse, the avenue and each new ground.
// The page ignores hot reloads, so other people's saves do not restart a run.
import { chromium } from 'playwright';

const q = process.argv[2] ?? 'high';
const top = +(process.argv[3] ?? 0);
const N = Math.PI, E = Math.PI / 2, W = -Math.PI / 2, S = 0;
const given = process.argv.slice(4).map((s) => { const [name, x, z, yaw] = s.split(','); return [name, +x, +z, +yaw]; });
const views = given.length ? given : [
  ['forecourt, south', 0, -11.5, S], ['forecourt, north', 0, -6, N],
  ['promenade east end, east', 34, 1, E], ['promenade east end, west', 34, 1, W],
  ['promenade west end, west', -34, 1, W], ['promenade west end, east', -34, 1, E],
  ['south opening, south', 0, 31, S], ['south opening, north', 0, 31, N],
  ['NW opening, north', -23.65, -16, N], ['NW opening, south', -23.65, -23, S],
  ['NE opening, north', 23.65, -16, N], ['NE opening, south', 23.65, -23, S],
  ['concourse west, east', -52, -35.5, E], ['concourse west, west', -45, -35.5, W],
  ['concourse middle, east', 0, -35.5, E], ['concourse middle, west', 0, -35.5, W],
  ['concourse middle, north', 26, -34, N], ['concourse east, west', 108, -35.5, W],
  ['avenue foot, north', 26, -45, N], ['avenue head, south', 26, -102, S],
  ['body, south', -37, -75, S], ['body, north', -37, -45, N],
  ['chem, south', 3, -75, S], ['light, south', 49, -75, S], ['power, south', 91.5, -75, S],
  ['fair, south', 26, -150, S], ['fair, north', 26, -112, N],
  ['mangrove, east', -90, -60, E], ['mangrove, west', -62, -35.5, W],
];
const CLIENT = `export const createHotContext = () => ({ accept(){}, acceptExports(){}, dispose(){}, prune(){}, invalidate(){}, on(){}, off(){}, send(){}, data: {} });
const sheets = new Map();
export function updateStyle(id, css) { let s = sheets.get(id); if (!s) { s = document.createElement('style'); document.head.appendChild(s); sheets.set(id, s); } s.textContent = css; }
export function removeStyle(id) { const s = sheets.get(id); if (s) { s.remove(); sheets.delete(id); } }
export const injectQuery = (url) => url;
export class ErrorOverlay {}`;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.route('**/@vite/client', (r) => r.fulfill({ contentType: 'application/javascript', body: CLIENT }));
await page.goto(`${process.env.BASE ?? 'http://127.0.0.1:5173/'}?fresh=1&skip=1&manual=1&q=${q}${process.env.MORE ?? ''}`);
await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 180000 });
// count every mesh as it is drawn, in the picture and in the shadow map
await page.evaluate(() => {
  const w = window;
  w.__cost = { main: new Map(), shadow: new Map() };
  const tris = (o) => {
    const g = o.geometry;
    if (!g) return 0;
    // a tiled mesh (src/world/tiles.ts): only the tiles sent this time
    if (o.isBatchedMesh) { let n = 0; for (let i = 0; i < o._multiDrawCount; i++) n += o._multiDrawCounts[i]; return n / 3; }
    const n = g.index ? g.index.count : g.attributes.position?.count ?? 0;
    const drawn = Math.min(n, Number.isFinite(g.drawRange.count) ? g.drawRange.count : n);
    return (drawn / 3) * (o.isInstancedMesh ? o.count : 1);
  };
  const path = (o) => {
    const names = [];
    for (let p = o; p && p.parent; p = p.parent) if (p.name) names.unshift(p.name);
    // a mesh with no name of its own is told apart by its material and its size
    if (!o.name) names.push(`[${o.material?.name || o.material?.type || o.type} ${Math.round(tris(o))}]`);
    return names.join(' > ') || o.type;
  };
  const hook = (o) => {
    if (o.__counted) return;
    o.__counted = true;
    const add = (map) => { const k = path(o); const e = map.get(k) ?? { calls: 0, tris: 0 }; e.calls++; e.tris += tris(o); map.set(k, e); };
    const before = o.onBeforeRender;
    // (a tiled mesh picks its tiles in these calls, and for the shadow by way of the first)
    let shade = false;
    o.onBeforeRender = function (...a) { before.apply(this, a); if (!shade) add(w.__cost.main); };
    const shadow = o.onBeforeShadow;
    o.onBeforeShadow = function (...a) { shade = true; shadow.apply(this, a); shade = false; add(w.__cost.shadow); };
  };
  w.__hookAll = () => w.__vsc.hall.scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) hook(o); });
});
const k = (n) => `${Math.round(n / 1000)}k`.padStart(5);
for (const [name, x, z, yaw] of views) {
  await page.evaluate(([x, z, yaw]) => { const v = window.__vsc; v.game.player.teleport(x, z, yaw, 0); for (let i = 0; i < 40; i++) v.step(0.05); window.__hookAll(); window.__cost.main.clear(); window.__cost.shadow.clear(); v.step(0.016); }, [x, z, yaw]);
  const r = await page.evaluate(() => {
    const v = window.__vsc;
    const list = (m) => [...m.entries()].map(([name, e]) => ({ name, ...e }));
    return { info: v.game.d.engine.info(), zone: v.hall.current?.id ?? 'campus', shells: v.hall.zones.filter((z) => z.shell.visible).map((z) => z.id).join(' '), interiors: v.hall.zones.filter((z) => z.interior.visible).map((z) => z.id).join(' '), main: list(window.__cost.main), shadow: list(window.__cost.shadow) };
  });
  const sum = (l) => l.reduce((a, e) => ({ calls: a.calls + e.calls, tris: a.tris + e.tris }), { calls: 0, tris: 0 });
  const m = sum(r.main), s = sum(r.shadow);
  const over = r.info.calls >= 150 || r.info.triangles >= (q === 'low' ? 200000 : 500000) ? '  OVER' : '';
  console.log(`${String(name).padEnd(26)} ${String(r.info.calls).padStart(4)} calls ${k(r.info.triangles)} tris${over} | picture ${String(m.calls).padStart(3)}/${k(m.tris)} shadow ${String(s.calls).padStart(3)}/${k(s.tris)} | in ${r.zone}; shells: ${r.shells || '-'}; interiors: ${r.interiors || '-'}`);
  if (top) {
    const groups = new Map();
    for (const [kind, l] of [['picture', r.main], ['shadow', r.shadow]]) for (const e of l) { const g = e.name.split(' > ')[0]; const t = groups.get(g) ?? { pc: 0, pt: 0, sc: 0, st: 0 }; if (kind === 'picture') { t.pc += e.calls; t.pt += e.tris; } else { t.sc += e.calls; t.st += e.tris; } groups.set(g, t); }
    console.log('    by part: ' + [...groups.entries()].sort((a, b) => b[1].pt + b[1].st - a[1].pt - a[1].st).map(([g, t]) => `${g} ${t.pc}+${t.sc} calls ${k(t.pt).trim()}+${k(t.st).trim()}`).join('; '));
    const both = new Map();
    for (const e of r.main) both.set(e.name, { p: e.tris, s: 0 });
    for (const e of r.shadow) both.set(e.name, { p: both.get(e.name)?.p ?? 0, s: e.tris });
    for (const [n, e] of [...both.entries()].sort((a, b) => b[1].p + b[1].s - a[1].p - a[1].s).slice(0, top)) console.log(`    ${k(e.p)} picture ${k(e.s)} shadow  ${n}`);
  }
}
if (errors.length) console.log('errors:\n' + [...new Set(errors)].slice(0, 6).join('\n'));
await browser.close();
