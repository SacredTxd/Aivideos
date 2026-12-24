// The museum as open ground: the student cuts straight across the grass, over the bank round the launch pad and over the
// low fence of the ride, takes the three short ways between neighbours, and is stopped only at the outer edge. And the
// names that float over the places are never drawn across a building. The one way that leads below the ground, the
// oceanarium's tunnel, is walked too.
import { expect, test, type Page } from '@playwright/test';
import { open, place, step } from './helpers';

const hallNow = (page: Page): Promise<string | null> => page.evaluate(() => (window as any).__vsc.hall.current?.id ?? null);

/** Walk in a straight line to a spot, jumping all the way if asked. Returns how far from it the student ended, and how high they came. */
const go = (page: Page, x: number, z: number, jumping = false): Promise<{ left: number; top: number }> =>
  page.evaluate(
    ([x, z, jumping]) => {
      const { game, step } = (window as any).__vsc;
      const p = game.player;
      const goal = p.position.clone().set(x, 0, z);
      let [best, still, top] = [Infinity, 0, -9];
      for (let t = 0; t < 60 && still < 2.5; t += 0.1) {
        p.walkTo(goal);
        if (jumping && p.grounded) p.jump();
        step(0.1);
        top = Math.max(top, p.position.y);
        const d = Math.hypot(p.position.x - x, p.position.z - z);
        if (d < 0.4) break;
        still = d < best - 0.02 ? 0 : still + 0.1;
        best = Math.min(best, d);
      }
      p.walkTo(null);
      return { left: Math.hypot(p.position.x - x, p.position.z - z), top };
    },
    [x, z, jumping] as const,
  );

test('across the grass, over the bank and the low fence, and by the three short ways', async ({ page }) => {
  const errors = await open(page);
  const reach = async (x: number, z: number, jumping = false) => {
    const got = await go(page, x, z, jumping);
    expect(got.left, `reached (${x}, ${z})`).toBeLessThan(0.45);
    return got;
  };
  // from the plaza through the small tunnel into the launch pad
  await place(page, 41.2, 60, Math.PI);
  await reach(41.2, 53.4);
  await reach(24, 53.4);
  expect(await hallNow(page)).toBe('rocket');
  // up the grass bank from the campus's lawn, along the top, and down on the other side
  await place(page, 12, 33, 0);
  expect((await reach(12, 45)).top).toBeGreaterThan(7);
  await reach(-31, 45);
  await reach(-37, 60);
  // from the green into the hangar by the side door
  await place(page, 78.2, 38, Math.PI);
  await reach(78.2, 24);
  expect(await hallNow(page)).toBe('plane');
  // from the far end of the boardwalk over the footbridge to the Body hall
  await place(page, -98, -78.8, Math.PI / 2);
  await reach(-54.2, -78.8);
  expect(await hallNow(page)).toBe('body');
  // over the ride's low fence with a jump; without one it stops the student
  await place(page, 24, -121, Math.PI);
  expect((await go(page, 24, -127)).left).toBeGreaterThan(1);
  await reach(24, -127, true);
  // from the concourse straight across the grass to the dock's quay
  await place(page, -52, -35.5, 0);
  await reach(-52, -20);
  expect(await hallNow(page)).toBe('ocean');
  // from the green on to the Dome theatre's ground, which lies beside it
  await place(page, 108, 38, Math.PI / 2);
  await reach(118, 38);
  expect(await hallNow(page)).toBe('dome');
  // over the launch pad's south bank and down to the beach walk behind it
  await place(page, -20, 94, 0);
  expect((await reach(-20, 104, true)).top).toBeGreaterThan(7);
  await reach(-20, 112);
  // the outer edge holds: the flying field's east side, and the hedge along the beach walk
  await place(page, 162, -50, Math.PI / 2);
  const east = (await go(page, 175, -50, true)).left;
  expect(east).toBeGreaterThan(4.5);
  expect(east).toBeLessThan(8);
  await place(page, -20, 112, 0);
  expect((await go(page, -20, 128, true)).left).toBeGreaterThan(5);
  expect(errors).toEqual([]);
});

test('down the whale tunnel into the whale hall and up again', async ({ page }) => {
  const errors = await open(page);
  // from the middle of one stretch to the next, as the tunnel turns; the student is never anywhere but on its floor
  const walk = (back: boolean) =>
    page.evaluate(
      async (back) => {
        const { game, step } = (window as any).__vsc;
        const p = game.player;
        const way = [[-64, 83.2], [-68.5, 82.8], [-71.6, 80.7], [-73, 77.5], [-73.2, 70], [-73.2, 65], [-74.2, 61], [-77.5, 58.2], [-82, 57.6], [-87, 57.6]];
        if (back) way.reverse();
        let [jump, air] = [0, 0];
        for (const [x, z] of way) {
          const goal = p.position.clone().set(x, 0, z);
          for (let t = 0; t < 12 && Math.hypot(p.position.x - x, p.position.z - z) > 0.5; t += 0.05) {
            const was = p.position.clone();
            p.walkTo(goal);
            step(0.05, 0.05);
            jump = Math.max(jump, was.distanceTo(p.position));
            if (!p.grounded) air++;
          }
        }
        p.walkTo(null);
        return { at: p.position.toArray(), jump, air };
      },
      back,
    );
  await place(page, -61, 83.2, -Math.PI / 2);
  const down = await walk(false);
  expect(Math.hypot(down.at[0] + 87, down.at[2] - 57.6)).toBeLessThan(0.6);
  expect(down.at[1]).toBeCloseTo(-6, 1);
  expect(down.jump).toBeLessThan(0.4);
  expect(down.air).toBe(0);
  const up = await walk(true);
  expect(Math.hypot(up.at[0] + 64, up.at[2] - 83.2)).toBeLessThan(0.6);
  expect(up.at[1]).toBeCloseTo(0, 1);
  expect(up.jump).toBeLessThan(0.4);
  expect(up.air).toBe(0);
  expect(errors).toEqual([]);
});

test('the name over a place shows in front of it and not across a building', async ({ page }) => {
  const errors = await open(page);
  const name = page.locator('[data-tag="main"]');
  // from the plaza the main building's name hangs over its front doors
  await place(page, 58.6, 63, Math.PI);
  await step(page, 0.5);
  await expect(name).toBeVisible({ timeout: 20_000 });
  await expect(name).toContainText('Main building');
  // from the court the building itself stands between
  await place(page, 58.6, 35.5, 0);
  await step(page, 0.5);
  await expect(name).toBeHidden({ timeout: 20_000 });
  expect(errors).toEqual([]);
});
