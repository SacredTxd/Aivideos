// Check every station diagram in the game's own typefaces: labels that run off the picture, or into each other.
//   node dev/diagram-audit.mjs [outDir] [id …]
// Prints what it finds; with ids, also saves a picture of each of those diagrams.
import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { chromium } from 'playwright';

const dir = new URL('../src/stations/diagrams/', import.meta.url);
const fonts = new URL('../node_modules/@fontsource-variable/', import.meta.url);
const [out = 'shots/diagrams', ...ids] = process.argv.slice(2);
const b64 = (p) => readFileSync(new URL(p, fonts)).toString('base64');
const bric = b64('bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2');
const atk = b64('atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2');
const css = `@font-face{font-family:Body;src:url(data:font/woff2;base64,${atk});font-weight:200 800;unicode-range:U+0-2F,U+3A-10FFFF}
@font-face{font-family:Body;src:url(data:font/woff2;base64,${bric});font-weight:200 800;unicode-range:U+30-39}
body{margin:0;background:#fffdf6;font-family:Body,system-ui,sans-serif} #box{width:720px;padding:20px}`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 760, height: 620 } });
await page.setContent(`<style>${css}</style><div id="box"></div>`);
await page.evaluate(() => Promise.all([document.fonts.load('400 13px Body', 'a0'), document.fonts.load('700 13px Body', 'a0')]));
if (ids.length) mkdirSync(out, { recursive: true });
let found = 0;
const names = readdirSync(dir).filter((f) => f.endsWith('.svg')).map((f) => f.slice(0, -4));
for (const id of ids.length ? ids : names) {
  const svg = readFileSync(new URL(`${id}.svg`, dir), 'utf8');
  const faults = await page.evaluate((s) => {
    const box = document.getElementById('box');
    box.innerHTML = s;
    const root = box.querySelector('svg');
    const view = root.getBoundingClientRect();
    const scale = view.width / root.viewBox.baseVal.width;
    const texts = [...root.querySelectorAll('text')].filter((t) => t.textContent.trim()).map((t) => ({ s: t.textContent.trim(), r: t.getBoundingClientRect() }));
    const faults = [];
    const say = (r) => (r / scale).toFixed(0);
    for (const t of texts) {
      const over = Math.max(view.left - t.r.left, t.r.right - view.right, view.top - t.r.top - 2 * scale, t.r.bottom - 3 * scale - view.bottom);
      if (over > 1 * scale) faults.push(`off the edge by ${say(over)}: "${t.s}"`);
    }
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i].r, b = texts[j].r;
      const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      // line boxes are taller than the letters: only an overlap of more than a third of the line counts
      const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (w > 1 * scale && h > 0.36 * Math.min(a.height, b.height)) faults.push(`run together (${say(w)} x ${say(h)}): "${texts[i].s}" and "${texts[j].s}"`);
    }
    return faults;
  }, svg);
  for (const f of faults) console.log(`${id}: ${f}`);
  found += faults.length;
  if (ids.length) await page.screenshot({ path: `${out}/${id}.png` });
}
console.log(`${ids.length || names.length} diagrams, ${found} found`);
await browser.close();
