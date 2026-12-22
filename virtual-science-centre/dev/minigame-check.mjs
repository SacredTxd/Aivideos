// Plays Balance rush in a real browser and saves a screenshot of each state:
//   node dev/minigame-check.mjs [baseUrl] [outDir] [width] [height] [quality]
// Widths under 900 with a height over the width, or heights under 500, run as a phone with a touch screen.
// It stamps the seesaw station in the save first, then plays seeded games: a wrong let-go, a right one,
// the clock running out, a new personal best, playing again, leaving mid-game, and the station afterwards.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const [base = 'http://127.0.0.1:5173/', out = 'shots/minigame', w = '1280', h = '720', q = 'low'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const phone = +w < 700 || +h < 500;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1, hasTouch: phone, isMobile: phone });
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));
// another builder saving a file makes the dev server load the page again, which ends the run: say so
let loads = 0;
page.on('load', () => { if (++loads > 1) { console.log('The dev server reloaded the page mid-run (a file changed). Run the check again.'); process.exit(2); } });
await page.goto(`${base}?manual=1&skip=1&q=${q}&fresh=1`);
await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 180000 });

const step = (s) => page.evaluate((x) => window.__vsc.step(x), s);
const ev = (fn, arg) => page.evaluate(fn, arg);
const hud = () => ev(() => {
  const m = window.__vsc.game.mini;
  if (!m) return null;
  const x = m.sim.hud();
  return { phase: m.phase, time: x.timeLeft, score: x.score, round: x.round, task: x.task, readout: x.readout.map((r) => `${r.label}: ${r.value}`), controls: x.controls.map((c) => `${c.id}${c.disabled ? ' (off)' : ''}`), flash: x.flash };
});
let n = 0;
const shot = async (name) => {
  await page.waitForFunction(() => window.__vsc.game.viewSettled, null, { timeout: 60000 });
  await page.waitForTimeout(1300);
  await page.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-${name}.png` });
};
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) process.exitCode = 1;
};
const click = (test) => (phone ? page.locator(`[data-test=${test}]`).tap() : page.locator(`[data-test=${test}]`).click());
/** The round as the tiles show it, and the distance that balances it (worked out here, as a student would). */
const round = async () => {
  const x = await hud();
  const parse = (line) => {
    const m = /^(Your|Fixed) crate: (\d+) N, ([\d.]+) m/.exec(line);
    return { mine: m[1] === 'Your', n: +m[2], d: +m[3] };
  };
  const [west, east] = x.readout.map(parse);
  const mine = west.mine ? west : east;
  const fixed = west.mine ? east : west;
  return { mineSide: west.mine ? 'west' : 'east', mine, fixed, answer: Math.round(((fixed.n * fixed.d) / mine.n) * 10) / 10 };
};
/** Step the player's crate to a distance with the buttons, as a finger or a mouse would. */
const moveTo = async (target) => {
  for (let i = 0; i < 40; i++) {
    const r = await round();
    const diff = Math.round((target - r.mine.d) * 10);
    if (!diff) return;
    // the west crate moves away from the pivot when it goes left; the east crate when it goes right
    const outward = r.mineSide === 'west' ? 'mini-left' : 'mini-right';
    const inward = r.mineSide === 'west' ? 'mini-right' : 'mini-left';
    await click(diff > 0 ? outward : inward);
    await step(0.02);
  }
};

/* ---- before the stamp the post says so ---- */
await step(0.4);
const spot = await ev(() => { const p = window.__vsc.hall.minigames[0].position; return { x: p.x, z: p.z }; });
await ev(([x, z]) => window.__vsc.game.player.teleport(x - 1.6, z + 0.4, Math.PI / 2), [spot.x, spot.z]);
await step(0.5);
await shot('post');
await ev(() => window.__vsc.game.beginMini('balance-rush', 7));
await step(0.3);
check('locked until the station is stamped', (await ev(() => window.__vsc.game.mode)) === 'explore');
// the note that says why goes away by itself
await page.waitForFunction(() => !document.querySelector('.vsc-toasts')?.children.length, null, { timeout: 20000 }).catch(() => {});

/* ---- stamp the station, then start ---- */
await ev(() => { const v = window.__vsc; v.store.data.stamps['campus-seesaw'] = { firstTry: 2 }; v.store.save(); v.game.reloadProgress(); });
await step(0.3);
const prompt = await page.locator('[data-test=prompt]').textContent().catch(() => '');
check('the post offers the game', /Balance rush/.test(prompt ?? ''), prompt ?? '');
await page.keyboard.press('KeyE');
await step(2.2);
check('start card', (await hud())?.phase === 'intro' && (await page.locator('[data-test=mini-intro]').isVisible()));
await shot('intro');
await click('mini-start');
await step(0.7);
let x = await hud();
check('the clock is running', x.phase === 'play' && x.time < 90 && x.time > 88, `${x.time.toFixed(2)} s`);
await shot('round-1');

/* ---- a wrong let-go: one mark out ---- */
let r = await round();
const off = r.answer + (r.answer + 0.2 <= 2.2 ? 0.2 : -0.2);
await moveTo(off);
await step(0.3);
await click('mini-release');
await step(0.9);
x = await hud();
check('a wrong let-go tips the beam and scores nothing', x.score === 0 && x.flash?.tone === 'wrong', x.flash?.text);
await shot('wrong');
await step(1.3);
x = await hud();
check('the beam is lifted back for another try', x.controls.includes('release'), x.controls.join(', '));

/* ---- the right place, by dragging the crate ---- */
r = await round();
const rig = (side) => ev((west) => {
  const v = window.__vsc;
  const s = v.hall.rigs['campus-seesaw'];
  const at = v.screenOf(west ? s.crates.heavy : s.crates.light);
  s.root.updateWorldMatrix(true, false);
  const e = s.root.matrixWorld.elements;
  const px = (d) => v.screenAt(e[12] + e[0] * d, e[13] + s.pivotHeight + 0.35, e[14] + e[2] * d);
  return { at, a: px(0), b: px(1) };
}, side === 'west');
const g = await rig(r.mineSide);
const perMetre = g.b.x - g.a.x;
const dir = r.mineSide === 'west' ? -1 : 1;
const dx = (r.answer - r.mine.d) * perMetre * dir;
if (phone) {
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, px, py) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: px, y: py, id: 1 }] });
  await touch('touchStart', g.at.x, g.at.y);
  for (let i = 1; i <= 8; i++) { await touch('touchMove', g.at.x + (dx * i) / 8, g.at.y); await step(0.05); }
  await touch('touchEnd');
} else {
  await page.mouse.move(g.at.x, g.at.y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) { await page.mouse.move(g.at.x + (dx * i) / 8, g.at.y); await step(0.05); }
  await page.mouse.up();
}
await step(0.3);
r = await round();
check('dragging puts the crate on the mark', Math.abs(r.mine.d - r.answer) < 1e-6, `${r.mine.d} m, wanted ${r.answer} m`);
if (Math.abs(r.mine.d - r.answer) > 1e-6) await moveTo(r.answer);
if (phone) await click('mini-release');
else await page.keyboard.press('Space');
await step(0.5);
x = await hud();
check('balanced after a wrong try scores 10', x.score === 10 && x.flash?.tone === 'right', `${x.score}, ${x.flash?.text}`);
await shot('right');
await step(1.4);

/* ---- two more beams at the first let-go, with the keys where there are keys ---- */
for (let i = 0; i < 2; i++) {
  r = await round();
  if (phone) await moveTo(r.answer);
  else {
    const steps = Math.round((r.answer - r.mine.d) * 10) * (r.mineSide === 'west' ? -1 : 1);
    for (let k = 0; k < Math.abs(steps); k++) { await page.keyboard.press(steps > 0 ? 'ArrowRight' : 'ArrowLeft'); await step(0.02); }
  }
  await step(0.7);
  if (phone) await click('mini-release');
  else await page.keyboard.press('Enter');
  await step(0.4);
  if (i === 0) await shot('first-time');
  await step(1.5);
}
x = await hud();
check('two first-time beams score 15 each', x.score === 40, String(x.score));
check('the round counter moved on', x.round === 4, String(x.round));
await shot('round-4');

/* ---- the last ten seconds, then the clock runs out ---- */
await step(x.time - 8);
await shot('last-seconds');
check('the clock is marked in the last ten seconds', await ev(() => document.querySelector('.mg-clock').classList.contains('is-last')));
await step(9);
x = await hud();
check('time up: the result card', x.phase === 'result' && (await page.locator('[data-test=mini-result]').isVisible()));
const result = await page.locator('[data-test=mini-result]').innerText();
check('the result shows the score, the personal best and the medal', /40.points/.test(result) && /New personal best/.test(result) && /Bronze medal/.test(result), result.replace(/\s+/g, ' '));
let save = await ev(() => JSON.parse(JSON.stringify(window.__vsc.store.data)));
check('the best score and the medal XP are saved', save.scores['balance-rush'] === 40 && save.xp === 5, `score ${save.scores['balance-rush']}, xp ${save.xp}`);
await shot('result');
const restored = await ev(() => { const s = window.__vsc.hall.rigs['campus-seesaw']; return { heavy: -s.crates.heavy.position.x, light: s.crates.light.position.x, tilt: -s.crates.heavy.parent.rotation.z, kids: s.root.children.length }; });
check('the seesaw is back as the station left it', Math.abs(restored.heavy - 2) < 1e-6 && Math.abs(restored.light - 2) < 1e-6 && restored.tilt < -0.1, JSON.stringify(restored));

/* ---- play again: a lower score is not a new best ---- */
await click('mini-again');
await step(1);
x = await hud();
check('play again starts a new game', x.phase === 'play' && x.score === 0 && x.time > 88);
await step(91);
x = await hud();
const again = await page.locator('[data-test=mini-result]').innerText();
check('no score, no new best', x.phase === 'result' && /0.points/.test(again) && !/New personal best/.test(again) && /Your best: 40/.test(again), again.replace(/\s+/g, ' '));
await shot('result-no-best');

/* ---- leave in the middle of a game, then the station still works ---- */
await click('mini-again');
await step(1.2);
await click('mini-quit');
await step(1);
check('leaving mid-game goes back to exploring', (await ev(() => window.__vsc.game.mode)) === 'explore' && (await ev(() => window.__vsc.game.mini)) === null);
const after = await ev(() => { const s = window.__vsc.hall.rigs['campus-seesaw']; return { heavy: -s.crates.heavy.position.x, light: s.crates.light.position.x, kids: s.root.children.length }; });
check('nothing of the game is left on the seesaw', after.kids === restored.kids && Math.abs(after.heavy - 2) < 1e-6, JSON.stringify(after));
await shot('back-on-campus');
await ev(() => { const v = window.__vsc; v.game.player.teleport(8.6, 14.9, Math.PI / 2); });
await step(0.5);
await page.keyboard.press('KeyE');
await step(2.5);
await click('station-next');
await step(1.5);
for (let i = 0; i < 10; i++) { await click('sim-in'); await step(0.05); }
await step(5);
const readout = await page.locator('[data-test=station-readout]').innerText();
check('the station still balances at 1.0 m', /300.N × 1\.0.m = 300.N.m/.test(readout) && /Balanced/.test(readout), readout.replace(/\s+/g, ' '));
await shot('station-after');
await page.keyboard.press('Escape');
await step(1);

/* ---- from the result card to the leaderboard panel ---- */
await ev(([x, z]) => window.__vsc.game.player.teleport(x - 1.6, z + 0.4, Math.PI / 2), [spot.x, spot.z]);
await step(0.5);
await ev(() => window.__vsc.game.beginMini('balance-rush', 3));
await step(2);
await click('mini-start');
await step(91);
await click('mini-boards');
await step(0.5);
check('the result card opens the leaderboards', (await page.locator('[data-panel=boards]').count()) === 1);
await shot('boards');

console.log(JSON.stringify({ size: `${w}x${h}`, errors }, null, 1));
if (errors.length) process.exitCode = 1;
await browser.close();
