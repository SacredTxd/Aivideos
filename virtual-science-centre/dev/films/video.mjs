// Makes a video file of a film in its flat view: node dev/films/video.mjs <film> <out.mp4> [WxH] [fps] [workers] [from] [to] [nowords]
// The film is a pure function of time, so its pieces are drawn side by side in several browsers and joined. The sound is added
// from public/films when it is there. Needs the dev server (PORT, 5173 if not given) and ffmpeg.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [film, out, size = '1280x720', fpsText = '24', workersText = '3', fromText = '0', toText = '0', words = ''] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
const [fps, workers] = [+fpsText, +workersText];
const dir = mkdtempSync(join(process.env.WORK ?? tmpdir(), 'film-'));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const open = async () => {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => console.log(String(e).slice(0, 500)));
  await page.goto(`http://127.0.0.1:${process.env.PORT ?? 5173}/dev/films/frames.html`);
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 90000 });
  const seconds = await page.evaluate(([f, q]) => window.ready(f, q), [film, process.env.QUALITY ?? 'high']);
  return { page, seconds };
};
const first = await open();
const from = +fromText;
const to = +toText || first.seconds;
const total = Math.round((to - from) * fps);
// many short pieces, so that all the browsers stay busy to the end
const PIECE = fps * 5;
const pieces = Array.from({ length: Math.ceil(total / PIECE) }, (_, i) => i);
const files = pieces.map((i) => join(dir, `${String(i).padStart(4, '0')}.mp4`));
const t0 = Date.now();
let done = 0;
const work = async (page) => {
  for (let i = pieces.shift(); i !== undefined; i = pieces.shift()) {
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-threads', '1', files[i]], { stdio: ['pipe', 'inherit', 'inherit'] });
    const end = new Promise((ok, no) => ff.on('close', (c) => (c ? no(new Error(`ffmpeg ${c}`)) : ok())));
    for (let f = i * PIECE; f < Math.min(total, (i + 1) * PIECE); f++) {
      const b = await page.evaluate(([t, w, h, s]) => window.still(t, w, h, s), [from + f / fps, width, height, words !== 'nowords']);
      if (!ff.stdin.write(Buffer.from(b, 'base64'))) await new Promise((ok) => ff.stdin.once('drain', ok));
      done++;
    }
    ff.stdin.end();
    await end;
    const rate = done / ((Date.now() - t0) / 1000);
    console.log(`${done}/${total} pictures, ${rate.toFixed(1)} a second, ${Math.round((total - done) / rate)} s left`);
  }
};
const others = await Promise.all(Array.from({ length: workers - 1 }, open));
await Promise.all([first, ...others].map((o) => work(o.page)));
await browser.close();
writeFileSync(join(dir, 'list.txt'), files.map((f) => `file '${f}'`).join('\n'));
const sound = new URL(`../../public/films/${film}.mp3`, import.meta.url).pathname;
const audio = existsSync(sound) ? ['-ss', String(from), '-i', sound] : [];
const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(dir, 'list.txt'), ...audio, '-map', '0:v', ...(audio.length ? ['-map', '1:a', '-c:a', 'aac', '-b:a', '160k', '-shortest'] : []), '-c:v', 'copy', '-movflags', '+faststart', out], { stdio: 'inherit' });
rmSync(dir, { recursive: true, force: true });
console.log(r.status ? 'failed' : `${out} in ${Math.round((Date.now() - t0) / 1000)} s`);
process.exit(r.status ?? 1);
