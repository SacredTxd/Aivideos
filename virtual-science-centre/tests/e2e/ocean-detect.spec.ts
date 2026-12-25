// Sonar detection at the dive platform: the station is finished once by hand (wheels, ping key and log keys on the
// console itself) and once with the keyboard alone, and on two phones the console stays clear of the panel and works
// with one finger.
import { expect, test, type Page } from '@playwright/test';
import { mode, open, phase, save, settled, step } from './helpers';

const ID = 'ocean-detect';
const task = (page: Page) => page.locator('[data-test=station-readout]');
const figures = (page: Page) => page.locator('.sd-strip');
type Spot = { x: number; y: number };

/** From the dive platform's side of the ring, a few steps west into it, as a student comes. */
async function walkUp(page: Page): Promise<void> {
  const [x, , z] = await page.evaluate((id) => (window as any).__vsc.stations.find((s: any) => s.id === id).position, ID);
  await page.evaluate(([px, pz]) => (window as any).__vsc.game.player.teleport(px, pz, -Math.PI / 2, 0.3), [x + 3.4, z]);
  await step(page, 0.3);
  await page.locator('#view').focus();
  await page.keyboard.down('KeyW');
  await step(page, 1.2);
  await page.keyboard.up('KeyW');
  await step(page, 0.3);
  await expect(page.locator('[data-test=prompt]')).toBeVisible();
}
async function toTry(page: Page, touch = false): Promise<void> {
  await walkUp(page);
  if (touch) await page.locator('[data-test=prompt]').tap();
  else await page.keyboard.press('KeyE');
  await step(page, 2.5);
  await page.locator('[data-test=station-next]').click();
  await step(page, 1.2);
  expect(await phase(page)).toBe('try');
  await settled(page);
}
/** Points on a wheel's rim, on the screen, from its top round by so many degrees clockwise. */
const rim = (page: Page, wheel: 'head' | 'ring', degrees: number): Promise<Spot[]> =>
  page.evaluate(
    ([w, total]) => {
      const v = (window as any).__vsc;
      const rig = v.hall.rigs['ocean-detect'];
      const V3 = rig.key.position.constructor;
      const [c, a, up] = [new V3(), new V3(), new V3()];
      rig.axis(w, c, a, up);
      const left = a.clone().cross(up);
      const n = Math.ceil(Math.abs(total as number) / 24);
      return Array.from({ length: n + 1 }, (_, i) => {
        const t = (-(total as number) * (i / n) * Math.PI) / 180;
        const p = c.clone().addScaledVector(up, Math.cos(t) * 0.135).addScaledVector(left, Math.sin(t) * 0.135);
        return v.screenAt(p.x, p.y, p.z);
      });
    },
    [wheel, degrees] as const,
  );
const partAt = (page: Page, part: 'key' | 'wreck' | 'shoal' | 'whale'): Promise<Spot> =>
  page.evaluate((n) => {
    const v = (window as any).__vsc;
    const rig = v.hall.rigs['ocean-detect'];
    const o = n === 'key' ? rig.key : rig.pad.children[['wreck', 'shoal', 'whale'].indexOf(n)];
    return v.screenOf(o);
  }, part);
async function turnWheel(page: Page, wheel: 'head' | 'ring', degrees: number): Promise<void> {
  const [first, ...rest] = await rim(page, wheel, degrees);
  await page.mouse.move(first.x, first.y);
  await page.mouse.down();
  for (const p of rest) await page.mouse.move(p.x, p.y);
  await page.mouse.up();
  await step(page, 0.5);
}
async function press(page: Page, part: 'key' | 'wreck' | 'shoal' | 'whale', seconds: number): Promise<void> {
  const p = await partAt(page, part);
  await page.mouse.click(p.x, p.y);
  await step(page, seconds);
}

test('a student finds a wreck, a shoal and a whale by hand', async ({ page }) => {
  const errors = await open(page);
  await toTry(page);
  await expect(page.locator('[data-test=station-next]')).toBeDisabled();

  // the shoal: 20° to the right of west is a third of a turn of the brass wheel
  await turnWheel(page, 'head', 120);
  await expect(figures(page)).toContainText('290°');
  await press(page, 'key', 0.5);
  await expect(figures(page)).toContainText('listening');
  await step(page, 0.3);
  await expect(figures(page)).toContainText('0.60 s');
  await expect(task(page)).toContainText('Ping again');
  await step(page, 1.2);
  await press(page, 'key', 2);
  await expect(task(page)).toContainText('it has not moved');
  // the whole path of the sound first, then half of it: 400 m to one turn of the blue wheel
  await turnWheel(page, 'ring', 810);
  await expect(figures(page)).toContainText('900 m');
  await press(page, 'shoal', 0.5);
  await expect(task(page)).toContainText('out and back');
  await turnWheel(page, 'ring', -405);
  await expect(figures(page)).toContainText('450 m');
  await press(page, 'wreck', 0.5);
  await expect(task(page)).toContainText('weak and spread out');
  await press(page, 'shoal', 0.5);
  await expect(task(page)).toContainText('1 of 3 logged');

  // the wreck: 28° further
  await turnWheel(page, 'head', 168);
  await expect(figures(page)).toContainText('318°');
  await press(page, 'key', 2);
  await press(page, 'key', 2);
  await expect(figures(page)).toContainText('1.20 s');
  await turnWheel(page, 'ring', 405);
  await press(page, 'wreck', 0.5);
  await expect(task(page)).toContainText('2 of 3 logged');

  // the whale, on the other side: it is somewhere else at the second ping
  await turnWheel(page, 'head', -87 * 6);
  await expect(figures(page)).toContainText('231°');
  await press(page, 'key', 2);
  await expect(figures(page)).toContainText('1.12 s');
  await press(page, 'key', 2);
  await expect(figures(page)).toContainText('1.00 s');
  await expect(task(page)).toContainText('it has moved');
  await page.screenshot({ path: test.info().outputPath('whale.png') });
  // 1500 m/s × 1.00 s ÷ 2 = 750 m
  await turnWheel(page, 'ring', -135);
  await expect(figures(page)).toContainText('750 m');
  await press(page, 'whale', 0.5);
  await expect(task(page)).toContainText('All three are in the log');
  await expect(page.locator('[data-test=station-next]')).toBeEnabled();
  await page.screenshot({ path: test.info().outputPath('found.png') });

  // the explanation and both checks
  await page.locator('[data-test=station-next]').click();
  await step(page, 0.3);
  expect(await phase(page)).toBe('explain');
  await expect(page.locator('[data-test=station-explain] li')).toHaveCount(4);
  await expect(page.locator('.st-figure svg')).toBeVisible();
  await page.locator('[data-test=station-next]').click();
  await step(page, 0.2);
  const feedback = page.locator('[data-test=station-feedback]');
  await page.locator('[data-test=answer]').fill('1200');
  await page.locator('[data-test=mark]').click();
  await expect(feedback).toContainText('Not quite');
  await page.locator('[data-test=answer]').fill('600');
  await page.locator('[data-test=answer]').press('Enter');
  await expect(feedback).toContainText('1500 m/s × 0.80 s ÷ 2 = 600 m');
  await page.locator('[data-test=station-check-next]').click();
  await page.locator('[data-test=opt-0]').click();
  await expect(feedback).toContainText('Correct');
  await page.locator('[data-test=station-check-next]').click();
  await step(page, 0.2);
  expect(await phase(page)).toBe('stamp');
  expect((await save(page)).stamps[ID]).toEqual({ firstTry: 1 });
  await page.locator('[data-test=station-next]').click();
  await step(page, 2.5);
  expect(await mode(page)).toBe('explore');
  expect(errors).toEqual([]);
});

test('the keyboard alone does the same', async ({ page }) => {
  const errors = await open(page);
  await toTry(page);
  const key = async (id: string, times = 1, seconds = 0.1) => {
    await page.locator(`[data-test=sim-${id}]`).focus();
    for (let i = 0; i < times; i++) {
      await page.keyboard.press('Enter');
      await step(page, seconds);
    }
  };
  const ping = async () => {
    await key('ping', 1, 2);
  };
  // nothing to log yet
  for (const id of ['log-wreck', 'log-shoal', 'log-whale']) await expect(page.locator(`[data-test=sim-${id}]`)).toBeDisabled();
  await ping();
  await expect(task(page)).toContainText('No echo');
  await key('right', 10);
  await expect(figures(page)).toContainText('320°');
  await ping();
  // one ping cannot tell
  await key('log-wreck', 1, 0.5);
  await expect(task(page)).toContainText('Ping it again');
  await ping();
  await key('ring-100', 10);
  await key('ring-back', 1);
  await expect(figures(page)).toContainText('900 m');
  await key('log-wreck', 1, 0.5);
  await expect(task(page)).toContainText('1 of 3 logged. Wreck: bearing 320°, range 900 m');
  await key('left', 6);
  await ping();
  await ping();
  await key('ring-back', 5);
  await key('ring-10', 5);
  await key('log-shoal', 1, 0.5);
  await expect(task(page)).toContainText('2 of 3 logged');
  await key('left', 12);
  await expect(figures(page)).toContainText('230°');
  await ping();
  await ping();
  await expect(task(page)).toContainText('it has moved');
  const seconds = Number(/([\d.]+)\ss/.exec(await figures(page).innerText())![1]);
  const range = Math.round((1500 * seconds) / 2);
  await key('ring-back', 12);
  await key('ring-100', Math.floor(range / 100));
  await key('ring-10', (range % 100) / 10);
  await key('log-whale', 1, 0.5);
  await expect(task(page)).toContainText('All three are in the log');
  await expect(page.locator('[data-test=station-next]')).toBeEnabled();
  await page.locator('[data-test=station-next]').focus();
  await page.keyboard.press('Enter');
  await step(page, 0.3);
  expect(await phase(page)).toBe('explain');
  expect(errors).toEqual([]);
});

for (const size of [{ width: 360, height: 740 }, { width: 844, height: 390 }]) {
  test.describe(`on a phone, ${size.width} by ${size.height}`, () => {
    test.use({ hasTouch: true, viewport: size });

    test('the console is clear of the panel and works with one finger', async ({ page }) => {
      const errors = await open(page);
      await toTry(page, true);
      const wide = size.width > size.height;
      const dock = (await page.locator('.st-dock').boundingBox())!;
      const cap = (await page.locator('.st-cap').boundingBox())!;
      // everything the hand works lies between the question and the panel
      const parts = [...(await rim(page, 'head', 345)), ...(await rim(page, 'ring', 345)), ...(await Promise.all((['key', 'wreck', 'shoal', 'whale'] as const).map((n) => partAt(page, n))))];
      for (const p of parts) {
        expect(p.x).toBeGreaterThan(0);
        expect(p.x).toBeLessThan(wide ? dock.x : size.width);
        expect(p.y).toBeGreaterThan(cap.y + cap.height);
        expect(p.y).toBeLessThan(wide ? size.height : dock.y);
      }
      // all nine buttons are big enough for a finger, and none lies on another or under Continue. On an upright phone they
      // may stand in a row that slides: then each can be brought into view, clear of Continue
      const go = (await page.locator('.st-dock .st-go').boundingBox())!;
      const boxes = [];
      for (const b of await page.locator('.st-ctl').all()) {
        if (await page.locator('.st-dock.is-sliding').count()) {
          await b.scrollIntoViewIfNeeded();
          await expect(b).toBeInViewport({ ratio: 0.9 });
          const p = (await b.boundingBox())!;
          expect(p.x + p.width).toBeLessThanOrEqual(go.x + 0.5);
          expect(Math.min(p.width, p.height)).toBeGreaterThanOrEqual(43.9);
        } else boxes.push((await b.boundingBox())!);
      }
      expect(await page.locator('.st-ctl').count()).toBe(9);
      boxes.push(go);
      for (const [i, a] of boxes.entries()) {
        expect(Math.min(a.width, a.height)).toBeGreaterThanOrEqual(43.9);
        expect(a.y + a.height).toBeLessThanOrEqual(size.height);
        for (const b of boxes.slice(i + 1)) expect(a.x + a.width <= b.x + 0.5 || b.x + b.width <= a.x + 0.5 || a.y + a.height <= b.y + 0.5 || b.y + b.height <= a.y + 0.5).toBe(true);
      }

      const cdp = await page.context().newCDPSession(page);
      const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', p?: Spot) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
      const turn = async (wheel: 'head' | 'ring', degrees: number) => {
        const [first, ...rest] = await rim(page, wheel, degrees);
        await touch('touchStart', first);
        for (const p of rest) await touch('touchMove', p);
        await touch('touchEnd');
        await step(page, 0.5);
      };
      const tap = async (part: 'key' | 'wreck' | 'shoal' | 'whale', seconds: number) => {
        const p = await partAt(page, part);
        await page.touchscreen.tap(p.x, p.y);
        await step(page, seconds);
      };
      await turn('head', 120);
      await expect(figures(page)).toContainText('290°');
      await tap('key', 2);
      await tap('key', 2);
      await expect(task(page)).toContainText('it has not moved');
      await turn('ring', 405);
      await expect(figures(page)).toContainText('450 m');
      // the three keys are close together: each tap reaches the one under the finger
      await tap('whale', 0.5);
      await expect(task(page)).toContainText('same place at both pings');
      await tap('wreck', 0.5);
      await expect(task(page)).toContainText('A steel hull gives');
      await tap('shoal', 0.5);
      await expect(task(page)).toContainText('1 of 3 logged. Shoal of fish: bearing 290°, range 450 m');
      await page.screenshot({ path: test.info().outputPath('phone.png') });
      expect(errors).toEqual([]);
    });
  });
}
