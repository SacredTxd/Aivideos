// Checks of the sign-in interface that screenshots do not show: keyboard-only use, the wait after too many
// wrong PINs, what the screens say when the class service cannot be reached, and classes kept on the device.
// Not part of the test suite. usage: node dev/account-check.mjs   (BASE=http://127.0.0.1:5173/ by default)
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const BASE = process.env.BASE ?? 'http://127.0.0.1:5173/';
const COMMON = 'q=low&world=grey&avatar=stub';
const OUT = 'shots/account';
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let failed = 0;
const ok = (what, pass, detail = '') => {
  if (!pass) failed++;
  console.log(`${pass ? 'ok  ' : 'FAIL'} ${what}${pass || !detail ? '' : ` (${detail})`}`);
};

async function open(url, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, ...options });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text()) && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  const t = (id) => page.locator(`[data-test=${id}]`);
  const focus = () => page.evaluate(() => document.activeElement?.getAttribute('data-test') ?? document.activeElement?.tagName ?? '');
  return { context, page, errors, t, focus, go: async () => {
    await page.goto(url);
    await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 120000 });
    await page.waitForFunction(() => window.__vsc.account.state.ready, null, { timeout: 30000 });
  } };
}

/* ---------------- 1: the stand-in account, by keyboard only, with the wait after five wrong PINs */
{
  const { context, page, errors, t, focus, go } = await open(`${BASE}?account=fake&fresh=1&${COMMON}`);
  await page.clock.install();
  await go();
  await t('start-go').waitFor();
  ok('start: the main button has the focus', (await focus()) === 'start-go', await focus());
  await page.keyboard.press('Tab');
  ok('start: Tab reaches "Sign in with a class code"', (await focus()) === 'start-signin', await focus());
  await page.keyboard.press('Enter');
  await t('acct-code').waitFor();
  ok('code: the class code box has the focus', (await focus()) === 'acct-code', await focus());
  await page.keyboard.type('test42');
  ok('code: typing is turned to capitals', (await t('acct-code').inputValue()) === 'TEST42', await t('acct-code').inputValue());
  ok('typing a code does not move the game or open the map', (await page.evaluate(() => document.querySelector('.vsc-panel')?.dataset.panel)) === 'account');
  await page.keyboard.press('Enter');
  await t('acct-new').waitFor();
  ok('who: the first nickname has the focus', (await focus()) === 'acct-nick', await focus());
  await page.keyboard.press('Enter');
  await t('acct-pin').waitFor();
  ok('pin: the PIN box has the focus', (await focus()) === 'acct-pin', await focus());
  const pin = t('acct-pin');
  ok('pin: number pad on phones, not offered to a password manager', (await pin.getAttribute('inputmode')) === 'numeric' && (await pin.getAttribute('autocomplete')) === 'off' && (await pin.getAttribute('type')) === 'text');
  ok('pin: shown as dots', (await pin.evaluate((el) => getComputedStyle(el).webkitTextSecurity)) === 'disc');
  for (let i = 0; i < 5; i++) {
    await page.keyboard.type('0000');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(350);
    if (i === 0) ok('pin: a wrong PIN says how many tries are left', /4 tries left/.test((await t('acct-error').textContent()) ?? ''), await t('acct-error').textContent());
  }
  await t('acct-wait').waitFor();
  ok('lock: a wait is shown and the button is off', /Wait \d+ seconds/.test((await t('acct-wait').textContent()) ?? '') && (await t('acct-pin-go').isDisabled()), await t('acct-wait').textContent());
  await page.clock.fastForward(30_000);
  await page.waitForTimeout(400);
  ok('lock: the wait counts down', /Wait (30|29) seconds/.test((await t('acct-wait').textContent()) ?? ''), await t('acct-wait').textContent());
  await page.clock.fastForward(31_000);
  await page.waitForTimeout(400);
  ok('lock: when it ends the button comes back and the message goes', !(await t('acct-pin-go').isDisabled()) && !(await t('acct-wait').isVisible()));
  ok('lock: the PIN box has the focus again', (await focus()) === 'acct-pin', await focus());
  await page.keyboard.type('1234');
  await page.keyboard.press('Enter');
  await t('acct-done').waitFor();
  ok('done: the way on has the focus', (await focus()) === 'acct-done', await focus());
  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);
  ok('signed in from the start screen goes straight into the centre', !(await t('start-go').isVisible()) && (await t('hud-player').isVisible()));
  // Esc opens the menu; the boards open from it and close with Esc
  await page.keyboard.press('Escape');
  await t('menu-boards').waitFor();
  await t('menu-boards').focus();
  await page.keyboard.press('Enter');
  await t('boards-row').first().waitFor();
  const me = await page.evaluate(() => window.__vsc.account.state.player.nickname);
  ok('boards: the player’s own row is marked', (await page.locator('[data-test=boards-row][data-me="1"]').getAttribute('data-nick')) === me);
  ok('boards: at most ten rows and the player’s own', (await t('boards-row').count()) <= 11);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  ok('Esc closes the leaderboards', (await page.locator('.vsc-panel').count()) === 0);
  // large text
  await page.evaluate(() => {
    document.documentElement.classList.add('vsc-large');
    window.__vsc.game.events.emit('use', 'boards');
  });
  await t('boards-row').first().waitFor();
  await page.screenshot({ path: `${OUT}/check-large-boards.png` });
  const wide = await page.evaluate(() => {
    const b = document.querySelector('.vsc-panel-body');
    return b.scrollWidth - b.clientWidth;
  });
  ok('large text: the board does not scroll sideways', wide <= 1, String(wide));
  ok('no errors in the console (stand-in)', errors.length === 0, errors.join(' | '));
  await context.close();
}

/* ---------------- 2: the class service cannot be reached */
{
  // port 9 on this computer answers nothing, like a school network that blocks the service
  const { context, page, errors, t, go } = await open(`${BASE}?fresh=1&${COMMON}&api=${encodeURIComponent('http://127.0.0.1:9')}`);
  await go();
  await t('start-go').waitFor();
  const mode = await page.evaluate(() => window.__vsc.account.state.mode);
  ok('blocked service: the account says it is off', mode === 'off', mode);
  ok('blocked service: sign-in is switched off, guest play is not', (await t('start-signin').isDisabled()) && (await t('start-go').isEnabled()));
  ok('blocked service: the start screen says so and offers another try', /cannot be reached/.test((await t('start-note').textContent()) ?? '') && (await t('start-retry').isVisible()));
  await page.screenshot({ path: `${OUT}/check-off-start.png` });
  await t('start-retry').click();
  await page.waitForTimeout(1500);
  ok('blocked service: trying again leaves the screen usable', await t('start-go').isEnabled());
  await t('start-teacher').click();
  await t('teach-unavailable').waitFor();
  await page.screenshot({ path: `${OUT}/check-off-teacher.png` });
  await t('panel-close').click();
  await t('start-go').click();
  await page.waitForTimeout(400);
  await page.keyboard.press('Escape');
  await t('menu-signin').click();
  await t('acct-retry').waitFor();
  await page.screenshot({ path: `${OUT}/check-off-account.png` });
  ok('blocked service: the sign-in panel explains and offers guest play', await t('acct-guest').isVisible());
  await t('acct-guest').click();
  await page.evaluate(() => window.__vsc.game.events.emit('use', 'boards'));
  await t('boards-signin').waitFor();
  ok('blocked service: a guest still sees personal bests', (await t('boards-best').count()) >= 1 && (await t('boards-signin').isDisabled()));
  await page.screenshot({ path: `${OUT}/check-off-boards.png` });
  ok('no errors in the console (blocked service)', errors.length === 0, errors.join(' | '));
  await context.close();
}

/* ---------------- 3: classes kept on this device, through the real account layer */
{
  const { context, page, errors, t, go } = await open(`${BASE}?${COMMON}`);
  await go();
  await page.evaluate(() => localStorage.clear());
  await go();
  await t('start-go').waitFor();
  const mode = await page.evaluate(() => window.__vsc.account.state.mode);
  ok('no service set up: classes are kept on the device', mode === 'device', mode);
  ok('device: the start screen says where classes are kept', /this device only/.test((await t('start-note').textContent()) ?? ''), await t('start-note').textContent());
  // a teacher sets the page up and makes a class
  await t('start-teacher').click();
  await t('teach-setup-pass').waitFor();
  await t('teach-setup-pass').fill('our class 2026');
  await t('teach-setup-pass2').fill('our class 2026');
  await t('teach-setup-go').click();
  await t('teach-create').click();
  await t('teach-code').waitFor();
  const code = (await t('teach-code').textContent()) ?? '';
  ok('teacher: a new class shows a six-character code', /^[A-Z2-9]{6}$/.test(code), code);
  await t('panel-close').click();
  ok('closing the teacher page comes back to the start screen', await t('start-go').isVisible());
  // a student joins it
  await t('start-signin').click();
  await t('acct-code').fill(code.toLowerCase());
  await t('acct-code-go').click();
  await t('acct-nick').first().waitFor();
  ok('an empty class goes straight to picking a nickname', (await t('acct-more').isVisible()) && !(await t('acct-new').isVisible()));
  const nick = await t('acct-nick').first().getAttribute('data-nick');
  await t('acct-nick').first().click();
  await t('acct-pin').fill('8642');
  await t('acct-pin2').fill('8642');
  await t('acct-pin-go').click();
  await t('acct-done').waitFor();
  ok('device: the new player is told to use this device next time', /this device/.test((await t('acct-done-text').textContent()) ?? ''));
  await t('acct-done').click();
  await page.waitForTimeout(500);
  ok('the HUD shows the nickname', ((await t('hud-player').textContent()) ?? '').includes(nick));
  ok('nothing stored on the device holds the PIN', !(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).includes('8642'));
  // the teacher page asks for the passphrase and lists the player
  await page.keyboard.press('Escape');
  await t('menu-signout').click();
  await t('start-teacher').click();
  await t('teach-pass').waitFor();
  await t('teach-pass').fill('not it');
  await t('teach-pass-go').click();
  await t('teach-error').waitFor();
  ok('teacher: a wrong passphrase is refused, with the tries left', /not right/.test((await t('teach-error').textContent()) ?? ''), await t('teach-error').textContent());
  await t('teach-pass').fill('our class 2026');
  await t('teach-pass-go').click();
  await page.locator(`[data-test=teach-class][data-code="${code}"]`).click();
  await page.locator(`[data-test=teach-player][data-nick="${nick}"]`).waitFor();
  await page.screenshot({ path: `${OUT}/check-device-teacher.png` });
  // reset the PIN: the old one stops working, the new one works
  await t('teach-reset').click();
  const fresh = (await t('teach-newpin').textContent()) ?? '';
  ok('teacher: reset gives a four-digit PIN', /^\d{4}$/.test(fresh), fresh);
  await t('panel-close').click();
  await t('start-signin').click();
  ok('the class code is remembered on this device', (await t('acct-code').inputValue()) === code, await t('acct-code').inputValue());
  await t('acct-code-go').click();
  await page.locator(`[data-test=acct-nick][data-nick="${nick}"]`).click();
  if (fresh !== '8642') {
    await t('acct-pin').fill('8642');
    await t('acct-pin-go').click();
    await t('acct-error').waitFor();
    ok('the old PIN no longer works after a reset', /not right/.test((await t('acct-error').textContent()) ?? ''));
  }
  await t('acct-pin').fill(fresh);
  await t('acct-pin-go').click();
  await t('acct-done').waitFor();
  ok('the new PIN signs in', true);
  await t('acct-done').click();
  // a reload keeps the sign-in for this tab and the start screen greets the player
  await go();
  await t('start-go').waitFor();
  const still = await page.evaluate(() => window.__vsc.account.state.player?.nickname ?? null);
  if (still) {
    ok('after a reload the start screen greets the player', ((await t('start-go').textContent()) ?? '').includes(nick) && (await t('start-player').isVisible()) && (await t('start-signout').isVisible()));
    await page.screenshot({ path: `${OUT}/check-device-start-signed.png` });
    await t('start-signout').click();
    await t('start-signin').waitFor();
    ok('sign out on the start screen brings back the two ways in', await t('start-signin').isEnabled());
  } else console.log('note the account layer asks for the PIN again after a reload, so the signed-in start screen was not seen here');
  ok('no errors in the console (device)', errors.length === 0, errors.join(' | '));
  await context.close();
}

await browser.close();
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
