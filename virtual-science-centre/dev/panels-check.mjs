// Behaviour checks for the panels: keyboard use, settings taking effect, the designer, the readout and the sounds.
import { chromium } from 'playwright';

const BASE = 'http://127.0.0.1:5173/?fresh=1&q=low&world=grey&avatar=stub';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));
const results = [];
const ok = (name, pass, detail = '') => results.push(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`);
const ready = () => page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 120000 });
const panel = () => page.evaluate(() => document.querySelector('.vsc-panel')?.getAttribute('data-panel') ?? null);
const mode = () => page.evaluate(() => window.__vsc.game.mode);
const settings = () => page.evaluate(() => ({ ...window.__vsc.store.data.settings }));
const focusName = () => page.evaluate(() => { const e = document.activeElement; return e ? (e.getAttribute('data-test') || e.getAttribute('aria-label') || e.textContent?.trim().slice(0, 24) || e.tagName) : null; });
const focusInside = () => page.evaluate(() => !!document.activeElement?.closest('.vsc-modal'));

await page.goto(BASE);
await ready();

// --- start screen
ok('start screen opens first and pauses the game', (await panel()) === 'start' && (await mode()) === 'menu');
ok('main button has the focus', (await focusName()) === 'start-go', await focusName());
await page.keyboard.press('Escape');
ok('Esc does not dismiss the start screen', (await panel()) === 'start');
const order = [];
for (let i = 0; i < 6; i++) { order.push(await focusName()); await page.keyboard.press('Tab'); }
ok('Tab cycles the five start buttons and stays inside', order.join(',') === 'start-go,start-signin,start-designer,start-settings,start-teacher,start-go' && (await focusInside()), order.join(','));

// --- settings from the start screen come back to it
await page.locator('[data-test=start-settings]').click();
ok('settings opens from the start screen', (await panel()) === 'settings');
const seen = new Set();
let inside = true;
for (let i = 0; i < 30; i++) { await page.keyboard.press('Tab'); seen.add(await focusName()); inside = inside && (await focusInside()); }
ok('every settings control is reachable by Tab, inside the panel', inside && ['set-sensitivity', 'set-invert', 'set-large', 'set-volume', 'set-mute', 'set-reset', 'panel-close'].every((t) => seen.has(t)), [...seen].join(' | '));

await page.locator('[data-test=set-large]').click();
ok('large text switches on', (await settings()).largeText === true && (await page.evaluate(() => document.documentElement.classList.contains('vsc-large'))));
await page.locator('[data-test=set-large]').focus();
await page.keyboard.press('Space');
ok('the switch works from the keyboard', (await settings()).largeText === false && (await page.evaluate(() => !document.documentElement.classList.contains('vsc-large'))));
await page.locator('[data-test=set-quality] button', { hasText: 'Medium' }).click();
ok('picking Medium changes the running quality', (await settings()).quality === 'medium' && (await page.evaluate(() => window.__vsc.game.quality.name)) === 'medium');
await page.locator('[data-test=set-quality] button', { hasText: 'Auto' }).click();
ok('Auto is saved and explained', (await settings()).quality === 'auto' && /Auto picks a level/.test(await page.locator('[data-test=set-quality-note]').textContent()), await page.locator('[data-test=set-quality-note]').textContent());
await page.locator('[data-test=set-quality] button', { hasText: 'Low' }).click();
await page.locator('[data-test=set-motion] button', { hasText: 'On' }).click();
ok('reduced motion on', (await settings()).reducedMotion === true && (await page.evaluate(() => window.__vsc.game.reducedMotion && document.documentElement.classList.contains('vsc-calm'))));
await page.locator('[data-test=set-motion] button', { hasText: 'Follow device' }).click();
ok('reduced motion follows the device again', (await settings()).reducedMotion === null);
await page.locator('[data-test=set-invert]').click();
ok('invert look reaches the player', (await page.evaluate(() => window.__vsc.game.player.look.invert)) === true);
await page.locator('[data-test=set-sensitivity]').fill('2');
ok('sensitivity reaches the player', (await page.evaluate(() => window.__vsc.game.player.look.sensitivity)) === 2 && (await settings()).sensitivity === 2);
await page.locator('[data-test=set-volume]').fill('40');
await page.locator('[data-test=set-mute]').click();
ok('volume and mute are saved', (await settings()).volume === 0.4 && (await settings()).muted === true);
await page.locator('[data-test=set-mute]').click();
await page.locator('[data-test=set-reset]').click();
ok('reset asks first, and the focus moves to the safe choice', (await focusName()) === 'set-reset-cancel');
await page.locator('[data-test=set-reset-cancel]').click();
ok('cancel puts the reset button back', await page.locator('[data-test=set-reset]').isVisible());
await page.keyboard.press('Escape');
await page.waitForTimeout(200);
ok('closing settings returns to the start screen', (await panel()) === 'start');

// --- designer from the start screen
await page.locator('[data-test=start-designer]').click();
ok('designer opens and takes the camera', (await panel()) === 'designer' && (await page.evaluate(() => window.__vsc.game.player.inShot)));
const facing0 = await page.evaluate(() => window.__vsc.game.player.facing);
await page.locator('[data-test=look-topColour-2]').click();
ok('a choice is applied and saved', (await page.evaluate(() => window.__vsc.store.data.look?.topColour)) === 2 && (await page.locator('[data-test=look-topColour-2]').getAttribute('aria-pressed')) === 'true');
ok('focus stays on the chosen swatch', (await focusName()) === 'look-topColour-2', await focusName());
await page.mouse.move(300, 360); await page.mouse.down(); await page.mouse.move(420, 360, { steps: 6 }); await page.mouse.up();
const facing1 = await page.evaluate(() => window.__vsc.game.player.facing);
ok('dragging the view turns the character', Math.abs(facing1 - facing0) > 1, `${facing0.toFixed(2)} -> ${facing1.toFixed(2)}`);
await page.locator('[data-test=look-surprise]').click();
ok('surprise me gives a look inside the option lists', await page.evaluate(() => { const l = window.__vsc.store.data.look; return !!l && Object.values(l).every((v) => Number.isInteger(v) && v >= 0); }));
const before = await page.evaluate(() => window.__vsc.game.player.facing);
await page.locator('[data-test=look-done]').click();
await page.waitForTimeout(200);
const after = await page.evaluate(() => ({ facing: window.__vsc.game.player.facing, inShot: window.__vsc.game.player.inShot }));
ok('Done gives the camera back, turns the character back and returns to the start screen', !after.inShot && after.facing !== before && (await panel()) === 'start', JSON.stringify(after));

// --- into the world
await page.locator('[data-test=start-go]').click();
ok('Start exploring closes the panel and resumes', (await panel()) === null && (await mode()) === 'explore');
await page.keyboard.press('Escape');
ok('Esc opens the menu', (await panel()) === 'menu' && (await focusName()) === 'menu-resume');
for (const [test, id] of [['menu-passport', 'passport'], ['menu-map', 'map'], ['menu-designer', 'designer'], ['menu-settings', 'settings'], ['menu-help', 'help']]) {
  if ((await panel()) !== 'menu') { await page.keyboard.press('Escape'); await page.waitForTimeout(100); if ((await panel()) !== 'menu') await page.keyboard.press('Escape'); }
  await page.locator(`[data-test=${test}]`).click();
  const got = await panel();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  ok(`menu opens ${id}, Esc closes it back to the world`, got === id && (await panel()) === null && (await mode()) === 'explore', `${got}`);
}
await page.keyboard.press('Tab');
ok('Tab opens the passport', (await panel()) === 'passport');
ok('an empty passport shows the first level and no stamp', (await page.locator('[data-test=passport-level]').textContent()) === 'Visitor' && (await page.locator('[data-test=stamp-campus-seesaw]').getAttribute('data-stamped')) === 'no');
await page.evaluate(() => { const s = window.__vsc.store; s.data.xp = 75; s.data.stamps['campus-seesaw'] = { firstTry: 2 }; s.data.badges = ['first-stamp']; s.save(); });
ok('the open passport redraws when progress is saved', (await page.locator('[data-test=passport-level]').textContent()) === 'Explorer' && (await page.locator('[data-test=stamp-campus-seesaw]').getAttribute('data-stamped')) === 'yes' && (await page.locator('[data-test=badge-first-stamp]').getAttribute('data-earned')) === 'yes', await page.locator('[data-test=passport-xp]').textContent());
await page.keyboard.press('Escape');
await page.keyboard.press('KeyM');
ok('M opens the map with the station ticked', (await panel()) === 'map' && (await page.locator('[data-test=map-station-campus-seesaw]').getAttribute('class')).includes('is-done'));
ok('the map says where the student is', /forecourt/.test(await page.locator('[data-test=map-where]').textContent()), await page.locator('[data-test=map-where]').textContent());
await page.keyboard.press('Escape');

// --- performance readout
await page.keyboard.press('F3');
await page.waitForTimeout(1500);
ok('F3 shows the readout', await page.locator('[data-test=perf]').isVisible(), (await page.locator('[data-test=perf]').innerText()).replace(/\n/g, ' '));
await page.screenshot({ path: 'shots/panels/desktop-perf.png' });
await page.keyboard.press('F3');
ok('F3 hides it again', !(await page.locator('[data-test=perf]').isVisible()));

// --- sounds: each one plays without an error once the page has had a key press or a click
const sound = await page.evaluate(async () => {
  const m = await import('/src/ui/sound.ts');
  m.setVolume(0.7, false);
  const names = ['click', 'open', 'close', 'talk', 'xp', 'quest', 'badge', 'stamp', 'right', 'wrong', 'find'];
  const failed = [];
  for (const n of names) { try { m.play(n); } catch (e) { failed.push(`${n}: ${e}`); } await new Promise((r) => setTimeout(r, 80)); }
  return failed;
});
ok('every sound plays without an error', sound.length === 0, sound.join('; '));

// --- reset really resets, after a reload
await page.keyboard.press('Escape');
await page.locator('[data-test=menu-settings]').click();
await page.locator('[data-test=set-reset]').click();
await Promise.all([page.waitForNavigation({ timeout: 60000 }).catch(() => null), page.locator('[data-test=set-reset-confirm]').click()]);
await ready();
ok('reset reloads the page', (await panel()) === 'start');

// --- ?perf=1 shows the readout from the start
await page.goto(BASE + '&skip=1&perf=1');
await ready();
await page.waitForTimeout(1500);
ok('?perf=1 shows the readout from the start', await page.locator('[data-test=perf]').isVisible());

console.log(results.join('\n'));
console.log(JSON.stringify({ failed: results.filter((r) => r.startsWith('FAIL')).length, errors }, null, 1));
await browser.close();
