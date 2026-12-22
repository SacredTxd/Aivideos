// Checks that every interface sound builds its full set of oscillators on a running audio context.
import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 800, height: 500 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.addInitScript(() => {
  const Real = window.AudioContext;
  window.__audio = { osc: 0, noise: 0, made: 0, ctx: null };
  window.AudioContext = class extends Real {
    constructor(...a) { super(...a); window.__audio.made++; window.__audio.ctx = this; }
    createOscillator() { window.__audio.osc++; return super.createOscillator(); }
    createBufferSource() { window.__audio.noise++; return super.createBufferSource(); }
  };
});
await page.goto('http://127.0.0.1:5173/?fresh=1&q=low&world=grey&avatar=stub&skip=1');
await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 120000 });
const before = await page.evaluate(async () => { const m = await import('/src/ui/sound.ts'); m.play('stamp'); return { ...window.__audio, ctx: null }; });
await page.mouse.click(400, 250); // the first gesture unlocks sound
await page.waitForTimeout(300);
const out = await page.evaluate(async () => {
  const m = await import('/src/ui/sound.ts');
  m.setVolume(0.7, false);
  const per = {};
  for (const n of ['click', 'open', 'close', 'talk', 'xp', 'quest', 'badge', 'stamp', 'right', 'wrong', 'find']) {
    const a = window.__audio.osc;
    m.play(n);
    per[n] = window.__audio.osc - a;
    await new Promise((r) => setTimeout(r, 90));
  }
  m.play('click'); m.play('click');
  const twice = window.__audio.osc;
  m.setVolume(0.7, true);
  m.play('xp');
  return { per, state: window.__audio.ctx?.state, made: window.__audio.made, noise: window.__audio.noise, mutedAdds: window.__audio.osc - twice };
});
console.log(JSON.stringify({ beforeGesture: before, ...out, errors }));
await browser.close();
