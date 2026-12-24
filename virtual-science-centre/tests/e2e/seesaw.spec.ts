// The student as one of the loads on the seesaw: they sit down, type their mass, and balance the beam by moving
// themselves and the sandbags by hand. And the promise on the screen is kept: the number is never saved or sent, and
// it is gone when they leave.
import { expect, test, type Page } from '@playwright/test';
import { mode, open, phase, save, settled, step, walkToRing } from './helpers';

const readout = (page: Page) => page.locator('[data-test=station-readout]');
/** Middle of one of the things to take hold of, on the screen. */
const grip = (page: Page, name: 'rider' | 'sandbags' | 'sandbag-2'): Promise<{ x: number; y: number }> =>
  page.evaluate((n) => {
    const v = (window as any).__vsc;
    return v.screenOf(v.hall.rigs['campus-seesaw'].root.getObjectByName(n));
  }, name);
/** Screen position of a place on the level beam's top; x is in metres from the pivot, positive to the east. */
const spot = (page: Page, x: number): Promise<{ x: number; y: number }> =>
  page.evaluate((d) => {
    const v = (window as any).__vsc;
    const rig = v.hall.rigs['campus-seesaw'];
    return v.screenAt(rig.root.position.x + d, rig.root.position.y + rig.pivotHeight + 0.2, rig.root.position.z);
  }, x);

async function toTry(page: Page): Promise<void> {
  await walkToRing(page, 'campus-seesaw');
  await page.keyboard.press('KeyE');
  await step(page, 2.5);
  await page.locator('[data-test=station-next]').click();
  await step(page, 1);
  expect(await phase(page)).toBe('try');
}
async function drag(page: Page, from: { x: number; y: number }, to: { x: number; y: number }): Promise<void> {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) {
    await page.mouse.move(from.x + ((to.x - from.x) * i) / 8, from.y + ((to.y - from.y) * i) / 8);
    await step(page, 0.05);
  }
  await page.mouse.up();
  await step(page, 0.3);
}

test('the student sits on the seesaw, types a mass and balances it by hand; the number stays there', async ({ page }) => {
  // everything the page sends from here on
  const sent: string[] = [];
  page.on('request', (r) => sent.push(`${r.url()} ${r.postData() ?? ''}`));
  const errors = await open(page);
  await toTry(page);
  await expect(readout(page)).toContainText('300 N × 2.0 m = 600 N m');

  await page.locator('[data-test=sim-sit]').click();
  await step(page, 3);
  await settled(page);
  await expect(readout(page)).toContainText('500 N × 1.5 m = 750 N m');
  await expect(readout(page)).toContainText('250 N × 2.00 m = 500 N m');
  await expect(readout(page)).toContainText('Turns anticlockwise');
  await expect(page.locator('#ss-private')).toHaveText('This number is never saved or sent. It is gone when you leave.');
  // the character itself is on the seat, on the west side of the pivot
  const at = await page.evaluate(() => {
    const v = (window as any).__vsc;
    const p = v.game.avatar.object.position;
    return { visible: v.game.avatar.object.visible, x: p.x - v.hall.rigs['campus-seesaw'].root.position.x };
  });
  expect(at.visible).toBe(true);
  expect(at.x).toBeLessThan(-1.3);

  // the cursor is in the field already; the letters that walk or move the loads do nothing while typing
  const mass = page.locator('[data-test=ride-mass]');
  await expect(mass).toBeFocused();
  const stood = await page.evaluate(() => (window as any).__vsc.game.player.position.toArray());
  await page.keyboard.type('a d w s ');
  await step(page, 0.5);
  await expect(mass).toHaveValue('50');
  await expect(readout(page)).toContainText('× 1.5 m');
  expect(await page.evaluate(() => (window as any).__vsc.game.player.position.toArray())).toEqual(stood);
  // a number the seesaw does not take is turned down kindly, and the last good one comes back
  await mass.fill('9');
  await mass.press('Enter');
  await expect(page.locator('[data-test=ride-mass-note]')).toHaveText('This seesaw works with a number from 20 to 150 kg. It does not have to be your own.');
  await expect(mass).toHaveValue('50');
  await expect(readout(page)).toContainText('500 N × 1.5 m');
  await mass.fill('87');
  await expect(page.locator('[data-test=ride-weight]')).toHaveText('87 kg × 10 N/kg = 870 N');
  await mass.press('Enter');
  await expect(page.locator('[data-test=ride-mass-note]')).toBeHidden();
  await step(page, 0.3);
  await expect(readout(page)).toContainText('870 N × 1.5 m = 1305 N m');
  await expect(page.locator('[data-test=station-next]')).toBeDisabled();

  // drag yourself in to the 0.5 m mark
  const me = await grip(page, 'rider');
  const a = await spot(page, -1.5);
  const b = await spot(page, -0.5);
  await drag(page, me, { x: me.x + b.x - a.x, y: me.y });
  await expect(readout(page)).toContainText('870 N × 0.5 m = 435 N m');
  // pick the spare sandbag up from the ground and put it on the beam with the other
  await drag(page, await grip(page, 'sandbag-2'), await spot(page, 1.9));
  await expect(readout(page)).toContainText('500 N × 2.00 m = 1000 N m');
  await step(page, 3);
  await expect(readout(page)).toContainText('Turns clockwise');
  // slide both to 500 N × 0.87 m = 435 N m: a hand gets near enough, and the bags stop where the beam is level
  const bags = await grip(page, 'sandbags');
  const c = await spot(page, 2.0);
  const d = await spot(page, 0.88);
  await drag(page, bags, { x: bags.x + d.x - c.x, y: bags.y });
  await expect(readout(page)).toContainText('500 N × 0.87 m = 435 N m');
  await step(page, 5);
  await expect(readout(page)).toContainText('Balanced');
  await expect(page.locator('[data-test=station-next]')).toBeEnabled();
  await page.screenshot({ path: test.info().outputPath('riding.png') });

  // the buttons and the keys do the same
  await page.locator('[data-test=sim-you-out]').click();
  await step(page, 0.2);
  await expect(readout(page)).toContainText('870 N × 1.0 m = 870 N m');
  await page.keyboard.press('KeyD');
  await page.keyboard.press('ArrowRight');
  await step(page, 0.2);
  await expect(readout(page)).toContainText('870 N × 0.5 m');
  await expect(readout(page)).toContainText('500 N × 0.90 m = 450 N m');
  await page.locator('[data-test=sim-load-in]').click();
  await page.locator('[data-test=sim-bag]').click();
  await step(page, 0.2);
  await expect(readout(page)).toContainText('250 N × 0.87 m = 217.5 N m');

  // on to the explanation, and out: the crates are back on the beam and nothing of the ride is left
  await page.locator('[data-test=station-next]').click();
  await step(page, 0.3);
  expect(await phase(page)).toBe('explain');
  const kept = await page.evaluate(() => {
    const r = (window as any).__vsc.hall.rigs['campus-seesaw'];
    return { crates: r.crates.heavy.parent === r.crates.light.parent && r.crates.heavy.parent !== r.root, heavy: r.crates.heavy.position.x, light: r.crates.light.position.x, left: ['seat', 'sandbags', 'sandbag-1', 'sandbag-2'].filter((n) => r.root.getObjectByName(n)) };
  });
  expect(kept).toEqual({ crates: true, heavy: -2, light: 2, left: [] });
  await page.locator('[data-test=station-leave]').click();
  await step(page, 2.5);
  expect(await mode(page)).toBe('explore');

  // nothing that is stored, shown or sent holds the number
  await page.evaluate(() => (window as any).__vsc.store.save());
  const stored = await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie]));
  for (const text of [stored, JSON.stringify(await save(page)), await page.locator('body').innerText()]) expect(text).not.toMatch(/\b(87|870)\b/);
  expect(await page.evaluate(() => [...document.querySelectorAll('input')].some((i) => /87/.test(i.value)))).toBe(false);
  // (what comes after the file names; the hashes in those may hold any digits)
  for (const line of sent) expect(line.replace(/^\S*\/assets\/\S+/, '')).not.toMatch(/\b(87|870)\b/);

  // coming back, the field starts from the neutral number again
  await toTry(page);
  await page.keyboard.press('KeyS');
  await step(page, 1);
  await expect(mass).toBeFocused();
  await expect(mass).toHaveValue('50');
  await expect(readout(page)).toContainText('500 N × 1.5 m');
  // and getting off gives the station's own two crates back
  await page.locator('[data-test=sim-get-off]').click();
  await step(page, 0.3);
  await expect(readout(page)).toContainText('300 N × 2.0 m = 600 N m');
  expect(errors).toEqual([]);
});

for (const size of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
  test.describe(`on a phone, ${size.width} by ${size.height}`, () => {
    test.use({ hasTouch: true, viewport: size });

    test('the seat, the sandbags and the field for the mass are all in reach of a finger', async ({ page }) => {
      const errors = await open(page);
      // from beside the ring, as a student does: from far away the playground is not drawn, and nothing in it can be held
      await walkToRing(page, 'campus-seesaw');
      await page.locator('[data-test=prompt]').tap();
      await step(page, 2.5);
      await page.locator('[data-test=station-next]').tap();
      await step(page, 1);
      await page.locator('[data-test=sim-sit]').tap();
      await step(page, 3);
      await settled(page);
      // the keyboard does not come up by itself, and it is the one with numbers when it does
      const mass = page.locator('[data-test=ride-mass]');
      await expect(mass).not.toBeFocused();
      await expect(mass).toHaveAttribute('inputmode', 'numeric');
      // the figures do not cover the student, the sandbags or the spare one
      const dock = (await page.locator('.st-dock').boundingBox())!;
      for (const n of ['rider', 'sandbags', 'sandbag-2'] as const) {
        const p = await grip(page, n);
        expect(p.x, n).toBeGreaterThan(0);
        expect(p.x, n).toBeLessThan(size.width > size.height ? dock.x : size.width);
        expect(p.y, n).toBeGreaterThan(0);
        expect(p.y, n).toBeLessThan(size.width > size.height ? size.height : dock.y);
      }
      // the step buttons are big enough, and hold their place beside the number
      for (const n of ['ride-mass-down', 'ride-mass-up']) {
        const b = (await page.locator(`[data-test=${n}]`).boundingBox())!;
        expect(Math.min(b.width, b.height)).toBeGreaterThanOrEqual(43.9);
      }
      for (let i = 0; i < 2; i++) await page.locator('[data-test=ride-mass-up]').tap();
      await step(page, 0.2);
      await expect(readout(page)).toContainText('520 N × 1.5 m = 780 N m');

      // one finger drags the student in to the 1.0 m mark
      const me = await grip(page, 'rider');
      const a = await spot(page, -1.5);
      const b = await spot(page, -1.0);
      const cdp = await page.context().newCDPSession(page);
      const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: me.y }] });
      await touch('touchStart', me.x);
      for (let i = 1; i <= 6; i++) {
        await touch('touchMove', me.x + ((b.x - a.x) * i) / 6);
        await step(page, 0.05);
      }
      await touch('touchEnd');
      await step(page, 0.3);
      await expect(readout(page)).toContainText('520 N × 1.0 m = 520 N m');
      // 250 N × 2.08 m = 520 N m
      await page.locator('[data-test=sim-load-out]').tap();
      await step(page, 5);
      await expect(readout(page)).toContainText('250 N × 2.08 m = 520 N m');
      await expect(readout(page)).toContainText('Balanced');
      await expect(page.locator('[data-test=station-next]')).toBeEnabled();
      await page.screenshot({ path: test.info().outputPath('phone.png') });
      expect(errors).toEqual([]);
    });
  });
}
