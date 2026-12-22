// Records draw calls and triangles from a set of viewpoints at each quality preset: node dev/measure.mjs [baseUrl]
// Frame rates here come from software rendering and say nothing about a real laptop.
import { chromium } from 'playwright';

const base = process.argv[2] ?? 'http://127.0.0.1:5173/';
const views = [
  ['spawn, looking south', 0, -11.5, 0],
  ['forecourt, looking at the building', 0, -4, Math.PI],
  ['junction, looking south', 0, 3, 0],
  ['herb garden', -14, 14, 2.2],
  ['playground', 12, 16, 0.9],
  ['south-west corner, looking across', -34, 30, 2.4],
  ['north-east corner, looking across', 34, -14, -0.8],
  ['east gateway', 32, 1, Math.PI / 2],
];
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const q of ['high', 'medium', 'low']) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  await page.goto(`${base}?fresh=1&skip=1&manual=1&q=${q}`);
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 180000 });
  let worst = { calls: 0, triangles: 0 };
  const rows = [];
  for (const [name, x, z, yaw] of views) {
    await page.evaluate(([x, z, yaw]) => { window.__vsc.game.player.teleport(x, z, yaw); window.__vsc.step(0.6); }, [x, z, yaw]);
    // two drawn frames, then read the renderer's own counters for the last one
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
    const p = await page.evaluate(() => window.__vsc.game.d.engine.info());
    rows.push(`  ${name.padEnd(36)} ${String(p.calls).padStart(4)} calls ${String(Math.round(p.triangles / 1000)).padStart(5)}k triangles`);
    worst = { calls: Math.max(worst.calls, p.calls), triangles: Math.max(worst.triangles, p.triangles), textures: p.textures, geometries: p.geometries };
  }
  console.log(`${q}: worst ${worst.calls} calls, ${Math.round(worst.triangles / 1000)}k triangles, ${worst.textures} textures, ${worst.geometries} geometries`);
  console.log(rows.join('\n'));
  await page.close();
}
await browser.close();
