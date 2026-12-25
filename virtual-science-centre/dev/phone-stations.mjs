// Every station on a phone held upright: opens each one, starts it, and checks that the panel leaves the exhibit room and
// that whatever the student has to take hold of is not behind the panel or the title. Saves a picture of each, and one
// after every control has been pressed once.
//   node dev/phone-stations.mjs [baseUrl] [outDir] [WxH] [part/parts] [station ids, comma-separated]
// part/parts: 1/2 and 2/2 in two processes take half the time. Prints one line a station: the panel's share of the
// height, the free strip, how many of the things to take hold of are in the clear, and which are not.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const [base = 'http://127.0.0.1:5173/', out = 'shots/phone/stations', size = '411x736', part = '1/1', only = ''] = process.argv.slice(2);
const [W, H] = size.split('x').map(Number);
const [mine, parts] = part.split('/').map(Number);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
const page = await context.newPage();
page.on('pageerror', (e) => console.log('ERROR', String(e).slice(0, 300)));
// the dev server is shared: a stand-in for Vite's client keeps other builders' saves from reloading this page mid-run
const CLIENT = `export const createHotContext = () => ({ accept(){}, acceptExports(){}, dispose(){}, prune(){}, invalidate(){}, on(){}, off(){}, send(){}, data: {} });
const sheets = new Map();
export function updateStyle(id, css) { let s = sheets.get(id); if (!s) { s = document.createElement('style'); document.head.appendChild(s); sheets.set(id, s); } s.textContent = css; }
export function removeStyle(id) { const s = sheets.get(id); if (s) { s.remove(); sheets.delete(id); } }
export const injectQuery = (url) => url;
export class ErrorOverlay {}`;
await page.route('**/@vite/client', (r) => r.fulfill({ contentType: 'application/javascript', body: CLIENT }));
// a file changed since the server started is served under a new address: the one the page itself loaded is wanted below
await page.addInitScript(() => performance.setResourceTimingBufferSize(9000));
await page.goto(`${base}?fresh=1&skip=1&manual=1&q=low`);
await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 240000 });
const ids = await page.evaluate(async () => {
  // remember the hands of the experiment that is running, to ask them what can be taken hold of
  const file = performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes('/src/stations/hands.ts')) ?? '/src/stations/hands.ts';
  const { Hands } = await import(file);
  const code = await (await fetch(file)).text();
  window.__three = await import(code.match(/from "([^"]*three[^"]*)"/)[1]);
  const start = Hands.prototype.start;
  Hands.prototype.start = function () {
    window.__hands = this;
    return start.call(this);
  };
  return window.__vsc.stations.map((s) => s.id);
});
const paint = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));

/** Runs in the page: the panel, the free strip, and where the handles and the tags are. */
const measure = () =>
  page.evaluate(() => {
    const v = window.__vsc;
    const box = (sel) => document.querySelector(sel)?.getBoundingClientRect();
    const cap = box('.st-cap');
    const dock = box('.st-dock');
    const [top, bottom] = [cap?.bottom ?? 0, dock?.top ?? innerHeight];
    const hidden = [];
    let n = 0;
    const seen = (o) => {
      for (let p = o; p; p = p.parent) if (!p.visible) return false;
      return true;
    };
    for (const [i, h] of (window.__hands?.handles ?? []).entries()) {
      if ((h.enabled && !h.enabled()) || !seen(h.object)) continue;
      const at = v.screenOf(h.object);
      n++;
      if (at.y < top || at.y > bottom || at.x < 0 || at.x > innerWidth) hidden.push(`${h.object.name || 'handle ' + i} (${Math.round(at.x)}, ${Math.round(at.y)})`);
    }
    const ctl = [...document.querySelectorAll('.st-dock .vsc-btn')].map((b) => [b, b.getBoundingClientRect()]);
    // does something stand between the camera and the exhibit (a ceiling, a beam, a roof)?
    let blocked = '';
    const T = window.__three;
    const shot = v.game.run?.sim?.shot;
    if (T && shot) {
      const cam = v.game.camera;
      const from = cam.getWorldPosition(new T.Vector3());
      const way = shot.target.clone().sub(from);
      const far = way.length();
      const rc = new T.Raycaster(from, way.normalize(), 0.1, far * 0.55);
      rc.camera = cam;
      let root = v.hall.object ?? null;
      for (let p = window.__hands?.layer ?? null; p; p = p.parent) root = p;
      const hit = root && rc.intersectObject(root, true).find((h) => seen(h.object) && h.object.isMesh && !h.object.isSkinnedMesh);
      if (hit) blocked = `${hit.object.name || hit.object.parent?.name || 'a mesh'} at ${hit.distance.toFixed(1)} of ${far.toFixed(1)} m`;
    }
    const small = ctl.filter(([, r]) => r.width < 43.5 || r.height < 43.5).map(([b]) => b.textContent);
    const cut = [...document.querySelectorAll('.st-dock .vsc-btn span, .st-tile-value, .st-hint')].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map((e) => e.textContent.slice(0, 30));
    // in a row that slides sideways most of the buttons may be out of sight: how many are to be seen is told instead
    const row = document.querySelector('.is-sliding .st-ctls')?.getBoundingClientRect();
    const over = ctl.filter(([b, r]) => !(row && b.matches('.st-ctl')) && (r.right > dock.right + 1 || r.left < dock.left - 1)).map(([b]) => b.textContent);
    const inRow = row && ctl.filter(([b]) => b.matches('.st-ctl')).map(([b, r]) => ({ on: !b.disabled, seen: Math.min(r.right, row.right) - Math.max(r.left, row.left) > 0.7 * r.width }));
    const slides = inRow ? `${inRow.filter((b) => b.seen).length}/${inRow.length} buttons in view${inRow.some((b) => b.on) && !inRow.some((b) => b.on && b.seen) ? ', NONE of them can be pressed' : ''}` : '';
    return { share: Math.round((100 * (dock?.height ?? 0)) / innerHeight), free: Math.round(bottom - top), zoom: v.game.camera.zoom, blocked, n, hidden, small, cut, over, slides, hint: !!document.querySelector('.st-hint')?.getClientRects().length };
  });

const list = ids.filter((_, i) => i % parts === mine - 1).filter((id) => !only || only.split(',').includes(id));
for (const id of list) {
  const ok = await page.evaluate((id) => {
    const v = window.__vsc;
    const s = v.stations.find((x) => x.id === id);
    const shot = v.hall.shots[id];
    if (!s || !shot) return false;
    window.__hands = null;
    v.game.clock.minutes = (s.hours === 'night' ? 20.5 : 10) * 60;
    const [x, y, z] = s.position;
    const dx = shot.position.x - shot.target.x;
    const dz = shot.position.z - shot.target.z;
    const d = Math.hypot(dx, dz) || 1;
    v.game.player.teleport(x + (dx / d) * 2.2, z + (dz / d) * 2.2, Math.atan2(-dx, -dz), y);
    v.step(0.4);
    v.game.beginStation(id);
    v.step(0.4);
    v.game.stationNext();
    v.step(1.5);
    return v.game.run?.phase === 'try';
  }, id);
  if (!ok) {
    console.log(`${id}: could not be started`);
    continue;
  }
  const lines = [];
  for (const [n, when] of ['start', 'after'].entries()) {
    if (n) {
      await page.evaluate(() => {
        const v = window.__vsc;
        for (const c of [...(v.game.run?.sim?.controls() ?? [])].slice(0, 8)) {
          const live = v.game.run?.sim?.controls().find((x) => x.id === c.id);
          if (live && !live.disabled) live.run();
          v.step(0.7);
        }
        v.step(1);
      });
    }
    await paint();
    await paint();
    const m = await measure();
    await page.screenshot({ path: `${out}/${id}-${n ? 'b' : 'a'}.jpg`, type: 'jpeg', quality: 80 });
    lines.push(`${when}: panel ${m.share}%, free ${m.free} px, ${m.n - m.hidden.length}/${m.n} in the clear${m.zoom < 0.995 ? `, shrunk to ${m.zoom.toFixed(2)}` : ''}${m.blocked ? `, BEHIND ${m.blocked}` : ''}${m.slides ? `, ${m.slides}` : ''}${m.hint ? '' : ', no hint'}${m.hidden.length ? ', NOT ' + m.hidden.join(' ') : ''}${m.small.length ? ', SMALL ' + m.small.join('|') : ''}${m.cut.length ? ', CUT ' + m.cut.join('|') : ''}${m.over.length ? ', OVER ' + m.over.join('|') : ''}`);
  }
  console.log(`${id}\n  ${lines.join('\n  ')}`);
  await page.evaluate(() => {
    window.__vsc.game.leaveStation();
    window.__vsc.step(0.3);
  });
}
await browser.close();
