// The Flying field: a skydive that opens in time and lands on the field, one that opens too late and starts again at the
// entrance, the drag station at the helicopter's door up to its stamp, and the balloon on its rope. The levers, the handle
// and a shape are taken hold of with the mouse in the 3D view once each; the rest goes by the buttons and the keys.
import { expect, test, type Page } from '@playwright/test';
import { mode, open, phase, place, save, settled, step } from './helpers';

const stage = (page: Page): Promise<string | undefined> => page.evaluate(() => document.querySelector<HTMLElement>('.fl')?.dataset.stage);
const button = (page: Page, id: string) => page.locator(`[data-test=fly-${id}]`);
/** the number on the height gauge, in metres */
const height = (page: Page): Promise<number> => page.evaluate(() => parseFloat(document.querySelector('.fl-gauge strong')!.textContent!));
/** Step until the height gauge shows this or less, or the flight is over. */
const down = (page: Page, to: number): Promise<void> =>
  page.evaluate((h) => {
    for (let i = 0; i < 2400; i++) {
      const g = document.querySelector('.fl-gauge strong');
      const s = document.querySelector<HTMLElement>('.fl')?.dataset.stage;
      if (!g?.isConnected || s !== 'fall' || parseFloat(g.textContent!) <= h) return;
      (window as any).__vsc.step(1 / 20);
    }
  }, to);
/** Where something of the flying field's rig is on the page. */
const where = (page: Page, what: 'grip' | 'burner'): Promise<{ x: number; y: number }> =>
  page.evaluate((w) => {
    const v = (window as any).__vsc;
    const sky = v.hall.rigs.sky;
    return v.screenOf(w === 'grip' ? sky.heli.grip : sky.balloon.lever);
  }, what);

async function begin(page: Page, id: string): Promise<void> {
  const at = await page.evaluate((game) => {
    const p = (window as any).__vsc.hall.minigames.find((m: any) => m.id === game).position;
    return { x: p.x, z: p.z };
  }, id);
  await place(page, at.x - 1.4, at.z + 0.4, Math.PI / 2);
  await page.evaluate((game) => (window as any).__vsc.game.beginMini(game, 1), id);
  await step(page, 2.2);
  expect(await mode(page)).toBe('minigame');
  await page.locator('[data-test=mini-start]').click();
  await step(page, 2);
}

test('the skydive: opened in time it lands at 5 m/s, opened too late it is game over at the entrance', async ({ page }) => {
  const errors = await open(page);
  await begin(page, 'skydive');
  expect(await stage(page)).toBe('board');

  // the red lever beside the seat, pulled up with the mouse
  await settled(page);
  const lever = await where(page, 'grip');
  await page.mouse.move(lever.x, lever.y);
  await page.mouse.down();
  for (const up of [20, 45, 70, 100, 130]) {
    await page.mouse.move(lever.x + 6, lever.y - up);
    await step(page, 0.05);
  }
  await page.mouse.up();
  await step(page, 0.2);
  expect(await stage(page)).toBe('climb');
  await expect(button(page, 'jump')).toBeDisabled();
  await step(page, 44);
  expect(await stage(page)).toBe('ready');
  expect(await height(page)).toBe(1500);
  await page.keyboard.press('Space');
  await step(page, 0.4);
  expect(await stage(page)).toBe('fall');
  await expect(page.locator('[data-test=fly-graph]')).toBeVisible();
  await expect(page.locator('[data-test=fly-graph]')).toContainText('N down');

  // near 50 m/s the forces are balanced: the call is a good one
  await step(page, 15);
  await expect(page.locator('[data-test=fly-caption]')).toHaveText('The forces are balanced. Your velocity stays the same.');
  await button(page, 'call').click();
  await step(page, 0.1);
  expect(await page.evaluate(() => (window as any).__vsc.game.mini.sim.score)).toBeGreaterThan(250);
  await down(page, 510);
  await button(page, 'open').click();
  await step(page, 1.6);
  await expect(page.locator('[data-test=fly-caption]')).toHaveText('Air resistance is larger than your weight. You slow down, but still move down.');
  await expect(page.locator('[data-test=fly-graph]')).toContainText('N up');
  await step(page, 6);
  await expect(page.locator('[data-test=fly-caption]')).toHaveText('The forces are balanced again. Your new velocity is much lower.');
  await down(page, 0);
  await step(page, 4);

  // the look back: the marker goes along the graph with the keys, and the words follow it
  await expect(page.locator('[data-test=fly-back]')).toBeVisible();
  await expect(page.locator('[data-test=fly-marker]')).toBeFocused();
  await page.locator('[data-test=fly-after]').click();
  await page.locator('[data-test=fly-after]').click();
  await step(page, 0.1);
  await expect(page.locator('[data-test=fly-words]')).toContainText('The resultant force is zero');
  await page.locator('[data-test=fly-marker]').press('Home');
  await step(page, 0.1);
  await expect(page.locator('[data-test=fly-words]')).toContainText('air resistance is still small');
  // the keyboard alone finds the way on: Tab goes from the marker to the last button
  const finish = page.locator('[data-test=fly-finish]');
  for (let i = 0; i < 12 && !(await finish.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press('Tab');
  await expect(finish).toBeFocused();
  await page.keyboard.press('Enter');
  await step(page, 0.5);
  await expect(page.locator('[data-test=mini-result]')).toBeVisible();
  const total = (await save(page) as any).scores.skydive;
  expect(total).toBeGreaterThan(700);
  // the card says what the points were for, and they add up
  const bill = page.locator('[data-test=mini-points] li');
  await expect(bill).toHaveCount(4);
  await expect(bill.nth(2)).toHaveText('Landed at 5.0\u00a0m/s200');
  expect((await bill.locator('b').allTextContents()).reduce((sum, x) => sum + Number(x), 0)).toBe(total);

  // again, and this time too late
  await page.locator('[data-test=mini-again]').click();
  await step(page, 2.2);
  if (await page.locator('[data-test=mini-start]').isVisible()) await page.locator('[data-test=mini-start]').click();
  await step(page, 1);
  await page.keyboard.press('Space');
  await step(page, 44);
  await button(page, 'jump').click();
  await step(page, 4);
  await down(page, 70);
  await page.keyboard.press('Space');
  await step(page, 4);
  await expect(page.locator('[data-test=fly-over]')).toContainText('Game over');
  await expect(page.locator('[data-test=fly-over]')).toContainText('that was too late');
  await page.locator('[data-test=fly-again]').click();
  await step(page, 1.5);
  expect(await mode(page)).toBe('explore');
  const at = await page.evaluate(() => {
    const v = (window as any).__vsc;
    return { x: v.game.player.position.x, y: v.game.player.position.y, z: v.game.player.position.z, seat: v.game.player.seat, heli: v.hall.rigs.sky.heli.object.position.y };
  });
  // the entrance of the grounds, on foot, and the helicopter is back on its pad
  expect(at.z).toBeGreaterThan(55);
  expect(at.y).toBeLessThan(1);
  expect(at.seat).toBeNull();
  expect(at.heli).toBe(0);
  expect(errors).toEqual([]);
});

test('the drag station: a shape hung with the mouse, all four measured, both checks and the stamp', async ({ page }) => {
  const errors = await open(page);
  const ring = await page.evaluate(() => (window as any).__vsc.stations.find((s: any) => s.id === 'sky-drag').position);
  await place(page, ring[0], ring[2], Math.PI);
  await expect(page.locator('[data-test=prompt]')).toBeVisible();
  await page.keyboard.press('KeyE');
  await step(page, 2);
  const go = page.locator('[data-test=station-next]');
  await go.click();
  await step(page, 8);
  expect(await phase(page)).toBe('try');

  // the flat plate from the rack to the end of the spring arm
  await settled(page);
  const [from, to] = await page.evaluate(() => {
    const v = (window as any).__vsc;
    const rig = v.hall.rigs['sky-drag'];
    const clip = rig.clip(v.game.player.position.clone()).applyMatrix4(v.hall.rigs.sky.heli.object.matrixWorld);
    return [v.screenOf(rig.shapes.plate), v.screenAt(clip.x, clip.y - 0.25, clip.z)];
  });
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (const k of [0.3, 0.6, 0.9, 1]) {
    await page.mouse.move(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k);
    await step(page, 0.05);
  }
  await page.mouse.up();
  await step(page, 4);
  await expect(page.locator('[data-test=sim-shape]')).toContainText('Hang ball');
  await page.locator('[data-test=sim-faster]').click();
  await step(page, 4);
  await expect(page.locator('body')).toContainText('28.8');
  for (let i = 0; i < 3; i++) {
    await page.locator('[data-test=sim-shape]').click();
    await step(page, 4.5);
  }
  await expect(page.locator('body')).toContainText('57.6');
  await expect(go).toBeEnabled();
  await go.click();
  await step(page, 0.5);
  expect(await phase(page)).toBe('explain');
  await go.click();
  await step(page, 0.3);
  const checks: { answer: number }[] = await page.evaluate(() => (window as any).__vsc.game.run.station.checks.map((c: any) => ({ answer: c.answer })));
  for (const check of checks) {
    await page.locator(`[data-test=opt-${check.answer}]`).click();
    await expect(page.locator('[data-test=station-feedback]')).toContainText('Correct');
    await page.locator('[data-test=station-check-next]').click();
    await step(page, 0.2);
  }
  await expect(page.locator('[data-test=station-stamp]')).toContainText('Stamp added to your passport');
  expect((await save(page)).stamps['sky-drag']).toEqual({ firstTry: 2 });
  // back on the ground beside the helicopter, which stands on its pad again
  await go.click();
  await step(page, 2.5);
  expect(await mode(page)).toBe('explore');
  expect(await page.evaluate(() => (window as any).__vsc.hall.rigs.sky.heli.object.position.y)).toBe(0);
  expect(errors).toEqual([]);
});

test('the balloon on its rope: held up for ten seconds and set down gently', async ({ page }) => {
  const errors = await open(page);
  await begin(page, 'balloon');
  expect(await stage(page)).toBe('flight');
  const heat = (): Promise<number> => page.evaluate(() => parseFloat(document.querySelector('[data-test=fly-heat] strong')!.textContent!));

  // the yellow lever overhead, held with the mouse: the air gets hotter, and only some seconds later the balloon rises
  await settled(page);
  const cold = await heat();
  const lever = await where(page, 'burner');
  await page.mouse.move(lever.x, lever.y);
  await page.mouse.down();
  await step(page, 3);
  expect(await heat()).toBeGreaterThan(cold + 5);
  expect(await height(page)).toBe(0);
  await page.mouse.up();
  await step(page, 0.3);

  // the same with the button: the flame lasts through the lift-off, when “Unhook the rope” leaves the row beside it
  const key = (await button(page, 'burn').boundingBox())!;
  await expect(button(page, 'unhook')).toBeVisible();
  await page.mouse.move(key.x + key.width / 2, key.y + key.height / 2);
  await page.mouse.down();
  for (let i = 0; i < 24 && (await height(page)) < 1; i++) await step(page, 0.5);
  expect(await height(page)).toBeGreaterThanOrEqual(1);
  await expect(button(page, 'unhook')).toHaveCount(0);
  await expect(button(page, 'burn')).toHaveClass(/is-held/);
  await page.mouse.up();
  await expect(button(page, 'burn')).not.toHaveClass(/is-held/);

  // then with the keys, as a careful student would: a burst whenever it is too cold for the height that is wanted
  const fly = (seconds: number, to: number): Promise<void> =>
    page.evaluate(([n, want]) => {
      const key = (code: string, on: boolean): void => void dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }));
      const v = (window as any).__vsc;
      const y = (): number => v.hall.rigs.sky.balloon.object.position.y;
      let last = y();
      for (let i = 0; i < n * 10 && document.querySelector<HTMLElement>('.fl')?.dataset.stage === 'flight'; i++) {
        v.step(0.1);
        const speed = (y() - last) / 0.1;
        last = y();
        const wanted = want ? Math.max(-1, Math.min(1.5, (want - last) * 0.12)) : last > 8 ? -1.3 : -0.8;
        const goal = 87 + (wanted - speed) * 6;
        const now = parseFloat(document.querySelector('[data-test=fly-heat] strong')!.textContent!);
        key('Space', now < goal - 0.5);
        key('ArrowDown', now > goal + 2.5);
      }
      key('Space', false);
      key('ArrowDown', false);
    }, [seconds, to]);
  await fly(45, 20);
  expect(await height(page)).toBeGreaterThan(14);
  expect(await page.evaluate(() => (window as any).__vsc.game.mini.sim.score)).toBe(150);
  await expect(page.locator('.mg-task')).toContainText('Land at 4 m/s or slower');
  await fly(90, 0);
  await step(page, 4);
  await expect(page.locator('[data-test=fly-back]')).toBeVisible();
  await expect(page.locator('[data-test=fly-back]')).toContainText('Upthrust');
  // whoever leaves now has landed all the same: the score stays
  await page.locator('[data-test=mini-quit]').click();
  await step(page, 0.5);
  await expect(page.locator('[data-test=mini-result-score]')).toHaveText(/250/);
  await page.locator('[data-test=mini-leave]').click();
  await step(page, 0.5);
  expect(await mode(page)).toBe('explore');
  expect(errors).toEqual([]);
});
