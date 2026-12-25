// The mini-games. Balance rush first: a guest who has the seesaw station's stamp plays a seeded game at the
// challenge post: a wrong let-go, three beams balanced, the clock run out, a score and a medal, and a personal
// best that is still there after the page is loaded again. Then Lamp striker and Quick catch, each worked with
// the pointer on the exhibit and with the keys. Then all three by touch on a phone, both ways up.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { mode, place, save, settled, step, type Save } from './helpers';

const EXTRA = process.env.E2E_QUERY ?? '';
/** the game stepped by the test, with storage on (no ?fresh) so the best score can be read back after a reload */
const STORED = `/?manual=1&q=low${EXTRA}`;
type Saved = Save & { scores: Record<string, number> };

async function openStored(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto(STORED);
  await ready(page);
  return errors;
}

async function ready(page: Page): Promise<void> {
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 120_000 });
  await step(page, 0.3);
}

/** Give the save a station's stamp, as if the station had been finished. */
const stamp = (page: Page, station: string): Promise<void> =>
  page.evaluate((id) => {
    const v = (window as any).__vsc;
    v.store.data.stamps[id] = { firstTry: 2 };
    v.store.save();
    v.game.reloadProgress();
  }, station);
const stampSeesaw = (page: Page): Promise<void> => stamp(page, 'campus-seesaw');

/** Stand beside a challenge post, facing it. */
async function toPost(page: Page, id = 'balance-rush'): Promise<void> {
  const at = await page.evaluate((game) => {
    const p = (window as any).__vsc.hall.minigames.find((m: any) => m.id === game).position;
    return { x: p.x, z: p.z };
  }, id);
  await place(page, at.x - 1.6, at.z + 0.4, Math.PI / 2);
}

/** Start a game with a seed, so the rounds are the same every time, and wait on the start card. */
async function begin(page: Page, seed: number, id = 'balance-rush'): Promise<void> {
  await page.evaluate(([game, s]) => (window as any).__vsc.game.beginMini(game, s), [id, seed] as const);
  await step(page, 2.2);
  expect(await mode(page)).toBe('minigame');
  await expect(page.locator('[data-test=mini-intro]')).toBeVisible();
}

interface Crate {
  mine: boolean;
  newtons: number;
  metres: number;
}
interface Round {
  /** the side of the screen the player's crate is on */
  side: 'left' | 'right';
  mine: Crate;
  fixed: Crate;
  /** where the player's crate balances the beam, worked out as a student would: equal moments */
  answer: number;
}

/** The round as the two tiles show it. */
async function round(page: Page): Promise<Round> {
  const lines: string[] = await page.evaluate(() => (window as any).__vsc.game.mini.sim.hud().readout.map((r: any) => `${r.label}: ${r.value}`));
  const crates = lines.map((line): Crate => {
    const m = /^(Your|Fixed) crate: (\d+) N, ([\d.]+) m from the pivot$/.exec(line);
    expect(m, line).not.toBeNull();
    return { mine: m![1] === 'Your', newtons: Number(m![2]), metres: Number(m![3]) };
  });
  expect(crates.filter((c) => c.mine)).toHaveLength(1);
  const mine = crates.find((c) => c.mine)!;
  const fixed = crates.find((c) => !c.mine)!;
  return { side: crates[0].mine ? 'left' : 'right', mine, fixed, answer: Math.round(((fixed.newtons * fixed.metres) / mine.newtons) * 10) / 10 };
}

const hud = (page: Page): Promise<{ time: number; score: number; round: number; flash: { tone: string; text: string } | null; open: string[] }> =>
  page.evaluate(() => {
    const x = (window as any).__vsc.game.mini.sim.hud();
    return { time: x.timeLeft, score: x.score, round: x.round, flash: x.flash, open: x.controls.filter((c: any) => !c.disabled).map((c: any) => c.id) };
  });

/** Step the player's crate to a distance from the pivot, one mark at a time. `press` works a control by its test id. */
async function moveTo(page: Page, metres: number, press: (id: 'mini-left' | 'mini-right') => Promise<void>): Promise<void> {
  for (let i = 0; i < 40; i++) {
    const r = await round(page);
    const marks = Math.round((metres - r.mine.metres) * 10);
    if (!marks) return;
    // a crate on the left moves away from the pivot when it goes left, one on the right when it goes right
    const outward = r.side === 'left' ? 'mini-left' : 'mini-right';
    const inward = r.side === 'left' ? 'mini-right' : 'mini-left';
    await press(marks > 0 ? outward : inward);
    await step(page, 0.02);
  }
  throw new Error(`the crate did not reach ${metres} m`);
}

test('a guest with the seesaw stamp plays Balance rush and keeps the best score', async ({ page }) => {
  const errors = await openStored(page);
  const click = (id: string) => page.locator(`[data-test=${id}]`).click();
  const key = (id: 'mini-left' | 'mini-right') => page.keyboard.press(id === 'mini-left' ? 'ArrowLeft' : 'ArrowRight');

  // without the stamp the post does not start the game: it says which station opens it (the post stands nearer to the swing
  // than to the seesaw), and that station's ring shines gold
  await toPost(page);
  const gold = (): Promise<number> =>
    page.evaluate(() => {
      const beam = (window as any).__vsc.hall.dynamic.getObjectByName('station-beam');
      const c = beam.instanceColor.array as Float32Array;
      let n = 0;
      for (let i = 0; i < beam.count; i++) if (Math.abs(c[i * 3] - 2.5) < 0.01 && Math.abs(c[i * 3 + 1] - 1.55) < 0.01) n++;
      return n;
    });
  await expect(page.locator('[data-tag="game:balance-rush"]')).toContainText('Stamp station 1 first');
  expect(await gold()).toBe(0);
  await page.evaluate(() => (window as any).__vsc.game.beginMini('balance-rush', 7));
  await step(page, 0.3);
  expect(await mode(page)).toBe('explore');
  await expect(page.locator('.vsc-toast.is-note')).toContainText('First get the stamp at station 1, “How can a light load balance a heavy one?” (Campus grounds). Its ring is shining gold now.');
  expect(await gold()).toBe(1);

  await stampSeesaw(page);
  await step(page, 0.3);
  // with its stamp the station is green again, and the post says that the game is open
  expect(await gold()).toBe(0);
  await expect(page.locator('[data-tag="game:balance-rush"]')).toContainText('Mini-game');
  await expect(page.locator('[data-test=prompt]')).toContainText('Balance rush');
  await begin(page, 7);
  const intro = page.locator('[data-test=mini-intro]');
  await expect(intro).toContainText('Balance as many beams as you can in 90 seconds.');
  await expect(intro).toContainText('Bronze');
  await expect(page.locator('[data-test=mini-best]')).toContainText('No score yet');
  await click('mini-start');
  await step(page, 0.7);
  await expect(page.locator('[data-test=mini-time]')).toHaveText('1:30');
  await expect(page.locator('[data-test=mini-score]')).toHaveText('0');
  await expect(page.locator('[data-test=mini-task]')).toContainText('so that the beam will balance, then let go');
  // the tiles give the two weights and distances, never the answer
  const first = await round(page);
  expect(first.mine.metres).not.toBe(first.answer);

  // a wrong let-go, two marks out: the beam tips, nothing is scored and the clock keeps running
  await moveTo(page, first.answer + (first.answer + 0.2 <= 2.2 ? 0.2 : -0.2), click);
  await step(page, 0.3);
  await click('mini-release');
  await step(page, 0.9);
  let x = await hud(page);
  expect(x.score).toBe(0);
  expect(x.flash?.tone).toBe('wrong');
  await expect(page.locator('[data-test=mini-flash]')).toContainText(/The (anticlockwise|clockwise) moment is larger, so the beam turns (anticlockwise|clockwise)\./);
  expect(x.open).toEqual([]);
  await step(page, 1.3);
  x = await hud(page);
  expect(x.open).toContain('release');
  expect(x.time).toBeLessThan(88);

  // the right place: balanced after one wrong try is worth 10
  await moveTo(page, first.answer, click);
  await step(page, 0.3);
  await click('mini-release');
  await step(page, 0.5);
  x = await hud(page);
  expect(x.score).toBe(10);
  await expect(page.locator('[data-test=mini-flash]')).toContainText('Balanced: the clockwise moment equals the anticlockwise moment.');
  await step(page, 1.4);

  // two more beams with the keys, each at the first let-go: 15 points each
  for (let i = 0; i < 2; i++) {
    const r = await round(page);
    expect((await hud(page)).round).toBe(i + 2);
    await moveTo(page, r.answer, key);
    await step(page, 0.7);
    await page.keyboard.press(i ? 'Enter' : 'Space');
    await step(page, 1.9);
  }
  x = await hud(page);
  expect(x.score).toBe(40);
  expect(x.round).toBe(4);
  await expect(page.locator('[data-test=mini-score]')).toHaveText('40');

  // the last ten seconds are marked in words, then the clock runs out
  await step(page, x.time - 8);
  await expect(page.locator('.mg-clock')).toHaveClass(/is-last/);
  await expect(page.locator('.mg-last')).toBeVisible();
  await step(page, 9);
  const result = page.locator('[data-test=mini-result]');
  await expect(result).toBeVisible();
  await expect(page.locator('[data-test=mini-result-score]')).toHaveText(/^40\spoints$/);
  await expect(page.locator('[data-test=mini-newbest]')).toBeVisible();
  await expect(page.locator('[data-test=mini-gains]')).toContainText('Bronze medal');
  await expect(result).toContainText(/Silver medal at 75\spoints/);
  let s = (await save(page)) as Saved;
  expect(s.scores['balance-rush']).toBe(40);
  expect(s.xp).toBe(5);

  // the seesaw is left as the station leaves it: both crates 2 m out, nothing of the game on the rig
  const rig = await page.evaluate(() => {
    const r = (window as any).__vsc.hall.rigs['campus-seesaw'];
    return { heavy: -r.crates.heavy.position.x, light: r.crates.light.position.x };
  });
  expect(rig.heavy).toBeCloseTo(2, 5);
  expect(rig.light).toBeCloseTo(2, 5);

  // a second game with no beams balanced is not a new best
  await click('mini-again');
  await step(page, 1);
  expect((await hud(page)).score).toBe(0);
  await step(page, 91);
  await expect(page.locator('[data-test=mini-result-score]')).toHaveText(/^0\spoints$/);
  await expect(page.locator('[data-test=mini-newbest]')).toHaveCount(0);
  await expect(page.locator('[data-test=mini-best]')).toContainText(/Your best: 40\spoints/);
  await click('mini-leave');
  await step(page, 1);
  expect(await mode(page)).toBe('explore');
  expect(((await save(page)) as Saved).scores['balance-rush']).toBe(40);

  // the best score is on this device: it is there after a reload, and the start card shows it
  await page.reload();
  await ready(page);
  s = (await save(page)) as Saved;
  expect(s.scores['balance-rush']).toBe(40);
  expect(s.xp).toBe(5);
  await toPost(page);
  await begin(page, 11);
  await expect(page.locator('[data-test=mini-best]')).toContainText(/Your best: 40\spoints/);
  // Escape leaves the game from any card
  await page.keyboard.press('Escape');
  await step(page, 1);
  expect(await mode(page)).toBe('explore');
  expect(errors).toEqual([]);
});

/** Where a part of an exhibit is on the screen. */
async function onScreen(page: Page, exhibit: string, part: 'mallet' | 'hand'): Promise<{ x: number; y: number }> {
  await settled(page);
  return page.evaluate(
    ([id, name]) => {
      const v = (window as any).__vsc;
      const rig = v.hall.rigs[id];
      const at = (name === 'mallet' ? rig.grips.mallet : rig.hand).getWorldPosition(v.game.camera.position.clone());
      const q = { x: 0, y: 0 };
      v.game.toScreen(at, q);
      return { x: q.x, y: q.y };
    },
    [exhibit, part] as const,
  );
}

interface Lamp {
  head: number;
  raised: number;
  puck: number;
  lamp: number;
  /** how high to raise the head, worked out as a student would: the same mgh for the head and the puck */
  answer: number;
}
/** The round of Lamp striker as the two tiles show it. */
async function lampRound(page: Page): Promise<Lamp> {
  const [mine, puck]: string[] = await page.evaluate(() => (window as any).__vsc.game.mini.sim.hud().readout.map((r: any) => r.value));
  const a = /^([\d.]+) kg head, raised ([\d.]+) m$/.exec(mine);
  const b = /^([\d.]+) kg, lamp at ([\d.]+) m$/.exec(puck);
  expect(a, mine).not.toBeNull();
  expect(b, puck).not.toBeNull();
  const [head, raised, mass, lamp] = [a![1], a![2], b![1], b![2]].map(Number);
  return { head, raised, puck: mass, lamp, answer: Math.round(((mass * lamp) / head) * 100) / 100 };
}
/** Raise or lower the head to a height, one mark at a time. */
async function raiseTo(page: Page, metres: number, press: (id: 'mini-up' | 'mini-down') => Promise<void>): Promise<void> {
  for (let i = 0; i < 30; i++) {
    const marks = Math.round((metres - (await lampRound(page)).raised) / 0.05);
    if (!marks) return;
    await press(marks > 0 ? 'mini-up' : 'mini-down');
    await step(page, 0.02);
  }
  throw new Error(`the head did not reach ${metres} m`);
}

test('Lamp striker: the mallet is raised by hand, and the energy decides how high the puck goes', async ({ page }) => {
  const errors = await openStored(page);
  await toPost(page, 'lamp-striker');
  await page.evaluate(() => (window as any).__vsc.game.beginMini('lamp-striker', 7));
  await step(page, 0.3);
  expect(await mode(page)).toBe('explore');
  await stamp(page, 'fair-high-striker');
  await step(page, 0.3);
  await expect(page.locator('[data-test=prompt]')).toContainText('Lamp striker');
  await begin(page, 7, 'lamp-striker');
  await page.locator('[data-test=mini-start]').click();
  await step(page, 0.8);
  await expect(page.locator('[data-test=mini-time]')).toHaveText('1:30');

  // the head follows the pointer: up, then all the way down
  const start = await lampRound(page);
  const at = await onScreen(page, 'fair-high-striker', 'mallet');
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  for (let i = 1; i <= 6; i++) {
    await page.mouse.move(at.x + i, at.y - i * 6);
    await step(page, 0.05);
  }
  expect((await lampRound(page)).raised).toBeGreaterThan(start.raised + 0.1);
  for (let i = 1; i <= 12; i++) {
    await page.mouse.move(at.x + 6, at.y - 36 + i * 9);
    await step(page, 0.05);
  }
  await page.mouse.up();
  const low = (await lampRound(page)).raised;
  expect(low).toBeLessThan(start.raised - 0.1);

  // too little or too much energy: the puck goes to the height that energy gives it, and nothing is scored
  const first = await lampRound(page);
  const wrong = first.answer > 0.1 ? first.answer - 0.05 : first.answer + 0.05;
  await raiseTo(page, wrong, (id) => page.locator(`[data-test=${id}]`).click());
  await page.locator('[data-test=mini-release]').click();
  await step(page, 1.6);
  let x = await hud(page);
  expect(x.score).toBe(0);
  expect(x.flash?.tone).toBe('wrong');
  await expect(page.locator('[data-test=mini-flash]')).toContainText(`It needs ${wrong < first.answer ? 'more' : 'less'} energy.`);
  await step(page, 2);

  // the same lamp at the second try, then two more at the first
  let score = 0;
  for (let i = 0; i < 3; i++) {
    const r = await lampRound(page);
    await raiseTo(page, r.answer, (id) => page.keyboard.press(id === 'mini-up' ? 'ArrowUp' : 'ArrowDown'));
    await step(page, 0.7);
    await page.keyboard.press(i ? 'Enter' : 'Space');
    for (let k = 0; k < 40 && !(await hud(page)).flash; k++) await step(page, 0.05);
    x = await hud(page);
    score += i ? 15 : 10;
    expect(x.score).toBe(score);
    // the energy in the message is the energy the puck was given
    const joules = Math.round(r.puck * 10 * r.lamp * 10) / 10;
    expect(x.flash).toEqual({ tone: 'right', text: `${r.head >= 5 ? r.head : r.head.toFixed(1)} kg × 10 N/kg × ${r.answer.toFixed(2)} m = ${Number.isInteger(joules) ? joules : joules.toFixed(1)} J, just enough for the lamp. +${i ? 15 : 10} points` });
    await step(page, 2);
  }
  await step(page, 92);
  await expect(page.locator('[data-test=mini-result-score]')).toHaveText(/^40\spoints$/);
  await expect(page.locator('[data-test=mini-gains]')).toContainText('Bronze medal');
  expect(((await save(page)) as Saved).scores['lamp-striker']).toBe(40);
  await page.locator('[data-test=mini-leave]').click();
  await step(page, 1);
  expect(await mode(page)).toBe('explore');
  // the exhibit is free again and nothing of the game is left on it
  const rig = await page.evaluate(() => {
    const r = (window as any).__vsc.hall.rigs['fair-high-striker'];
    return { busy: r.busy, turn: r.grips.mallet.parent.rotation.z };
  });
  expect(rig.busy).toBe(false);
  expect(rig.turn).toBeCloseTo(0, 5);
  expect(errors).toEqual([]);
});

/** Step to the moment a ruler is on its clip and may fall, and then until it has fallen this far (cm). */
async function untilFallen(page: Page, cm: number): Promise<void> {
  const fell = await page.evaluate((far) => {
    const v = (window as any).__vsc;
    const rig = v.hall.rigs['body-reflex'];
    const real = rig.setRuler;
    let at = 0;
    rig.setRuler = (x: number) => {
      at = x;
      real(x);
    };
    for (let i = 0; i < 700 && !(v.game.mini.sim.hud().task.startsWith('Watch') && at >= far); i++) v.step(1 / 120);
    rig.setRuler = real;
    return at;
  }, cm);
  expect(fell).toBeGreaterThanOrEqual(cm);
}

test('Quick catch: the ruler is caught by pressing the hand, and too soon scores nothing', async ({ page }) => {
  const errors = await openStored(page);
  await stamp(page, 'body-reflex');
  await toPost(page, 'quick-catch');
  await expect(page.locator('[data-test=prompt]')).toContainText('Quick catch');
  await begin(page, 7, 'quick-catch');
  await expect(page.locator('[data-test=mini-intro]')).toContainText('Six rulers fall');
  await page.locator('[data-test=mini-start]').click();
  await step(page, 0.5);
  // no clock runs in this one
  await expect(page.locator('[data-test=mini-time]')).toBeHidden();

  // 1: pressed on the hand itself, with the pointer
  const at = await onScreen(page, 'body-reflex', 'hand');
  await page.mouse.move(at.x, at.y);
  await untilFallen(page, 15);
  await page.mouse.down();
  await step(page, 0.1);
  await page.mouse.up();
  let x = await hud(page);
  const caught = /^Caught at (\d+) cm, after (0\.\d\d) s\. \+(\d+) points$/.exec(x.flash?.text ?? '');
  expect(caught, x.flash?.text).not.toBeNull();
  const [cm, s, points] = caught!.slice(1).map(Number);
  expect(cm).toBeGreaterThanOrEqual(15);
  expect(points).toBe(100 - cm);
  // distance = ½ × g × t × t, to the rounding of what is shown
  expect(Math.abs(Math.sqrt((2 * cm) / 100 / 10) - s)).toBeLessThan(0.0051);
  expect(x.score).toBe(points);
  await step(page, 1.8);

  // 2: too soon
  await untilFallen(page, 0);
  await page.keyboard.press('Space');
  await step(page, 0.1);
  x = await hud(page);
  expect(x.score).toBe(points);
  expect(x.flash).toEqual({ tone: 'wrong', text: 'Too soon: the ruler had not moved. No points for this one.' });
  await step(page, 1.8);

  // 3: with the button. 4 to 6: left to fall
  await untilFallen(page, 20);
  await page.locator('[data-test=mini-release]').click();
  await step(page, 0.1);
  const total = (await hud(page)).score;
  expect(total).toBeGreaterThan(points);
  await step(page, 25);
  await expect(page.locator('[data-test=mini-result-score]')).toContainText(String(total));
  expect(((await save(page)) as Saved).scores['quick-catch']).toBe(total);
  await page.keyboard.press('Escape');
  await step(page, 1);
  expect(await mode(page)).toBe('explore');
  expect(errors).toEqual([]);
});

for (const size of [
  { name: 'upright', width: 390, height: 844 },
  { name: 'on its side', width: 844, height: 390 },
]) {
  test.describe(`on a phone held ${size.name}`, () => {
    test.use({ hasTouch: true, viewport: { width: size.width, height: size.height } });

    /** the whole of a button is on the screen and big enough for a finger */
    async function reachable(el: Locator): Promise<void> {
      await expect(el).toBeVisible();
      const b = (await el.boundingBox())!;
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(size.width + 0.5);
      expect(b.y + b.height).toBeLessThanOrEqual(size.height + 0.5);
      expect(b.height).toBeGreaterThanOrEqual(40);
    }
    const fits = (page: Page): Promise<boolean> =>
      page.evaluate(() => {
        const d = document.documentElement;
        return d.scrollWidth <= innerWidth && d.scrollHeight <= innerHeight && scrollX === 0 && scrollY === 0;
      });

    test('Balance rush fits the screen and plays by touch', async ({ page }) => {
      const errors = await openStored(page);
      const tap = (id: string) => page.locator(`[data-test=${id}]`).tap();
      await stampSeesaw(page);
      await toPost(page);
      await begin(page, 7);
      await reachable(page.locator('[data-test=mini-start]'));
      await reachable(page.locator('[data-test=mini-leave]'));
      expect(await fits(page)).toBe(true);
      await tap('mini-start');
      await step(page, 0.7);
      for (const id of ['mini-left', 'mini-right', 'mini-release', 'mini-quit']) await reachable(page.locator(`[data-test=${id}]`));
      await expect(page.locator('[data-test=mini-time]')).toBeVisible();
      await expect(page.locator('[data-test=mini-score]')).toBeVisible();
      expect(await fits(page)).toBe(true);
      // the exploring controls are out of the way while the game runs
      await expect(page.locator('[data-test=hud-jump]')).toBeHidden();

      const r = await round(page);
      await moveTo(page, r.answer, tap);
      await step(page, 0.7);
      await tap('mini-release');
      await step(page, 0.5);
      expect((await hud(page)).score).toBe(15);
      await step(page, 95);
      await expect(page.locator('[data-test=mini-result]')).toBeVisible();
      for (const id of ['mini-again', 'mini-boards', 'mini-leave']) await reachable(page.locator(`[data-test=${id}]`));
      expect(await fits(page)).toBe(true);
      expect(((await save(page)) as Saved).scores['balance-rush']).toBe(15);

      // the result card leads to the leaderboards
      await tap('mini-boards');
      await step(page, 0.5);
      expect(await mode(page)).not.toBe('minigame');
      await expect(page.locator('[data-panel=boards]')).toBeVisible();
      expect(errors).toEqual([]);
    });

    test('Lamp striker and Quick catch fit the screen and play by touch', async ({ page }) => {
      const errors = await openStored(page);
      const tap = (id: string) => page.locator(`[data-test=${id}]`).tap();
      for (const g of [
        { id: 'lamp-striker', station: 'fair-high-striker', controls: ['mini-up', 'mini-down', 'mini-release'] },
        { id: 'quick-catch', station: 'body-reflex', controls: ['mini-release'] },
      ]) {
        await stamp(page, g.station);
        await toPost(page, g.id);
        await begin(page, 7, g.id);
        await reachable(page.locator('[data-test=mini-start]'));
        expect(await fits(page)).toBe(true);
        await tap('mini-start');
        await step(page, 0.7);
        for (const id of [...g.controls, 'mini-quit']) await reachable(page.locator(`[data-test=${id}]`));
        expect(await fits(page)).toBe(true);
        // the part to take hold of is on the screen, and no panel covers it
        const at = await onScreen(page, g.station, g.id === 'lamp-striker' ? 'mallet' : 'hand');
        const free = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName, at);
        expect(free).toBe('CANVAS');
        if (g.id === 'lamp-striker') {
          await raiseTo(page, (await lampRound(page)).answer, tap);
          await step(page, 0.7);
          await tap('mini-release');
          for (let k = 0; k < 40 && !(await hud(page)).flash; k++) await step(page, 0.05);
          expect((await hud(page)).score).toBe(15);
          await step(page, 95);
        } else {
          await untilFallen(page, 15);
          await page.touchscreen.tap(at.x, at.y);
          await step(page, 0.1);
          expect((await hud(page)).score).toBeGreaterThan(50);
          await step(page, 28);
        }
        await expect(page.locator('[data-test=mini-result]')).toBeVisible();
        await reachable(page.locator('[data-test=mini-again]'));
        expect(await fits(page)).toBe(true);
        await tap('mini-leave');
        await step(page, 1);
        expect(await mode(page)).toBe('explore');
      }
      expect(errors).toEqual([]);
    });
  });
}
