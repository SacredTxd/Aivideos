// Sign-in, cloud saves and leaderboards against a real sign-in service running on this computer
// (section 19 of the brief). The service is started by the Playwright config with an empty database.
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { mode, save, step } from './helpers';

const API = process.env.E2E_API ?? 'http://127.0.0.1:8787';
const PASSPHRASE = process.env.E2E_PASSPHRASE ?? 'e2e test passphrase';
/** the start screen, with the game stepped by the test, storage on, and the sign-in service on this computer */
const WITH_API = `/?manual=1&intro=1&q=low&api=${encodeURIComponent(API)}`;
/** the six kinds of thing section 19 lets a request carry, and nothing else */
const ALLOWED = new Set(['classCode', 'nickname', 'pin', 'save', 'token', 'board', 'passphrase']);
const SAVE_FIELDS = ['badges', 'halls', 'look', 'quests', 'scores', 'seen', 'stamps', 'v', 'xp'];

async function newClass(request: APIRequestContext): Promise<string> {
  const res = await request.post(`${API}/teacher/create`, { data: { passphrase: PASSPHRASE } });
  expect(res.status()).toBe(200);
  return (await res.json()).classCode;
}

interface Sent {
  path: string;
  body: Record<string, unknown>;
}

async function openAt(page: Page, url: string): Promise<{ errors: string[]; sent: Sent[] }> {
  const errors: string[] = [];
  const sent: Sent[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push(m.text());
  });
  page.on('request', (r) => {
    if (r.url().startsWith(API) && r.method() === 'POST') sent.push({ path: new URL(r.url()).pathname.slice(1), body: r.postDataJSON() ?? {} });
  });
  await page.goto(url);
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 120_000 });
  await page.waitForFunction(() => (window as any).__vsc.account.state.ready, null, { timeout: 30_000 });
  await step(page, 0.3);
  return { errors, sent };
}

/** From the start screen: make a new player in the class and return its nickname. */
async function register(page: Page, classCode: string, pin: string): Promise<string> {
  await page.locator('[data-test=start-signin]').click();
  await page.locator('[data-test=acct-code]').fill(classCode.toLowerCase());
  await page.locator('[data-test=acct-code-go]').click();
  const fresh = page.locator('[data-test=acct-new]');
  const choice = page.locator('[data-test=acct-nick]').first();
  // a class that already has players asks who you are first
  await expect(fresh.or(choice).first()).toBeVisible();
  if (await fresh.isVisible()) await fresh.click();
  await expect(page.locator('[data-test=acct-more]')).toBeVisible();
  const nickname = (await choice.getAttribute('data-nick'))!;
  expect(nickname).toMatch(/^[A-Z][a-z]+ [A-Z][a-z]+ \d\d$/);
  await choice.click();
  await page.locator('[data-test=acct-pin]').fill(pin);
  await page.locator('[data-test=acct-pin2]').fill(pin);
  await page.locator('[data-test=acct-pin-go]').click();
  await page.locator('[data-test=acct-done]').click();
  return nickname;
}

/** From the start screen: sign in as a player the class already has. */
async function signIn(page: Page, classCode: string, nickname: string, pin: string): Promise<void> {
  await page.locator('[data-test=start-signin]').click();
  await page.locator('[data-test=acct-code]').fill(classCode);
  await page.locator('[data-test=acct-code-go]').click();
  await page.locator(`[data-test=acct-nick][data-nick="${nickname}"]`).click();
  await page.locator('[data-test=acct-pin]').fill(pin);
  await page.locator('[data-test=acct-pin-go]').click();
}

/** Leave the start screen, if it is showing, and stand on the campus. */
async function play(page: Page): Promise<void> {
  const go = page.locator('[data-test=start-go]');
  if (await go.isVisible().catch(() => false)) await go.click();
  // the first time, everybody makes their character before they go in
  const made = page.locator('[data-test=look-done]');
  if (await made.isVisible().catch(() => false)) await made.click();
  await step(page, 0.3);
  expect(await mode(page)).toBe('explore');
}

/** Do the seesaw station from start to stamp, every check right first time, through the game's own steps. */
async function earnStamp(page: Page): Promise<void> {
  await page.evaluate(() => {
    const v = (window as any).__vsc;
    const s = v.stations.find((x: any) => x.id === 'campus-seesaw');
    v.game.player.teleport(s.position[0], s.position[2], 0);
  });
  await step(page, 0.4);
  await expect(page.locator('[data-test=prompt]')).toContainText('station');
  await page.keyboard.press('KeyE');
  await step(page, 2.5);
  await page.locator('[data-test=station-next]').click();
  await step(page, 1.5);
  for (let i = 0; i < 10; i++) await page.locator('[data-test=sim-in]').click();
  await step(page, 5);
  await expect(page.locator('[data-test=station-readout]')).toContainText('Balanced');
  await page.locator('[data-test=station-next]').click();
  await step(page, 0.3);
  await page.locator('[data-test=station-next]').click();
  await step(page, 0.2);
  await page.locator('[data-test=answer]').fill('300');
  await page.locator('[data-test=mark]').click();
  await page.locator('[data-test=station-check-next]').click();
  await page.locator('[data-test=opt-0]').click();
  await page.locator('[data-test=station-check-next]').click();
  await step(page, 0.2);
  await expect(page.locator('[data-test=station-stamp]')).toBeVisible();
  await page.locator('[data-test=station-next]').click();
  await step(page, 2.5);
  expect(await mode(page)).toBe('explore');
}

const synced = (page: Page) => page.waitForFunction(() => (window as any).__vsc.account.state.sync === 'saved', null, { timeout: 20_000 });

test('sign in with a class code, earn a stamp, and find it from a fresh browser', async ({ page, browser, request }) => {
  const classCode = await newClass(request);
  const first = await openAt(page, WITH_API);
  await expect(page.locator('[data-test=start-signin]')).toBeEnabled();
  const nickname = await register(page, classCode, '4821');
  await play(page);
  await expect(page.locator('[data-test=hud-player]')).toContainText(nickname);
  await earnStamp(page);
  expect((await save(page)).stamps['campus-seesaw']).toEqual({ firstTry: 2 });
  await synced(page);

  // every request carried only fields from the list, and the save only progress
  expect(first.sent.map((s) => s.path)).toEqual(expect.arrayContaining(['health', 'class/check', 'nicknames', 'register', 'save']));
  for (const { path, body } of first.sent) {
    for (const key of Object.keys(body)) expect(ALLOWED, `${path} sent "${key}"`).toContain(key);
    if (body.save) expect(Object.keys(body.save as object).sort()).toEqual(SAVE_FIELDS);
    expect(JSON.stringify(body)).not.toMatch(/"(settings|volume|userAgent|email|name|school)"/i);
  }
  expect(first.errors).toEqual([]);

  // a fresh browser: nothing stored, the same class code, nickname and PIN
  const other = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page2 = await other.newPage();
  const second = await openAt(page2, WITH_API);
  await page2.locator('[data-test=start-signin]').click();
  await page2.locator('[data-test=acct-code]').fill(classCode);
  await page2.locator('[data-test=acct-code-go]').click();
  await page2.locator(`[data-test=acct-nick][data-nick="${nickname}"]`).click();
  // a wrong PIN first: refused, with the tries left
  await page2.locator('[data-test=acct-pin]').fill('0000');
  await page2.locator('[data-test=acct-pin-go]').click();
  await expect(page2.locator('[data-test=acct-error]')).toContainText('4');
  expect(await page2.evaluate(() => (window as any).__vsc.account.state.player)).toBeNull();
  await page2.locator('[data-test=acct-pin]').fill('4821');
  await page2.locator('[data-test=acct-pin-go]').click();
  await page2.waitForFunction(() => (window as any).__vsc.account.state.player !== null);
  const found = await save(page2);
  expect(found.stamps['campus-seesaw']).toEqual({ firstTry: 2 });
  expect(found.xp).toBe(20);
  const done = page2.locator('[data-test=acct-done]');
  if (await done.isVisible().catch(() => false)) await done.click();
  await play(page2);
  // the world agrees with the progress that arrived: the station is marked as done
  await page2.evaluate(() => {
    const v = (window as any).__vsc;
    const s = v.stations.find((x: any) => x.id === 'campus-seesaw');
    v.game.player.teleport(s.position[0], s.position[2], 0);
  });
  await step(page2, 0.4);
  await expect(page2.locator('[data-test=prompt]')).toContainText('Do the station again');

  // the class leaderboard shows the nickname and the XP, and marks the player's own row
  await page2.evaluate(() => (window as any).__vsc.game.events.emit('use', 'boards'));
  const row = page2.locator(`[data-test=boards-row][data-nick="${nickname}"]`);
  await expect(row).toContainText('20');
  await expect(row).toHaveAttribute('data-me', '1');
  expect(second.errors).toEqual([]);
  await other.close();
});

test('a class leaderboard ranks classmates by nickname only', async ({ page, request }) => {
  const classCode = await newClass(request);
  // two classmates, made straight through the service, with scores of their own
  const mates = [
    { nickname: 'Curious Otter 42', score: 75 },
    { nickname: 'Brave Tapir 77', score: 120 },
  ];
  for (const m of mates) {
    const res = await request.post(`${API}/register`, { data: { classCode, nickname: m.nickname, pin: '1234', save: { v: 1, stamps: { 'campus-seesaw': { firstTry: 1 } }, scores: { 'balance-rush': m.score } } } });
    expect(res.status()).toBe(200);
  }
  const { errors } = await openAt(page, WITH_API);
  await signIn(page, classCode, 'Curious Otter 42', '1234');
  await page.waitForFunction(() => (window as any).__vsc.account.state.player !== null);
  const done = page.locator('[data-test=acct-done]');
  if (await done.isVisible().catch(() => false)) await done.click();
  await play(page);
  await page.evaluate(() => (window as any).__vsc.game.events.emit('use', 'boards'));
  await page.locator('[data-test=boards-tab][data-board="balance-rush"]').click();
  const rows = page.locator('[data-test=boards-row]');
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText('Brave Tapir 77');
  await expect(rows.nth(0)).toContainText('120');
  await expect(rows.nth(1)).toContainText('Curious Otter 42');
  await expect(rows.nth(1)).toHaveAttribute('data-me', '1');
  await page.screenshot({ path: test.info().outputPath('board.png') });
  expect(errors).toEqual([]);
});

test('guest mode works with the sign-in service blocked', async ({ page }) => {
  // every request to the service fails, as on a school network that blocks it
  await page.route(`${API}/**`, (route) => route.abort());
  const { errors } = await openAt(page, WITH_API);
  expect(await page.evaluate(() => (window as any).__vsc.account.state.mode)).toBe('off');
  await expect(page.locator('[data-test=start-signin]')).toBeDisabled();
  await play(page);
  await earnStamp(page);
  const s = await save(page);
  expect(s.stamps['campus-seesaw']).toEqual({ firstTry: 2 });
  expect(s.xp).toBe(20);
  // the guest's progress is on this device: it is there after a reload
  await page.reload();
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 120_000 });
  expect((await save(page)).stamps['campus-seesaw']).toEqual({ firstTry: 2 });
  await expect(page.locator('[data-test=start-progress]')).toContainText('1 stamp');
  expect(errors).toEqual([]);
});

test('a guest who signs in later keeps the progress, and classes can live on the device alone', async ({ page }) => {
  // no service at all: the page keeps classes in this browser's own storage
  const { errors } = await openAt(page, '/?manual=1&intro=1&q=low');
  expect(await page.evaluate(() => (window as any).__vsc.account.state.mode)).toBe('device');
  await play(page);
  await earnStamp(page);
  // a teacher makes a class on this device
  const classCode: string = await page.evaluate(async () => {
    const t = (window as any).__vsc.account.teacher;
    await t.setup('a passphrase for this device');
    return (await t.create('a passphrase for this device')).value;
  });
  await page.keyboard.press('Escape');
  await page.locator('[data-test=menu-signin]').click();
  await page.locator('[data-test=acct-code]').fill(classCode);
  await page.locator('[data-test=acct-code-go]').click();
  const fresh = page.locator('[data-test=acct-new]');
  if (await fresh.isVisible().catch(() => false)) await fresh.click();
  await page.locator('[data-test=acct-nick]').first().click();
  await page.locator('[data-test=acct-pin]').fill('1357');
  await page.locator('[data-test=acct-pin2]').fill('1357');
  await page.locator('[data-test=acct-pin-go]').click();
  await page.waitForFunction(() => (window as any).__vsc.account.state.player !== null);
  expect((await save(page)).stamps['campus-seesaw']).toEqual({ firstTry: 2 });
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }));
  expect(stored).not.toContain('1357');
  expect(errors).toEqual([]);
});
