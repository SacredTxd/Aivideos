// Checks every word that is painted on a board, sign, label or screen in the museum: it catches the 2D canvases while
// they are painted, walks through the museum, opens every station and works its controls, and lists each text that
//   cut      passes the edge of its board (or of the canvas) by more than half a pixel
//   away     is not on this part of the board at all, or whole on another part (no fault on a wall painted in parts)
//   squeezed is pressed together by the width it was given (below 97% of its own width)
//   overlap  runs into another text on the same board
//   box      starts inside a panel or a button and runs out over its edge
//   covered  has been painted over in part (look at these: a curve on a chart is no fault)
// Run it with a dev server up:
//   node dev/board-text-check.mjs [outDir] [part/of] [only]
// part/of runs a share of the stations, so that three can run side by side: 1/3, 2/3, 3/3. `only` is a hall or a station
// id, or several with commas; `none` stops after the walk. outDir gets a picture of each board with a fault. Set BASE for
// another server, and SHOW="some words" to save the boards that hold these words as well (several with |).
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const [out = 'shots/board-text', part = '1/1', only = ''] = process.argv.slice(2);
const [nth, of] = part.split('/').map(Number);
mkdirSync(out, { recursive: true });

/** Runs in the page before anything else: wraps the drawing calls of every 2D canvas. */
function watch(show) {
  const faults = new Map();
  const seen = new Set();
  const boards = new Map();
  const canvases = new Map();
  const say = { now: 'load', texts: 0, whole: new Set() };
  window.__texts = { faults, boards, say };
  const proto = CanvasRenderingContext2D.prototype;
  const own = {};
  for (const k of ['save', 'restore', 'reset', 'beginPath', 'rect', 'roundRect', 'moveTo', 'lineTo', 'arc', 'ellipse', 'arcTo', 'quadraticCurveTo', 'bezierCurveTo', 'clip', 'fill', 'stroke', 'fillRect', 'strokeRect', 'clearRect', 'drawImage', 'putImageData', 'fillText', 'strokeText', 'measureText']) own[k] = proto[k];
  const states = new WeakMap();
  const state = (c) => {
    let s = states.get(c);
    if (!s) states.set(c, (s = { stack: [], clip: null, path: null, live: [], boxes: [] }));
    return s;
  };
  const NONE = { l: Infinity, t: Infinity, r: -Infinity, b: -Infinity };
  const cover = (a, p) => ({ l: Math.min(a.l, p.x), t: Math.min(a.t, p.y), r: Math.max(a.r, p.x), b: Math.max(a.b, p.y) });
  const meet = (a, b) => ({ l: Math.max(a.l, b.l), t: Math.max(a.t, b.t), r: Math.min(a.r, b.r), b: Math.min(a.b, b.b) });
  const size = (a) => Math.max(0, a.r - a.l) * Math.max(0, a.b - a.t);
  const quad = (c, x, y, w, h) => {
    const m = c.getTransform();
    return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([px, py]) => new DOMPoint(m.a * px + m.c * py + m.e, m.b * px + m.d * py + m.f));
  };
  const around = (points) => points.reduce(cover, NONE);
  const whole = (c) => ({ l: 0, t: 0, r: c.canvas.width, b: c.canvas.height });
  /** the part that two four-cornered shapes share, as an area */
  const shared = (p, q) => {
    let poly = p.map((v) => [v.x, v.y]);
    const turn = Math.sign((q[1].x - q[0].x) * (q[2].y - q[0].y) - (q[1].y - q[0].y) * (q[2].x - q[0].x)) || 1;
    for (let i = 0; i < 4 && poly.length; i++) {
      const [a, b] = [q[i], q[(i + 1) % 4]];
      const side = (v) => turn * ((b.x - a.x) * (v[1] - a.y) - (b.y - a.y) * (v[0] - a.x));
      const next = [];
      poly.forEach((v, k) => {
        const w = poly[(k + 1) % poly.length];
        const [sv, sw] = [side(v), side(w)];
        if (sv >= 0) next.push(v);
        if (sv * sw < 0) next.push([v[0] + ((w[0] - v[0]) * sv) / (sv - sw), v[1] + ((w[1] - v[1]) * sv) / (sv - sw)]);
      });
      poly = next;
    }
    return Math.abs(poly.reduce((s, v, k) => { const w = poly[(k + 1) % poly.length]; return s + v[0] * w[1] - w[0] * v[1]; }, 0)) / 2;
  };
  const area = (p) => shared(p, p);
  const where = () => (new Error().stack ?? '').split('\n').slice(3).map((l) => l.match(/\/src\/([^?:)]+)[^:]*:(\d+)/)).filter(Boolean).slice(0, 3).map((m) => `${m[1]}:${m[2]}`).join(' < ');
  const picture = (c, box) => {
    const [l, t] = [Math.max(0, Math.floor(box.l) - 6), Math.max(0, Math.floor(box.t) - 6)];
    const [w, h] = [Math.min(c.canvas.width, Math.ceil(box.r) + 6) - l, Math.min(c.canvas.height, Math.ceil(box.b) + 6) - t];
    if (w < 2 || h < 2) return null;
    const p = document.createElement('canvas');
    const small = Math.min(1, 1200 / Math.max(w, h));
    [p.width, p.height] = [Math.ceil(w * small), Math.ceil(h * small)];
    own.drawImage.call(p.getContext('2d'), c.canvas, l, t, w, h, 0, 0, p.width, p.height);
    return p.toDataURL('image/png');
  };
  /** a picture of each board that has something to show, sent to the disk at once so that the page does not fill up */
  const keep = (c, box) => {
    if (!canvases.has(c.canvas)) canvases.set(c.canvas, canvases.size);
    const id = `${canvases.get(c.canvas)}-${Math.round(box.l)}-${Math.round(box.t)}`;
    if (!boards.has(id)) {
      boards.set(id, true);
      window.__saveBoard(id, picture(c, box));
    }
    return id;
  };
  const fault = (c, kind, { text, from, edge }, by) => {
    const key = `${kind}|${text}|${from}`;
    const old = faults.get(key);
    if (old) return void (old.by = Math.max(old.by, by));
    faults.set(key, { kind, text, by, from, at: say.now, board: keep(c, edge) });
  };
  const clear = (paint) => typeof paint === 'string' && /^rgba\(.*, ?0?\.?\d*\)$/.test(paint) && parseFloat(paint.split(',')[3]) < 0.6;
  /** something has been painted over this part of the canvas */
  const painted = (c, box, rubs = true, solid = true) => {
    const s = state(c);
    box = meet(box, s.clip ?? whole(c));
    if (!size(box)) return;
    if (rubs) {
      s.live = s.live.filter((t) => {
        // what is off the board cannot be painted over: only what is seen of the text counts
        const eye = meet(t.box, t.edge);
        const part = size(eye) ? size(meet(eye, box)) / size(eye) : size(meet(t.edge, box)) / size(t.edge);
        if (part > 0.12) t.covered = Math.max(t.covered, part);
        return part <= 0.85;
      });
      s.boxes = s.boxes.filter((b) => size(meet(b, box)) < 0.98 * size(b));
    }
    if (solid) s.boxes.push(box);
    if (s.boxes.length > 400) s.boxes.splice(0, 200);
  };
  const wrap = (k, after) => {
    proto[k] = function (...a) {
      const r = own[k].apply(this, a);
      after(this, a);
      return r;
    };
  };
  wrap('save', (c) => { const s = state(c); s.stack.push(s.clip); });
  wrap('restore', (c) => { const s = state(c); if (s.stack.length) s.clip = s.stack.pop(); });
  wrap('reset', (c) => states.delete(c));
  wrap('beginPath', (c) => { const s = state(c); s.path = null; s.shape = null; });
  const add = (c, x, y, w = 0, h = 0, shape = false) => { const s = state(c); const q = quad(c, x, y, w, h); s.shape = !s.path && shape; s.path = q.reduce(cover, s.path ?? NONE); };
  wrap('rect', (c, a) => add(c, ...a.slice(0, 4), true));
  wrap('roundRect', (c, a) => add(c, ...a.slice(0, 4), true));
  wrap('moveTo', (c, a) => add(c, ...a));
  wrap('lineTo', (c, a) => add(c, ...a));
  wrap('arc', (c, [x, y, r]) => add(c, x - r, y - r, 2 * r, 2 * r));
  wrap('ellipse', (c, [x, y, rx, ry]) => add(c, x - rx, y - ry, 2 * rx, 2 * ry));
  wrap('arcTo', (c, [x1, y1, x2, y2]) => { add(c, x1, y1); add(c, x2, y2); });
  wrap('quadraticCurveTo', (c, a) => add(c, a[2], a[3]));
  wrap('bezierCurveTo', (c, a) => add(c, a[4], a[5]));
  wrap('clip', (c) => { const s = state(c); if (s.path) s.clip = meet(s.clip ?? whole(c), s.path); });
  wrap('fill', (c) => { const s = state(c); if (s.path && c.globalAlpha > 0.6 && !clear(c.fillStyle)) painted(c, s.path, !!s.shape, !!s.shape); });
  wrap('stroke', (c) => { const s = state(c); if (s.path && s.shape) painted(c, s.path, false); });
  wrap('fillRect', (c, a) => { if (c.globalAlpha > 0.6 && !clear(c.fillStyle)) painted(c, around(quad(c, ...a))); });
  wrap('strokeRect', (c, a) => painted(c, around(quad(c, ...a)), false));
  wrap('clearRect', (c, a) => painted(c, around(quad(c, ...a)), true, false));
  wrap('drawImage', (c, a) => painted(c, around(a.length > 5 ? quad(c, a[5], a[6], a[7], a[8]) : quad(c, a[1], a[2], a[3] ?? a[0].width, a[4] ?? a[0].height)), true, false));
  for (const side of ['width', 'height']) {
    const d = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, side);
    Object.defineProperty(HTMLCanvasElement.prototype, side, { ...d, set(v) { d.set.call(this, v); const c = this.__c2d; if (c) states.delete(c); } });
  }
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...o) {
    const c = get.call(this, kind, ...o);
    if (kind === '2d' && c) this.__c2d = c;
    return c;
  };

  const text = (c, [value, x, y, most]) => {
    const s = String(value);
    if (!s.trim()) return;
    say.texts++;
    const m = own.measureText.call(c, s);
    const press = most !== undefined && m.width > most ? most / m.width : 1;
    const q = quad(c, x - m.actualBoundingBoxLeft * press, y - m.actualBoundingBoxAscent, (m.actualBoundingBoxLeft + m.actualBoundingBoxRight) * press, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent);
    const box = around(q);
    const st = state(c);
    const key = `${s}|${c.font}|${Math.round(box.l)}|${Math.round(box.t)}|${c.canvas.width}`;
    const first = !seen.has(key);
    const edge = st.clip ?? whole(c);
    const one = { key, first, text: s, q, box, edge, press, covered: 0, from: first ? where() : '', off: 0 };
    if (first) {
      // the smallest panel that the middle of the text stands on
      const [mx, my] = [(box.l + box.r) / 2, (box.t + box.b) / 2];
      const on = st.boxes.filter((b) => b.l < mx && b.r > mx && b.t < my && b.b > my && b.b - b.t > 0.8 * (box.b - box.t) && b.r - b.l > 0.5 * (box.r - box.l)).sort((a, b) => size(a) - size(b))[0];
      if (on) one.off = Math.max(on.l - box.l, box.r - on.r, on.t - box.t, box.b - on.b);
    }
    // the same words in the same place: an outline under its letters, or a board that is painted again
    st.live = st.live.filter((o) => !(o.text === s && Math.abs(o.box.l - box.l) < 6 && Math.abs(o.box.t - box.t) < 6));
    st.live.push(one);
    if (!waiting.size) queueMicrotask(look);
    waiting.add(c);
  };
  /** Judge what now stands on the boards that were painted. A try that was wiped again (to find a size that fits) is gone by then. */
  const waiting = new Set();
  const look = () => {
    for (const c of waiting) {
      const st = state(c);
      for (const t of st.live) {
        if (!t.first) continue;
        t.first = false;
        if (seen.has(t.key)) continue;
        seen.add(t.key);
        const by = Math.max(t.edge.l - t.box.l, t.box.r - t.edge.r, t.edge.t - t.box.t, t.box.b - t.edge.b);
        const part = size(meet(t.box, t.edge)) / Math.max(1, size(t.box));
        if (by > 0.5) fault(c, part < 0.02 ? 'away' : 'cut', t, Math.round(by * 10) / 10);
        else say.whole.add(`${t.text}|${t.from}`);
        if (t.press < 0.97) fault(c, 'squeezed', t, Math.round((1 - t.press) * 100));
        if (t.off > 1.5) fault(c, 'box', t, Math.round(t.off));
        if (t.covered) fault(c, 'covered', t, Math.round(t.covered * 100));
        if (show && new RegExp(show, 'i').test(t.text)) fault(c, 'shown', t, 0);
        for (const o of st.live) {
          if (o === t || o.text === t.text || !size(meet(o.edge, t.edge))) continue;
          const both = shared(t.q, o.q) / Math.max(1, Math.min(area(t.q), area(o.q)));
          if (both > 0.03) fault(c, 'overlap', { ...t, text: `${t.text} >< ${o.text}` }, Math.round(both * 100));
        }
      }
    }
    waiting.clear();
  };
  window.__texts.look = look;
  wrap('fillText', text);
  wrap('strokeText', text);
}

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 480, height: 300 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error' || /plate/.test(m.text())) errors.push(m.text().slice(0, 300)); });
// the dev server is shared: a stand-in for Vite's client keeps saves from reloading this page mid-run
const CLIENT = `export const createHotContext = () => ({ accept(){}, acceptExports(){}, dispose(){}, prune(){}, invalidate(){}, on(){}, off(){}, send(){}, data: {} });
const sheets = new Map();
export function updateStyle(id, css) { let s = sheets.get(id); if (!s) { s = document.createElement('style'); document.head.appendChild(s); sheets.set(id, s); } s.textContent = css; }
export function removeStyle(id) { const s = sheets.get(id); if (s) { s.remove(); sheets.delete(id); } }
export const injectQuery = (url) => url;
export class ErrorOverlay {}`;
await page.route('**/@vite/client', (r) => r.fulfill({ contentType: 'application/javascript', body: CLIENT }));
await page.exposeFunction('__saveBoard', (id, url) => url && writeFileSync(`${out}/${nth}-${id}.png`, Buffer.from(url.split(',')[1], 'base64')));
await page.addInitScript(watch, process.env.SHOW ?? '');
await page.goto(`${process.env.BASE ?? 'http://127.0.0.1:5173/'}?fresh=1&skip=1&manual=1&q=high`);
await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 180000 });
page.on('framenavigated', (f) => { if (f === page.mainFrame()) errors.push(`the page was loaded again: ${f.url()}`); });
// the boards are painted all the same, and a software renderer takes most of the time
await page.evaluate(() => { window.__vsc.game.render = () => {}; });
const run = (seconds) => page.evaluate((n) => { for (let i = 0; i < n; i++) window.__vsc.step(0.05); }, Math.round(seconds * 20));
const at = (name) => page.evaluate((n) => { window.__texts.say.now = n; }, name);

// every printed board, sign and label once: they are painted only when they are about to be seen, and nothing is drawn here
await at('boards');
const painted = await page.evaluate(() => window.__vsc.painted.every());
console.log(`${painted} sheets of boards and signs painted`);
// a walk to every station, for the boards that are painted when a hall is first entered
const stations = await page.evaluate(() => window.__vsc.stations.map((s) => ({ id: s.id, hall: s.hall, night: s.hours === 'night' })));
for (const { id } of stations.filter((s, i) => i === 0 || s.hall !== stations[i - 1].hall)) {
  await at(`walk to ${id}`);
  await page.evaluate((id) => { const s = window.__vsc.stations.find((x) => x.id === id); window.__vsc.game.player.teleport(s.position[0], s.position[2], 0, s.position[1]); }, id);
  await run(0.6);
}
const mine = only === 'none' ? [] : stations.filter((x) => !only || only.split(',').some((o) => x.id === o || x.hall === o)).filter((_, i) => i % of === nth - 1);
for (const { id, night } of mine) {
  await at(id);
  const opened = await page.evaluate(([id, night]) => {
    const v = window.__vsc;
    v.game.clock.minutes = night ? 21 * 60 : 10 * 60;
    const s = v.stations.find((x) => x.id === id);
    const [x, y, z] = s.position;
    v.game.player.teleport(x, z, 0, y);
    for (let i = 0; i < 6; i++) v.step(0.05);
    v.game.beginStation(id);
    for (let i = 0; i < 20; i++) v.step(0.05);
    v.game.stationNext();
    for (let i = 0; i < 20; i++) v.step(0.05);
    return !!v.game.run;
  }, [id, night]);
  if (!opened) { errors.push(`${id}: did not open`); continue; }
  // press every control a few times over, so that screens and readouts show their other words as well
  for (let round = 0; round < 3; round++) {
    await page.evaluate(() => {
      const v = window.__vsc;
      const ids = v.game.run?.sim?.controls().map((c) => c.id) ?? [];
      for (const c of ids) {
        const now = v.game.run?.sim?.controls().find((x) => x.id === c);
        if (!now || now.disabled) continue;
        now.run();
        for (let i = 0; i < 12; i++) { v.step(0.06); window.__texts.look(); }
      }
    });
  }
  await page.evaluate(() => { const v = window.__vsc; for (let i = 0; i < 40; i++) { v.step(0.1); window.__texts.look(); } v.game.leaveStation(); v.step(0.05); });
}

const { faults, texts } = await page.evaluate(() => ({
  // a wall that is painted in several parts has each part cut where the next one goes on: no fault if the words are whole somewhere
  faults: [...window.__texts.faults.values()].map((f) => (f.kind === 'cut' && window.__texts.say.whole.has(`${f.text}|${f.from}`) ? { ...f, kind: 'away' } : f)),
  texts: window.__texts.say.texts,
}));
const UNIT = { cut: 'px', away: 'px', squeezed: '%', overlap: '%', box: 'px', covered: '%', shown: '' };
for (const kind of Object.keys(UNIT)) {
  const list = faults.filter((f) => f.kind === kind).sort((a, b) => b.by - a.by);
  console.log(`\n== ${kind}: ${list.length}`);
  for (const f of list) console.log(`${String(f.by).padStart(6)} ${UNIT[kind]}  "${f.text}"  (${f.from}; ${f.at}; ${nth}-${f.board}.png)`);
}
writeFileSync(`${out}/${nth}-faults.json`, JSON.stringify(faults, null, 1));
console.log(`\n${texts} texts painted, ${mine.length} stations opened`);
if (errors.length) console.log('errors:', [...new Set(errors)].join('\n'));
await browser.close();
