// Walks the sign-in wizard, the leaderboards and the teacher page against the stand-in account (?account=fake)
// at three sizes, and saves a screenshot of each step for checking by eye. Not part of the test suite.
// usage: node dev/account-shots.mjs [desktop|phone|land ...]
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const BASE = process.env.BASE ?? 'http://127.0.0.1:5173/';
const URL = `${BASE}?account=fake&fresh=1&q=low&world=grey&avatar=stub`;
const OUT = 'shots/account';
const SIZES = {
  desktop: { viewport: { width: 1280, height: 720 } },
  phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
  land: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true },
};

mkdirSync(OUT, { recursive: true });
const want = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const problems = [];

for (const [name, size] of Object.entries(SIZES)) {
  if (want.length && !want.includes(name)) continue;
  const context = await browser.newContext({ ...size, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.on('console', (m) => m.type() === 'error' && problems.push(`${name}: ${m.text()}`));
  page.on('pageerror', (e) => problems.push(`${name}: ${e}`));
  const t = (id) => page.locator(`[data-test=${id}]`);
  let n = 0;
  const shot = async (file) => {
    await page.waitForTimeout(450);
    // anything that sticks out of the window, or a panel whose content is cut off without a scrollbar, is a problem
    const cut = await page.evaluate(() => {
      const out = [];
      const panel = document.querySelector('.vsc-panel');
      if (!panel) return out;
      const w = innerWidth;
      const hgt = innerHeight;
      for (const el of panel.querySelectorAll('button, input, h3, p, li, strong')) {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        if (r.left < -1 || r.right > w + 1) out.push(`${el.dataset.test ?? el.tagName} sticks out sideways (${Math.round(r.left)}..${Math.round(r.right)})`);
      }
      const body = panel.querySelector('.vsc-panel-body');
      const pr = panel.getBoundingClientRect();
      if (pr.bottom > hgt + 1 || pr.top < -1) out.push(`panel taller than the window (${Math.round(pr.top)}..${Math.round(pr.bottom)} of ${hgt})`);
      if (body && body.scrollWidth > body.clientWidth + 1) out.push(`panel body scrolls sideways (${body.scrollWidth} > ${body.clientWidth})`);
      return out;
    });
    for (const c of cut) problems.push(`${name} ${file}: ${c}`);
    await page.screenshot({ path: `${OUT}/${name}-${String(++n).padStart(2, '0')}-${file}.png` });
  };
  const openMenu = async () => {
    await t('hud-menu').click();
    await t('menu-resume').waitFor();
  };

  await page.goto(URL);
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 120000 });
  await t('start-go').waitFor();
  await shot('start-guest');

  /* ---- sign in as a returning player, with a wrong code, wrong PINs and a lock on the way */
  await t('start-signin').click();
  await shot('code');
  await t('acct-code').fill('abc');
  await t('acct-code-go').click();
  await shot('code-short');
  await t('acct-code').fill('zzzzzz');
  await t('acct-code-go').click();
  await t('acct-error').waitFor();
  await shot('code-unknown');
  await t('acct-code').fill('test 42');
  await page.keyboard.press('Enter');
  await t('acct-new').waitFor();
  await shot('who');
  const nicks = await t('acct-nick').evaluateAll((els) => els.map((e) => e.dataset.nick));
  await t('acct-nick').nth(0).click();
  await shot('pin');
  await t('acct-pin').pressSequentially('12ab9');
  if ((await t('acct-pin').inputValue()) !== '129') problems.push(`${name}: PIN box kept a non-digit (${await t('acct-pin').inputValue()})`);
  await t('acct-pin').fill('0000');
  await t('acct-pin-go').click();
  await t('acct-error').waitFor();
  await shot('pin-wrong');
  for (let i = 0; i < 4; i++) {
    await t('acct-pin').fill('0000');
    await t('acct-pin-go').click();
    await page.waitForTimeout(300);
  }
  await t('acct-wait').waitFor();
  if (!(await t('acct-pin-go').isDisabled())) problems.push(`${name}: sign-in button not disabled while locked`);
  await shot('pin-locked');
  await t('acct-back').click();
  await t('acct-nick').nth(1).click();
  await t('acct-pin').fill('1234');
  await page.keyboard.press('Enter');
  await t('acct-done').waitFor();
  await shot('done-returning');
  await t('acct-done').click();
  await page.waitForTimeout(600);
  if (await t('start-go').isVisible()) problems.push(`${name}: came back to the start screen after signing in`);
  if (!(await t('hud-player').textContent()).includes(nicks[1])) problems.push(`${name}: HUD does not show ${nicks[1]}`);
  await shot('hud-signed');

  /* ---- class leaderboards */
  await page.evaluate(() => window.__vsc.game.events.emit('use', 'boards'));
  await t('boards-row').first().waitFor();
  await shot('boards-xp');
  await page.locator('[data-test=boards-tab][data-board="balance-rush"]').click();
  await page.waitForTimeout(400);
  await shot('boards-game');
  await t('boards-refresh').click();
  await t('panel-close').click();

  /* ---- menu, settings and passport when signed in */
  await openMenu();
  await shot('menu-signed');
  await t('menu-settings').click();
  await t('set-class-progress').scrollIntoViewIfNeeded();
  if (await t('set-reset').count()) problems.push(`${name}: reset offered while signed in`);
  await shot('settings-signed');
  await t('panel-close').click();
  await page.evaluate(() => {
    const s = window.__vsc.store;
    s.data.scores['balance-rush'] = 80;
    s.data.stamps['campus-seesaw'] = { firstTry: 2 };
    s.save();
  });
  await openMenu();
  await t('menu-passport').click();
  await page.locator('[data-test=game-balance-rush]').scrollIntoViewIfNeeded();
  await shot('passport-games');
  await t('panel-close').click();
  await openMenu();
  await t('menu-signout').click();
  await t('start-signin').waitFor();
  await shot('start-after-signout');

  /* ---- a new player */
  await t('start-signin').click();
  if ((await t('acct-code').inputValue()) !== 'TEST42') problems.push(`${name}: class code not remembered (${await t('acct-code').inputValue()})`);
  await t('acct-code-go').click();
  await t('acct-new').waitFor();
  if (!(await t('acct-nick').first().getAttribute('class')).includes('is-last')) problems.push(`${name}: remembered nickname is not first`);
  await shot('who-remembered');
  await t('acct-new').click();
  await t('acct-nick').first().waitFor();
  await shot('new-nicks');
  const before = await t('acct-nick').evaluateAll((els) => els.map((e) => e.dataset.nick).join());
  await t('acct-more').click();
  await page.waitForTimeout(500);
  const after = await t('acct-nick').evaluateAll((els) => els.map((e) => e.dataset.nick).join());
  if (before === after) problems.push(`${name}: "Show three more" gave the same nicknames`);
  const mine = await t('acct-nick').first().getAttribute('data-nick');
  await t('acct-nick').first().click();
  await t('acct-pin').fill('2468');
  await t('acct-pin2').fill('2467');
  await t('acct-pin-go').click();
  await shot('newpin-mismatch');
  await t('acct-pin2').fill('2468');
  await t('acct-pin-go').click();
  await t('acct-done').waitFor();
  await shot('done-new');
  await t('acct-done').click();
  await page.waitForTimeout(500);
  if (!(await t('hud-player').textContent()).includes(mine)) problems.push(`${name}: HUD does not show the new player ${mine}`);
  // the start screen of a signed-in player (the stand-in forgets on reload, so sign out and in behind the screen)
  await openMenu();
  await t('menu-signout').click();
  await t('start-signin').waitFor();
  await page.evaluate((nick) => window.__vsc.account.signIn('TEST42', nick, '2468'), mine);
  await t('start-player').waitFor();
  await shot('start-signed');
  await t('start-signout').click();
  await t('start-signin').waitFor();

  /* ---- a guest's leaderboards */
  await t('start-go').click();
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const s = window.__vsc.store;
    s.data.scores['balance-rush'] = 45;
    s.save();
    window.__vsc.game.events.emit('use', 'boards');
  });
  await t('boards-signin').waitFor();
  await shot('boards-guest');
  await t('panel-close').click();

  /* ---- the teacher page */
  await openMenu();
  await t('menu-signin').click();
  await t('acct-teacher').click();
  await t('teach-setup-pass').waitFor();
  await shot('teach-setup');
  await t('teach-setup-pass').fill('abc');
  await t('teach-setup-go').click();
  await shot('teach-setup-short');
  await t('teach-setup-pass').fill('classroom one');
  await t('teach-setup-pass2').fill('classroom one');
  await t('teach-setup-go').click();
  await t('teach-create').waitFor();
  await shot('teach-classes');
  await t('teach-create').click();
  await t('teach-code').waitFor();
  const made = await t('teach-code').textContent();
  await shot('teach-new-class');
  await t('teach-back').click();
  await page.locator('[data-test=teach-class][data-code="TEST42"]').click();
  await t('teach-player').first().waitFor();
  await shot('teach-class');
  const row = t('teach-player').first();
  const gone = await row.getAttribute('data-nick');
  await row.locator('[data-test=teach-reset]').click();
  await t('teach-newpin').waitFor();
  if (!/^\d{4}$/.test(await t('teach-newpin').textContent())) problems.push(`${name}: new PIN is not four digits`);
  await row.scrollIntoViewIfNeeded();
  await shot('teach-newpin');
  await t('teach-newpin-ok').click();
  await row.locator('[data-test=teach-remove]').click();
  await shot('teach-remove-ask');
  await t('teach-cancel').click();
  await row.locator('[data-test=teach-remove]').click();
  await t('teach-remove-yes').click();
  await t('teach-note').waitFor();
  if (await page.locator(`[data-test=teach-player][data-nick="${gone}"]`).count()) problems.push(`${name}: ${gone} still listed after removal`);
  await shot('teach-removed');
  await t('teach-delete').scrollIntoViewIfNeeded();
  await t('teach-delete').click();
  await t('teach-delete-yes').scrollIntoViewIfNeeded();
  await shot('teach-delete-ask');
  await t('teach-delete-yes').click();
  await t('teach-create').waitFor();
  if (await page.locator('[data-test=teach-class][data-code="TEST42"]').count()) problems.push(`${name}: TEST42 still listed after deletion`);
  if (!(await page.locator(`[data-test=teach-class][data-code="${made}"]`).count())) problems.push(`${name}: the new class ${made} is not listed`);
  await shot('teach-deleted');
  await t('panel-close').click();
  // the passphrase is asked for again each time the page is opened
  await openMenu();
  await t('menu-signin').click();
  await t('acct-teacher').click();
  await t('teach-pass').waitFor();
  await t('teach-pass').fill('wrong one');
  await t('teach-pass-go').click();
  await t('teach-error').waitFor();
  await shot('teach-pass-wrong');
  await t('teach-pass').fill('classroom one');
  await page.keyboard.press('Enter');
  await t('teach-create').waitFor();
  await t('panel-close').click();

  await context.close();
  console.log(`${name}: ${n} screenshots`);
}
await browser.close();
console.log(problems.length ? `PROBLEMS\n${problems.join('\n')}` : 'no problems found');
process.exit(problems.length ? 1 : 0);
