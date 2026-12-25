// The same slice on a tablet with touch: the on-screen interact button, the dialogue button and the station's own buttons.
// Then a phone held on its side, the shortest screen the centre is laid out for: everything pressed must be in view.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { beamPoint, heavyCrate, heavyDistance, mode, open, phase, placeOnRing, save, settled, step, talkTo, walkToRing } from './helpers';

test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });

test('on a touch tablet the on-screen buttons run the quest and the station', async ({ page }) => {
  const errors = await open(page);
  // touch layout: a jump button, and an interact button in place of the key hint
  await expect(page.locator('[data-test=hud-jump]')).toBeVisible();
  await talkTo(page, 'guide', 'button');
  expect((await save(page)).quests.balance).toMatchObject({ status: 'active', step: 0 });

  await walkToRing(page, 'campus-seesaw');
  const prompt = page.locator('[data-test=prompt]');
  await expect(prompt).toContainText('Start the station');
  await expect(prompt.locator('.vsc-kbd')).toHaveCount(0);
  const box = await prompt.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(44);
  await prompt.tap();
  await step(page, 2.5);
  expect(await mode(page)).toBe('station');
  await page.locator('[data-test=station-next]').tap();
  await step(page, 1);
  for (let i = 0; i < 10; i++) await page.locator('[data-test=sim-in]').tap();
  await step(page, 5);
  await expect(page.locator('[data-test=station-readout]')).toContainText('Balanced');
  await page.locator('[data-test=station-next]').tap();
  await page.locator('[data-test=station-next]').tap();
  await page.locator('[data-test=answer]').fill('300');
  await page.locator('[data-test=mark]').tap();
  await page.locator('[data-test=station-check-next]').tap();
  await page.locator('[data-test=opt-0]').tap();
  await page.locator('[data-test=station-check-next]').tap();
  await step(page, 0.2);
  expect(await phase(page)).toBe('stamp');
  await page.locator('[data-test=station-next]').tap();
  await step(page, 2.5);
  expect(await mode(page)).toBe('explore');
  const s = await save(page);
  expect(s.stamps['campus-seesaw']).toEqual({ firstTry: 2 });
  expect(s.xp).toBe(20);
  expect(errors).toEqual([]);
});

test('the quest list folds away at a tap, and says so when a quest has moved on meanwhile', async ({ page }) => {
  const errors = await open(page);
  await talkTo(page, 'guide', 'button');
  const quests = page.locator('[data-test=hud-quests]');
  const list = page.locator('#hud-quest-list');
  const fold = page.locator('[data-test=quests-fold]');
  await expect(list).toContainText('Balance the seesaw');
  await expect(fold).toHaveAttribute('aria-expanded', 'true');
  const opened = (await quests.boundingBox())!;
  await fold.tap();
  await expect(fold).toHaveAttribute('aria-expanded', 'false');
  await expect(list).toBeHidden();
  const folded = (await quests.boundingBox())!;
  expect(folded.height).toBeLessThan(opened.height * 0.6);
  expect(folded.height).toBeGreaterThanOrEqual(44); // still big enough for a finger
  await expect(fold).toContainText('1');
  expect((await save(page)).settings.foldQuests).toBe(true);
  await expect(quests).not.toHaveClass(/is-fresh/);
  await page.evaluate(() => {
    const { store } = (window as any).__vsc;
    store.data.quests.balance.step = 1;
    store.save();
  });
  await expect(quests).toHaveClass(/is-fresh/);
  await expect(list).toBeHidden();
  await fold.tap();
  await expect(list).toBeVisible();
  await expect(quests).not.toHaveClass(/is-fresh/);
  expect(errors).toEqual([]);
});

test('in a game on foot the thumb stick walks, as it does outside', async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() => (window as any).__vsc.game.returnToMini('island-dash'));
  await step(page, 2.5);
  expect(await mode(page)).toBe('minigame');
  await page.locator('[data-test=mini-start]').tap();
  await step(page, 1);
  const at = () => page.evaluate(() => (({ x, z }) => ({ x, z }))((window as any).__vsc.game.player.position));
  const from = await at();
  // a thumb put down low on the left and pushed up
  const thumb = (type: string, y: number) => page.evaluate(([t, py]) => document.getElementById('view')!.dispatchEvent(new PointerEvent(t as string, { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: 160, clientY: py as number, bubbles: true })), [type, y] as const);
  await thumb('pointerdown', 600);
  await thumb('pointermove', 550);
  // (the stick itself has no size: its knob is what is seen)
  await expect(page.locator('#stick i')).toBeVisible();
  await step(page, 1.5);
  await thumb('pointerup', 550);
  const to = await at();
  expect(Math.hypot(to.x - from.x, to.z - from.z)).toBeGreaterThan(2);
  await expect(page.locator('#stick i')).toBeHidden();
  expect(errors).toEqual([]);
});

test('with one thumb on the stick the student runs, and jumps when the other thumb taps the button', async ({ page }) => {
  const errors = await open(page);
  // real fingers, two at a time, as the screen reports them; a touchEnd lifts them all, one by one, the lowest number first
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...points: { x: number; y: number; id: number }[]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  const player = () => page.evaluate(() => (({ speed, grounded, position }) => ({ speed, grounded, x: position.x, y: position.y, z: position.z }))((window as any).__vsc.game.player));
  const middle = async (test: string, id: number) => {
    const box = (await page.locator(`[data-test=${test}]`).boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2, id };
  };
  const thumb = { x: 160, y: 560, id: 5 };
  const run = async () => {
    await page.evaluate(() => (window as any).__vsc.game.player.teleport(0, 10, 0));
    await step(page, 0.3);
    await touch('touchStart', { ...thumb, y: 600 });
    await touch('touchMove', thumb);
    await step(page, 1.2);
    return player();
  };
  const running = await run();
  expect(running.speed).toBeGreaterThan(5);

  await touch('touchStart', thumb, await middle('hud-jump', 1));
  await step(page, 0.2);
  const up = await player();
  expect(up.grounded).toBe(false);
  expect(up.y - running.y).toBeGreaterThan(0.5);
  expect(up.speed).toBeGreaterThan(5);
  await step(page, 0.8);
  // one tap is one jump, and the run goes on
  const down = await player();
  expect(down.grounded).toBe(true);
  expect(down.speed).toBeGreaterThan(5);
  await touch('touchEnd');
  await step(page, 1);
  expect((await player()).grounded).toBe(true);

  // any other button answers the second thumb as well
  await run();
  await touch('touchStart', thumb, await middle('hud-map', 1));
  await touch('touchEnd');
  await expect(page.locator('.vsc-modal')).toBeVisible();
  expect(errors).toEqual([]);
});

test.describe('on a phone held upright', () => {
  test.use({ hasTouch: true, viewport: { width: 411, height: 736 } });

  test('two fingers look closer at an exhibit that can still be handled, and the button shows the whole of it again', async ({ page }) => {
    const errors = await open(page);
    await walkToRing(page, 'campus-seesaw');
    await page.locator('[data-test=prompt]').tap();
    await step(page, 2.5);
    const closer = page.locator('[data-test=station-closer]');
    const tip = page.locator('[data-test=station-tip]');
    await expect(closer).toBeHidden(); // the question comes first
    await page.locator('[data-test=station-next]').tap();
    await step(page, 1.5);
    await expect(closer).toBeVisible();
    await expect(tip).toBeVisible();
    await settled(page);
    const metre = async () => Math.hypot(...(await Promise.all([beamPoint(page, 1), beamPoint(page, 2)]).then(([a, b]) => [a.x - b.x, a.y - b.y] as const)));
    const whole = await metre();
    const crate = await heavyCrate(page);

    // two fingers come down on the crate and move apart: it grows between them, and is not moved itself
    const cdp = await page.context().newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...points: { x: number; y: number; id: number }[]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
    const two = (apart: number) => [{ x: crate.x - apart / 2, y: crate.y, id: 1 }, { x: crate.x + apart / 2, y: crate.y, id: 2 }];
    await touch('touchStart', two(20)[0]);
    await touch('touchStart', ...two(20));
    for (let i = 1; i <= 5; i++) await touch('touchMove', ...two(20 + 6 * i));
    await touch('touchEnd');
    await step(page, 0.1);
    await settled(page);
    expect((await metre()) / whole).toBeGreaterThan(1.8);
    const near = await heavyCrate(page);
    expect(Math.hypot(near.x - crate.x, near.y - crate.y)).toBeLessThan(8);
    expect(await heavyDistance(page)).toBeCloseTo(2, 5);
    await expect(tip).toBeHidden();
    expect((await save(page)).settings.knowsCloser).toBe(true);

    // one finger on the crate still moves the crate
    const [from, to] = [await beamPoint(page, 2), await beamPoint(page, 1)];
    await touch('touchStart', { ...near, id: 1 });
    for (let i = 1; i <= 6; i++) {
      await touch('touchMove', { x: near.x + ((to.x - from.x) * i) / 6, y: near.y + ((to.y - from.y) * i) / 6, id: 1 });
      await step(page, 0.05);
    }
    await touch('touchEnd');
    expect(await heavyDistance(page)).toBeCloseTo(1, 5);

    await closer.tap();
    await settled(page);
    expect(await metre()).toBeCloseTo(whole, 0);
    expect(errors).toEqual([]);
  });
});

test.describe('on a small phone held upright', () => {
  const size = { width: 360, height: 640 };
  test.use({ hasTouch: true, viewport: size });

  test('a station with many buttons has them in one row that slides, so that the exhibit keeps the screen', async ({ page }) => {
    const errors = await open(page);
    await placeOnRing(page, 'rocket-heat-shield'); // up on the launch tower
    await page.locator('[data-test=prompt]').tap();
    await step(page, 2.5);
    await page.locator('[data-test=station-next]').tap();
    await step(page, 1.5);
    await settled(page);
    const dock = page.locator('.st-dock');
    await expect(dock).toHaveClass(/is-sliding/);
    expect((await dock.boundingBox())!.height).toBeLessThan(size.height * 0.47);
    // Continue is an arrow until it can be pressed, and still says what it is
    const go = page.getByRole('button', { name: 'Continue' });
    await expect(go).toBeDisabled();
    const end = (await go.boundingBox())!;
    expect(Math.min(end.width, end.height)).toBeGreaterThanOrEqual(43.9);
    const row = page.locator('.st-ctls');
    const at = () => row.evaluate((e) => e.scrollLeft);
    const first = page.locator('.st-ctl').first();
    const last = page.locator('.st-ctl').last();
    await expect(first).toBeInViewport({ ratio: 0.95 });
    await expect(last).not.toBeInViewport();

    // a finger that slides the row presses nothing on its way
    const cdp = await page.context().newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x?: number) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y }] });
    const box = (await first.boundingBox())!;
    const y = box.y + box.height / 2;
    const readout = await page.locator('[data-test=station-readout]').textContent();
    await touch('touchStart', 230);
    for (let i = 1; i <= 8; i++) await touch('touchMove', 230 - 20 * i);
    await touch('touchEnd');
    await expect.poll(at).toBeGreaterThan(100);
    await step(page, 0.5);
    expect(await page.locator('[data-test=station-readout]').textContent()).toBe(readout);

    // whoever taps and does not swipe has an arrow at either end, for as long as there is more of the row there
    const on = page.locator('.st-more.is-on');
    const back = page.locator('.st-more.is-back');
    for (let i = 0; i < 8 && (await on.isVisible()); i++) {
      const was = await at();
      await on.tap();
      await expect.poll(at).toBeGreaterThan(was);
      await page.waitForTimeout(450); // the row glides
    }
    await expect(on).toBeHidden();
    await expect(last).toBeInViewport({ ratio: 0.95 });
    for (let i = 0; i < 8 && (await back.isVisible()); i++) {
      const was = await at();
      await back.tap();
      await expect.poll(at).toBeLessThan(was);
      await page.waitForTimeout(450);
    }
    await expect(back).toBeHidden();
    await expect(first).toBeInViewport({ ratio: 0.95 });

    // a button does its work; when none of those in view can be pressed any more, the row slides to one that can
    await first.tap();
    await step(page, 2);
    expect(await page.locator('[data-test=station-readout]').textContent()).not.toBe(readout);
    const usable = () =>
      row.evaluate((e) => {
        const r = e.getBoundingClientRect();
        return [...e.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')].some((b) => {
          const q = b.getBoundingClientRect();
          return Math.min(q.right, r.right) - Math.max(q.left, r.left) > 0.7 * q.width;
        });
      });
    await expect.poll(usable).toBe(true);
    expect(errors).toEqual([]);
  });

  test('the row has the width of the panel also where it holds a main button and the hint still stands above it', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 600 });
    const errors = await open(page);
    await walkToRing(page, 'campus-seesaw');
    await page.locator('[data-test=prompt]').tap();
    await step(page, 2.5);
    await page.locator('[data-test=station-next]').tap();
    await step(page, 1.5);
    await settled(page);
    await page.locator('.st-dock').evaluate((e) => e.classList.add('is-sliding')); // (as on a phone with larger letters)
    await expect(page.locator('.st-hint')).toBeVisible();
    const [hint, row] = await Promise.all(['.st-hint', '.st-ctls'].map(async (s) => (await page.locator(s).boundingBox())!));
    expect(row.width).toBeGreaterThan(230);
    expect(row.y).toBeGreaterThanOrEqual(hint.y + hint.height - 1);
    await expect(page.locator('.st-ctl').first()).toBeInViewport({ ratio: 0.95 });
    expect(errors).toEqual([]);
  });
});

test.describe('on a phone held on its side', () => {
  const size = { width: 844, height: 390 };
  test.use({ hasTouch: true, viewport: size });

  /** the page must never be wider or taller than the screen: nothing to scroll sideways or bounce */
  const fits = (page: Page): Promise<boolean> =>
    page.evaluate(() => {
      const d = document.documentElement;
      return d.scrollWidth <= innerWidth && d.scrollHeight <= innerHeight && scrollX === 0 && scrollY === 0;
    });
  /** the whole of a button is on the screen and big enough for a finger */
  async function reachable(el: Locator): Promise<void> {
    await expect(el).toBeVisible();
    const b = (await el.boundingBox())!;
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.y).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width).toBeLessThanOrEqual(size.width);
    expect(b.y + b.height).toBeLessThanOrEqual(size.height);
    expect(b.height).toBeGreaterThanOrEqual(44);
  }

  test('every station step keeps its main button and the way out on the screen', async ({ page }) => {
    const errors = await open(page);
    expect(await fits(page)).toBe(true);
    await walkToRing(page, 'campus-seesaw');
    await page.locator('[data-test=prompt]').tap();
    await step(page, 2.5);
    expect(await mode(page)).toBe('station');
    const next = page.locator('[data-test=station-next]');
    const leave = page.locator('[data-test=station-leave]');

    // question, then the try view
    await reachable(next);
    await reachable(leave);
    await next.tap();
    await step(page, 1);
    for (let i = 0; i < 10; i++) await page.locator('[data-test=sim-in]').tap();
    await step(page, 5);
    await expect(page.locator('[data-test=station-readout]')).toContainText('Balanced');
    await reachable(next);
    await reachable(leave);
    expect(await fits(page)).toBe(true);

    // explanation and checks: the side panel must not lie over the way out or the question
    await next.tap();
    expect(await phase(page)).toBe('explain');
    await reachable(next);
    await reachable(leave);
    const panel = (await page.locator('.st-side').boundingBox())!;
    for (const piece of [leave, page.locator('.st-cap')]) {
      const b = (await piece.boundingBox())!;
      expect(b.x + b.width).toBeLessThanOrEqual(panel.x);
    }
    await next.tap();
    await page.locator('[data-test=answer]').fill('300');
    await page.locator('[data-test=mark]').tap();
    await reachable(page.locator('[data-test=station-check-next]'));
    await page.locator('[data-test=station-check-next]').tap();
    await page.locator('[data-test=opt-0]').tap();
    await page.locator('[data-test=station-check-next]').tap();
    await step(page, 0.2);

    // the stamp card: all of it, and its button, inside the screen without scrolling
    expect(await phase(page)).toBe('stamp');
    const card = (await page.locator('[data-test=station-stamp]').boundingBox())!;
    expect(card.y).toBeGreaterThanOrEqual(0);
    expect(card.y + card.height).toBeLessThanOrEqual(size.height);
    await reachable(next);
    expect(await fits(page)).toBe(true);
    await next.tap();
    await step(page, 2.5);
    expect(await mode(page)).toBe('explore');
    expect((await save(page)).stamps['campus-seesaw']).toEqual({ firstTry: 2 });
    expect(errors).toEqual([]);
  });

  test('turning the phone upright part-way through a station keeps it usable', async ({ page }) => {
    const errors = await open(page);
    await page.evaluate(() => (window as any).__vsc.game.beginStation('campus-seesaw'));
    await step(page, 2.5);
    await page.locator('[data-test=station-next]').tap();
    await step(page, 1);
    await page.setViewportSize({ width: 390, height: 844 });
    // the camera learns the new shape when the next picture is drawn; after that the game frames the seesaw again
    await step(page, 0.1);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    await step(page, 2.5);
    // both ends of the beam are in the picture, above the dock, and the dock is on the screen
    const dock = (await page.locator('.st-dock').boundingBox())!;
    for (const d of [-2, 2]) {
      const end = await beamPoint(page, d);
      expect(end.x).toBeGreaterThan(0);
      expect(end.x).toBeLessThan(390);
      expect(end.y).toBeGreaterThan(0);
      expect(end.y).toBeLessThan(dock.y);
    }
    expect(dock.x).toBeGreaterThanOrEqual(0);
    expect(dock.x + dock.width).toBeLessThanOrEqual(390);
    expect(dock.y + dock.height).toBeLessThanOrEqual(844);
    await expect(page.locator('[data-test=station-leave]')).toBeVisible();
    expect(await fits(page)).toBe(true);
    await page.locator('[data-test=station-leave]').tap();
    await step(page, 2.5);
    expect(await mode(page)).toBe('explore');
    expect(errors).toEqual([]);
  });
});

