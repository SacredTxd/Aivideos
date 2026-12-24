// Digestive defender, the coaster by the giant's mouth: a whole ride with the keys, with the score saved and on the
// class leaderboard; aiming and changing tanks by pressing on the food and the tanks themselves, with the mouse and
// on a phone held both ways; and everything that was built for a ride given back after it.
import { expect, test, type Page } from '@playwright/test';
import { mode, place, save, settled, step } from './helpers';

const EXTRA = process.env.E2E_QUERY ?? '';
const RIG = 'body-gut-coaster';
type Saved = { scores: Record<string, number> };

async function open(page: Page, url = `/?manual=1&fresh=1&skip=1&q=low${EXTRA}`): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto(url);
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 120_000 });
  await step(page, 0.3);
  return errors;
}

/** Walk up to the post by the mouth and open the start card. */
async function begin(page: Page, seed: number): Promise<void> {
  const at = await page.evaluate(() => {
    const p = (window as any).__vsc.hall.minigames.find((m: any) => m.id === 'digestive-defender').position;
    return { x: p.x, z: p.z };
  });
  await place(page, at.x + 0.3, at.z + 1.5, Math.PI);
  await expect(page.locator('[data-test=prompt]')).toContainText('Digestive defender');
  await page.evaluate((s) => (window as any).__vsc.game.beginMini('digestive-defender', s), seed);
  await step(page, 2.2);
  await expect(page.locator('[data-test=mini-intro]')).toContainText('five lanes');
}

interface Food {
  id: number;
  kind: string;
  lane: number;
  d: number;
}
interface State {
  score: number;
  flash: { tone: string; text: string } | null;
  controls: string[];
  /** the first food in each lane, the nearest first, and what is behind it */
  first: (Food & { behind: string[] })[];
  s: number;
}
const state = (page: Page): Promise<State> =>
  page.evaluate((id) => {
    const v = (window as any).__vsc;
    const h = v.game.mini.sim.hud();
    const ride = v.hall.rigs[id].ride;
    const ahead = (ride?.shown ?? []).map((f: any) => f.piece).filter((p: any) => p.at === 'ahead').sort((a: any, b: any) => a.d - b.d);
    const first: any[] = [];
    for (const { id: n, kind, lane, d } of ahead) {
      const front = first.find((f) => f.lane === lane);
      if (front) front.behind.push(kind);
      else first.push({ id: n, kind, lane, d, behind: [] });
    }
    return { score: h.score, flash: h.flash, controls: h.controls.map((c: any) => c.id), first, s: ride?.s ?? -1 };
  }, RIG);

/** Let the time run until the car is so far along the track and can spray. */
async function rideTo(page: Page, metre: number): Promise<void> {
  const ok = await page.evaluate(
    ([id, m]) => {
      const v = (window as any).__vsc;
      for (let i = 0; i < 30 * 90; i++) {
        const ride = v.hall.rigs[id as string].ride;
        if (ride && ride.s >= (m as number) && v.game.mini.sim.hud().controls.length) return true;
        v.step(1 / 30);
      }
      return false;
    },
    [RIG, metre],
  );
  expect(ok).toBe(true);
}
/** Step until the message of the last spray is there. */
async function landed(page: Page): Promise<State> {
  for (let i = 0; i < 30; i++) {
    const x = await state(page);
    if (x.flash) return x;
    await step(page, 0.05);
  }
  return state(page);
}
/** Let the time run until a card with points is up. */
const card = (page: Page, which: string): Promise<void> =>
  page.evaluate((css) => {
    for (let i = 0; i < 30 * 120 && !document.querySelector(css); i++) (window as any).__vsc.step(1 / 30);
  }, which);

type Front = State['first'][number];
/** Wait for a food that fits to stand first in its lane, go to that lane with the arrow keys, and spray. */
async function spray(page: Page, fits: (f: Front) => boolean): Promise<State & { food: Front }> {
  // the last message is gone, and the sprayer is ready again
  await step(page, 2.5);
  let food: Front | undefined;
  for (let i = 0; i < 120 && !food; i++) {
    food = (await state(page)).first.find((f) => f.d > 4 && f.d < 9.5 && fits(f));
    if (!food) await step(page, 0.25);
  }
  expect(food).toBeTruthy();
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft');
  for (let i = 0; i < food!.lane; i++) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  return { ...(await landed(page)), food: food! };
}

/** Make a class on this device and join it, so that there is a leaderboard. */
async function joinClass(page: Page): Promise<string> {
  const code: string = await page.evaluate(async () => {
    const t = (window as any).__vsc.account.teacher;
    await t.setup('a passphrase for this device');
    return (await t.create('a passphrase for this device')).value;
  });
  await page.keyboard.press('Escape');
  await page.locator('[data-test=menu-signin]').click();
  await page.locator('[data-test=acct-code]').fill(code);
  await page.locator('[data-test=acct-code-go]').click();
  const fresh = page.locator('[data-test=acct-new]');
  if (await fresh.isVisible().catch(() => false)) await fresh.click();
  const nick = page.locator('[data-test=acct-nick]').first();
  const name = (await nick.getAttribute('data-nick'))!;
  await nick.click();
  await page.locator('[data-test=acct-pin]').fill('1357');
  await page.locator('[data-test=acct-pin2]').fill('1357');
  await page.locator('[data-test=acct-pin-go]').click();
  await page.waitForFunction(() => (window as any).__vsc.account.state.player !== null);
  const done = page.locator('[data-test=acct-done]');
  if (await done.isVisible().catch(() => false)) await done.click();
  for (let i = 0; i < 4 && (await mode(page)) !== 'explore'; i++) {
    await page.keyboard.press('Escape');
    await step(page, 0.4);
  }
  return name;
}

test('Digestive defender: a ride with the keys, and its total on the leaderboard', async ({ page }) => {
  const errors = await open(page, `/?manual=1&skip=1&q=low${EXTRA}`);
  const name = await joinClass(page);
  await begin(page, 7);
  await page.keyboard.press('Enter');
  await step(page, 0.5);

  // the mouth: only salivary amylase, so there is no choice of tanks
  await rideTo(page, 26);
  let x = await state(page);
  expect(x.controls).toEqual(['left', 'spray', 'right']);
  await expect(page.locator('[data-test=mini-task]')).toContainText('salivary amylase');
  x = await spray(page, (f) => f.kind === 'starch');
  expect(x.flash).toEqual({ tone: 'right', text: 'Starch digested to maltose +10' });
  expect(x.score).toBe(10);
  // a food that amylase does not digest blocks the lane, and no points are lost
  const blocked = await spray(page, (f) => f.kind !== 'starch' && f.behind.includes('starch'));
  const said: Record<string, string> = { protein: 'Salivary amylase does not digest proteins.', fat: 'Salivary amylase does not digest fats.', fibre: 'The body makes no enzyme that digests fibre.' };
  expect(blocked.flash).toEqual({ tone: 'wrong', text: said[blocked.food.kind] });
  expect(blocked.score).toBe(10);
  expect(blocked.first.find((f) => f.id === blocked.food.id)!.behind).toContain('starch');

  // the card of the stage, on the way down
  await card(page, '.dd-card:not([hidden])');
  await expect(page.locator('[data-test=dd-card]')).toContainText('pieces of starch went on undigested.');

  // the stomach: protease alone. The maltose of the mouth is there again
  await rideTo(page, 236);
  x = await state(page);
  expect(x.controls).toEqual(['left', 'spray', 'right']);
  x = await spray(page, (f) => f.kind === 'protein');
  expect(x.flash!.text).toBe('Protein digested to polypeptides +10');
  expect(x.score).toBe(20);

  // the small intestine: a tank is chosen with a digit. Bile breaks a drop of fat up, and one spray of lipase digests it
  await rideTo(page, 345);
  x = await state(page);
  expect(x.controls).toEqual(['amylase', 'maltase', 'protease', 'lipase', 'bile', 'left', 'spray', 'right']);
  await page.keyboard.press('Digit5');
  await step(page, 0.1);
  await expect(page.locator('[data-test=mini-bile]')).toHaveAttribute('aria-pressed', 'true');
  x = await spray(page, (f) => f.kind === 'fat' && f.d > 8);
  expect(x.flash!.text).toBe('Bile broke the drop into small droplets');
  expect(x.score).toBe(20);
  await page.keyboard.press('KeyL');
  x = await spray(page, (f) => f.kind === 'droplets');
  expect(x.flash!.text).toBe('Fat digested to fatty acids and glycerol +10');
  expect(x.score).toBe(30);

  // on to the end, with the total of the three stages
  await card(page, '.dd-card.is-final');
  await expect(page.locator('[data-test=dd-card]')).toContainText('Total30');
  await step(page, 9);
  await expect(page.locator('[data-test=mini-result-score]')).toContainText('30');
  expect(((await save(page)) as unknown as Saved).scores['digestive-defender']).toBe(30);
  await page.locator('[data-test=mini-boards]').click();
  await step(page, 0.4);
  await page.locator('[data-test=boards-tab][data-board="digestive-defender"]').click();
  const row = page.locator(`[data-test=boards-row][data-nick="${name}"]`);
  await expect(row).toContainText('30');
  expect(errors).toEqual([]);
});

/** Where a food or a tank is on the screen. */
const foodAt = (page: Page, id: number): Promise<{ x: number; y: number }> =>
  page.evaluate(([rig, n]) => {
    const v = (window as any).__vsc;
    return v.screenOf(v.hall.rigs[rig as string].ride.shown[n as number].mesh);
  }, [RIG, id]);
const tankAt = (page: Page, tank: string): Promise<{ x: number; y: number }> =>
  page.evaluate(([rig, t]) => {
    const v = (window as any).__vsc;
    return v.screenOf(v.hall.rigs[rig].ride.cockpit.jars.find((j: any) => j.tank === t).press);
  }, [RIG, tank]);

for (const size of [
  { name: 'with the mouse', width: 1366, height: 768, touch: false },
  { name: 'by touch on a phone held upright', width: 390, height: 844, touch: true },
  { name: 'by touch on a phone on its side', width: 844, height: 390, touch: true },
])
  test.describe(size.name, () => {
    test.use({ viewport: { width: size.width, height: size.height }, hasTouch: size.touch });

    test(`Digestive defender ${size.name}: press on the food to spray it, and on a tank to load it`, async ({ page }) => {
      const errors = await open(page);
      const press = async (at: { x: number; y: number }): Promise<void> => {
        expect(at.x).toBeGreaterThan(0);
        expect(at.x).toBeLessThan(size.width);
        expect(at.y).toBeGreaterThan(0);
        expect(at.y).toBeLessThan(size.height);
        if (size.touch) await page.touchscreen.tap(at.x, at.y);
        else await page.mouse.click(at.x, at.y);
      };
      await begin(page, 7);
      const go = page.locator('[data-test=mini-start]');
      const b = (await go.boundingBox())!;
      expect(b.y + b.height).toBeLessThanOrEqual(size.height);
      await go.click();
      await rideTo(page, 28);
      // the buttons are on the screen and large enough
      for (const id of ['mini-left', 'mini-spray', 'mini-right', 'mini-quit']) {
        const box = (await page.locator(`[data-test=${id}]`).boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(size.width);
        expect(box.y + box.height).toBeLessThanOrEqual(size.height);
        expect(box.height).toBeGreaterThanOrEqual(40);
      }
      let x = await state(page);
      await settled(page);
      await press(await foodAt(page, x.first.find((f) => f.kind === 'starch')!.id));
      x = await landed(page);
      expect(x.flash).toEqual({ tone: 'right', text: 'Starch digested to maltose +10' });

      // the small intestine: take a tank in the world, and then the food that it digests
      await rideTo(page, 345);
      for (let i = 0; i < 30 && !(await state(page)).first.some((f) => f.kind === 'protein' && f.d < 16 && f.d > 8); i++) await step(page, 0.8);
      const before = (await state(page)).score;
      await settled(page);
      await press(await tankAt(page, 'protease'));
      await step(page, 0.1);
      await expect(page.locator('[data-test=mini-protease]')).toHaveAttribute('aria-pressed', 'true');
      await settled(page);
      x = await state(page);
      await press(await foodAt(page, x.first.find((f) => f.kind === 'protein' && f.d < 18 && f.d > 5)!.id));
      x = await landed(page);
      expect(x.flash!.text).toBe('Protein digested to polypeptides +10');
      expect(x.score).toBe(before + 10);
      // the exploring pieces are out of the way, and leaving gives the student back beside the car
      await page.locator('[data-test=mini-quit]').click();
      await step(page, 1.5);
      expect(await mode(page)).toBe('explore');
      const left = await page.evaluate((id) => ({ ride: (window as any).__vsc.hall.rigs[id].ride, riding: (window as any).__vsc.hall.rigs[id].riding, seat: (window as any).__vsc.game.player.seat }), RIG);
      expect(left).toEqual({ ride: null, riding: false, seat: null });
      expect(errors).toEqual([]);
    });
  });

test('Digestive defender gives back everything it built', async ({ page }) => {
  const errors = await open(page);
  await begin(page, 7);
  await page.locator('[data-test=mini-start]').click();
  const drawn = (): Promise<{ geometries: number; textures: number; triangles: number; calls: number }> =>
    page.evaluate(async () => {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      return (window as any).__vsc.game.d.engine.info();
    });
  const round = async (): Promise<{ geometries: number; textures: number }> => {
    for (const m of [40, 125, 170, 250, 325, 370, 430, 490]) {
      await page.evaluate(([id, to]) => {
        const v = (window as any).__vsc;
        for (let i = 0; i < 30 * 90 && (v.hall.rigs[id as string].ride?.s ?? 0) < (to as number); i++) v.step(1 / 30);
      }, [RIG, m] as const);
      const f = await drawn();
      expect(f.calls, `draw calls at ${m}`).toBeLessThan(150);
      expect(f.triangles, `triangles at ${m}`).toBeLessThan(200_000);
    }
    await step(page, 12);
    await expect(page.locator('[data-test=mini-result]')).toBeVisible();
    await step(page, 1);
    return drawn();
  };
  const one = await round();
  await page.locator('[data-test=mini-again]').click();
  const two = await round();
  expect(two.geometries).toBeLessThanOrEqual(one.geometries);
  expect(two.textures).toBeLessThanOrEqual(one.textures);
  expect(errors).toEqual([]);
});
