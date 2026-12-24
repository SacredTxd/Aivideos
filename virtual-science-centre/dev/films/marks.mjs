// Prints the times of a film as JSON, for the score: node dev/films/marks.mjs <film>
import { createServer } from 'vite';
const film = process.argv[2];
const root = new URL('../../', import.meta.url).pathname;
const s = await createServer({ root, configFile: false, server: { middlewareMode: true }, logLevel: 'error', cacheDir: `${process.env.WORK ?? '/tmp'}/vite-marks`, optimizeDeps: { noDiscovery: true } });
const { marks } = await s.ssrLoadModule(`/src/films/${film}/index.ts`);
const { SCRIPT } = await s.ssrLoadModule(`/src/films/${film}/script.ts`);
const line = Object.fromEntries(SCRIPT.map((l) => [l.id, [marks.line.at(l.id), marks.line.end(l.id)]]));
console.log(JSON.stringify({ ...marks, line }));
await s.close();
