// Does any part of the museum move a student who is not in it? Some parts put a student back (off the mud, out of a
// lift shaft), and such a rule must end at the edge of its own ground on every side, below and above. This puts the
// student at a grid of places at several heights, lets every part take its turn, and lists where the student was moved.
//   node dev/moved-check.mjs [baseUrl] [metres between places]
import { chromium } from 'playwright';

const [base = 'http://127.0.0.1:5173/', every = '5'] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 320, height: 240 } });
page.on('pageerror', (e) => console.log('error:', String(e).slice(0, 200)));
await page.goto(`${base}?fresh=1&skip=1&manual=1&q=low`);
await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 240000 });
const found = await page.evaluate((D) => {
  const { game, hall, step } = window.__vsc;
  step(0.2);
  const p = game.player;
  const home = p.position.clone();
  const out = [];
  let [t, n] = [100, 0];
  for (const y of [-6, -3, -0.7, 0, 3, 8, 36])
    for (let x = -108; x <= 166; x += D)
      for (let z = -182; z <= 162; z += D) {
        p.position.set(x, y, z);
        t += 1 / 60;
        n++;
        const before = p.position.clone();
        hall.update(1 / 60, t, { camera: game.camera, player: p.position, fixed: false });
        if (p.position.distanceTo(before) > 0.05) out.push({ from: before.toArray(), to: p.position.toArray().map((v) => +v.toFixed(2)), in: hall.current?.id ?? '' });
      }
  p.position.copy(home);
  return { n, out };
}, Number(every));
// one line for each place students were put back to, with the extent of the ground they were taken from
const rules = new Map();
for (const f of found.out) {
  const step = f.from.every((v, i) => Math.abs(v - f.to[i]) < 1.5);
  const key = step ? `a step aside at ${f.from.join(', ')} -> ${f.to.join(', ')}` : `to ${f.to.join(', ')}`;
  const r = rules.get(key) ?? { n: 0, lo: [...f.from], hi: [...f.from] };
  r.n++;
  f.from.forEach((v, i) => ((r.lo[i] = Math.min(r.lo[i], v)), (r.hi[i] = Math.max(r.hi[i], v))));
  rules.set(key, r);
}
console.log(`${found.n} places tried, moved at ${found.out.length}`);
for (const [key, r] of rules) console.log(`  ${key}: ${r.n} places, x ${r.lo[0]} to ${r.hi[0]}, y ${r.lo[1]} to ${r.hi[1]}, z ${r.lo[2]} to ${r.hi[2]}`);
await browser.close();
