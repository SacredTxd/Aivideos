// The dental clinic beside the giant's mouth: a job with the keys, a job with the tools moved by hand, with the mouse
// and on a phone held both ways, the open clinic up to its score on the class leaderboard, and everything put back after it.
import { expect, test, type Page } from '@playwright/test';
import { mode, place, save, settled, step } from './helpers';

const EXTRA = process.env.E2E_QUERY ?? '';
const RIG = 'body-dental-clinic';
type Saved = { scores: Record<string, number>; quests: Record<string, { status: string; got: string[] }> };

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

/** Walk up to a stand, or to the stopwatch post, and open the start card. */
async function begin(page: Page, seed: number): Promise<void> {
  const at = await page.evaluate(() => {
    const p = (window as any).__vsc.hall.minigames.find((m: any) => m.id === 'dental-clinic').position;
    return { x: p.x, z: p.z };
  });
  await place(page, at.x + 0.9, at.z + 1.2, Math.PI);
  await expect(page.locator('[data-test=prompt]')).toContainText('Open wide');
  await page.evaluate((s) => (window as any).__vsc.game.beginMini('dental-clinic', s), seed);
  await step(page, 2.2);
  await expect(page.locator('[data-test=mini-intro]')).toContainText('Practise a job first');
  await page.locator('[data-test=mini-start]').click();
  await step(page, 1);
}
/** Choose a job on the board and begin with its first patient. */
async function practise(page: Page, job: string): Promise<void> {
  await page.locator(`[data-test=dental-${job}]`).click();
  await step(page, 1);
  await page.locator('[data-test=dental-treat]').click();
  await step(page, 0.3);
}
const hud = (page: Page): Promise<{ score: number; timeLeft: number | null; task: string; flash: { tone: string; text: string } | null; controls: string[] }> =>
  page.evaluate(() => {
    const h = (window as any).__vsc.game.mini.sim.hud();
    return { score: h.score, timeLeft: h.timeLeft, task: h.task, flash: h.flash, controls: h.controls.map((c: any) => c.id) };
  });
const count = (page: Page): Promise<string> => page.locator('[data-test=dental-step]').innerText();
/** Let the time run until this is on the page. */
const until = (page: Page, css: string): Promise<boolean> =>
  page.evaluate((q) => {
    for (let i = 0; i < 30 * 12 && !document.querySelector(q); i++) (window as any).__vsc.step(1 / 30);
    return !!document.querySelector(q);
  }, css);

/** Do the job in the chair with the tools' buttons, taking the right one for each step, as somebody would who knows them all. */
async function treat(page: Page, stop?: string): Promise<string[]> {
  return page.evaluate(([id, stop]) => {
    const v = (window as any).__vsc;
    const sim = v.game.mini.sim;
    const rig = v.hall.rigs[id as string];
    const run = (name: string): void => sim.hud().controls.find((c: any) => c.id === name && !c.disabled)?.run();
    const seen: string[] = [];
    // which tool a task asks for: in a practice it is named, and in the open clinic it is not
    const tool: [RegExp, string][] = [
      [/^Take the suction/, 'suction'], [/^Take the scaler/, 'scaler'], [/^Take the polisher/, 'polisher'], [/^Take the syringe/, 'numb'], [/^Take the drill/, 'drill'], [/^Take the acid gel/, 'gel'], [/^Take the water and air/, 'spray'],
      [/^Take the little brush/, 'bond'], [/^Take the blue light/, 'light'], [/^(Take the filling|Press in the second)/, 'filling'], [/^Take the blue paper/, 'paper'], [/^Take the finishing bur/, 'trim'], [/^Take the sealant/, 'sealant'],
      [/still soft/, 'light'], [/cannot swallow/, 'suction'], [/Make the tooth numb/, 'numb'], [/soft decay/, 'drill'], [/Make it rough/, 'gel'], [/Get it off, and dry/, 'spray'], [/something to stick/, 'bond'], [/layer of filling|not full yet/, 'filling'],
      [/Let your patient bite/, 'paper'], [/blue marks/, 'trim'], [/plaque in the grooves/, 'polisher'], [/Close them/, 'sealant'], [/tartar off\. Keep/, 'scaler'], [/stained and rough/, 'polisher'],
      // the deep cavity and the crown
      [/^Take the fast drill/, 'drill'], [/^Take the slow bur/, 'bur'], [/^Take the calcium cement/, 'cap'], [/^Take the glass cement/, 'cement'], [/^Take the scanner/, 'scanner'], [/^The crown is ready\. Take the cement/, 'lute'], [/^Take the crown/, 'crown'],
      [/lies under hard enamel/, 'drill'], [/Get the soft decay out/, 'bur'], [/pulp is open and bleeds/, 'cap'], [/Fill the hole with something/, 'cement'], [/Make room for the crown/, 'drill'], [/exact shape of the stump/, 'scanner'],
      [/Put something on the stump/, 'lute'], [/Quick, before it hardens/, 'crown'], [/must not stay at the gum/, 'scaler'],
    ];
    for (let i = 0; i < 900; i++) {
      const h = sim.hud();
      if (!h.controls.length) break;
      let s = 0.3;
      if (h.flash?.text.startsWith('Hand up')) s = 0.2;
      else if (/X-ray picture|to take the picture/.test(h.task)) run('xray');
      else if (/Tap the decay|Decay is a dark patch/.test(h.task)) {
        const d = rig.set.shown.decay;
        if (!d) run('clear');
        else {
          for (let n = 0; n < 24; n++) {
            run('after');
            if (rig.set.aim.position.distanceTo(rig.set.filmSpot(d.x, d.y).sub(rig.set.object.position)) < 0.02) break;
          }
          run('use');
        }
      } else {
        // the colour of the crown: the sample that looks like the teeth beside it
        const t = /colour/.test(h.task) && h.controls.some((c: any) => c.id === 'shade1') ? `shade${rig.set.molar.tooth.shade + 1}` : tool.find(([r]) => r.test(h.task))?.[1];
        if (!t) throw new Error(`no tool for: ${h.task}`);
        if (t === stop) break;
        if (seen[seen.length - 1] !== t) seen.push(t);
        if (!h.controls.find((c: any) => c.id === t).on) {
          run(t);
          s = 0.1;
        } else run('use');
      }
      for (let k = 0; k < s; k += 1 / 15) v.step(1 / 15);
    }
    return seen;
  }, [RIG, stop] as const);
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

test('Dental clinic: sealing a tooth with the keys, step by step', async ({ page }) => {
  const errors = await open(page);
  await begin(page, 7);
  await practise(page, 'seal');
  expect(await count(page)).toBe('Step 1 of 6');
  // the tray of this job: sealant, light, gel, polisher, spray, suction. A wrong tool first
  await page.keyboard.press('Digit1');
  await step(page, 0.1);
  expect((await hud(page)).flash).toEqual({ tone: 'wrong', text: 'Stop! The mouth would fill with water. The suction tube goes in first.' });
  const use = async (key: string, presses: number): Promise<void> => {
    const before = await count(page);
    await page.keyboard.press(key);
    await step(page, 0.1);
    for (let i = 0; i < presses && (await count(page)) === before; i++) {
      await page.keyboard.press('Space');
      await step(page, 0.4);
    }
  };
  for (const [i, key] of ['Digit6', 'Digit4', 'Digit3', 'Digit5', 'Digit1', 'Digit2'].entries()) {
    await use(key, 40);
    if (i < 5) expect(await count(page)).toBe(`Step ${i + 2} of 6`);
  }
  expect(await count(page)).toBe('Done');
  expect((await hud(page)).flash!.text).toContain('hard plastic shield');
  expect(await until(page, '[data-test=dental-option]')).toBe(true);
  await expect(page.locator('.dc-card.is-quiz')).toContainText('Sealing the grooves done');
  await page.locator('[data-test=dental-option][data-right="1"]').click();
  await expect(page.locator('.dc-why')).toContainText('Right.');
  // a practice scores nothing, and the visit counts
  const h = await hud(page);
  expect([h.score, h.timeLeft]).toEqual([0, null]);
  await page.locator('[data-test=dental-next]').click();
  await step(page, 0.8);
  await expect(page.locator('[data-test=dental-open]')).toBeVisible();
  expect(errors).toEqual([]);
});

/** Where a place of the job is on the screen. */
const spot = (page: Page, what: 'corner' | 'tooth', a = 0, b = 0): Promise<{ x: number; y: number }> =>
  page.evaluate(([id, w, s, t]) => {
    const v = (window as any).__vsc;
    const set = v.hall.rigs[id as string].set;
    const p = w === 'corner' ? set.aim.getWorldPosition(set.aim.position.clone()) : set.front.spot(s, t).point.clone().applyMatrix4(set.object.matrixWorld);
    return v.screenAt(p.x, p.y, p.z);
  }, [RIG, what, a, b] as const);
const tartar = (page: Page): Promise<{ next: [number, number] | null; scaled: number[]; slips: string | null }> =>
  page.evaluate((id) => {
    const v = (window as any).__vsc;
    const f = v.hall.rigs[id].set.front;
    const h = v.game.mini.sim.hud().flash;
    return { next: f.next('scale', -3, 0.6), scaled: [...f.scaled], slips: h?.tone === 'wrong' ? h.text : null };
  }, RIG);

for (const size of [
  { name: 'with the mouse', width: 1280, height: 720, touch: false },
  { name: 'by touch on a phone held upright', width: 390, height: 844, touch: true },
  { name: 'by touch on a phone on its side', width: 844, height: 390, touch: true },
])
  test.describe(size.name, () => {
    test.use({ viewport: { width: size.width, height: size.height }, hasTouch: size.touch });

    test(`Dental clinic ${size.name}: take the scaler and crack tartar off by moving it`, async ({ page }) => {
      const errors = await open(page);
      await begin(page, 7);
      for (const id of ['check', 'scale', 'fill', 'seal', 'deep', 'crown', 'open']) {
        const b = page.locator(`[data-test=dental-${id}]`);
        await b.scrollIntoViewIfNeeded();
        await expect(b).toBeInViewport({ ratio: 0.9 });
      }
      await practise(page, 'scale');
      // the tray is on the screen, and its buttons are large enough
      for (const id of ['mini-suction', 'mini-scaler', 'mini-polisher', 'mini-use', 'mini-quit']) {
        const box = (await page.locator(`[data-test=${id}]`).boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(size.width);
        expect(box.y + box.height).toBeLessThanOrEqual(size.height);
        expect(Math.min(box.height, box.width)).toBeGreaterThanOrEqual(38);
      }
      const press = async (id: string): Promise<void> => {
        const b = page.locator(`[data-test=mini-${id}]`);
        if (size.touch) await b.tap();
        else await b.click();
        await step(page, 0.1);
      };
      await press('suction');
      await settled(page);
      const at = await spot(page, 'corner');
      expect(at.x).toBeGreaterThan(0);
      expect(at.x).toBeLessThan(size.width);
      await page.mouse.move(at.x, at.y);
      await page.mouse.down();
      await step(page, 0.3);
      await page.mouse.up();
      await step(page, 0.2);
      expect(await count(page)).toBe('Step 2 of 3');

      await press('scaler');
      await settled(page);
      // hold the scaler down and lead its tip along the tartar. A finger works below its tip
      const drag = async (to: [number, number]): Promise<void> => {
        const p = await spot(page, 'tooth', ...to);
        await page.mouse.move(p.x, p.y + (size.touch ? 58 : 0));
      };
      let t = await tartar(page);
      expect(Math.max(...t.scaled)).toBe(0);
      await drag(t.next!);
      await page.mouse.down();
      for (let i = 0; i < 60 && t.next && t.scaled[0] < 0.999; i++) {
        await drag(t.next);
        await step(page, 0.12);
        t = await tartar(page);
      }
      await page.mouse.up();
      expect(t.scaled[0], 'the first tooth is clean').toBeGreaterThan(0.999);
      expect(t.scaled[5], 'the last one is not').toBeLessThan(0.5);

      // leaving in the middle puts the student back in front of the clinic, and the close-up away
      await page.locator('[data-test=mini-quit]').click();
      await step(page, 1.5);
      expect(await mode(page)).toBe('explore');
      const left = await page.evaluate((id) => {
        const v = (window as any).__vsc;
        const r = v.hall.rigs[id];
        const p = v.game.player.position;
        return { set: r.set, close: r.close, grab: v.game.d.input?.grab ?? null, b: p.x + 39, v: -p.z };
      }, RIG);
      expect(left).toMatchObject({ set: null, close: false });
      expect(Math.hypot(left.b + 8.25, left.v - 42.4), 'back at the post').toBeLessThan(1);
      expect(errors).toEqual([]);
    });
  });

test('Dental clinic: each stand opens its own job', async ({ page }) => {
  const errors = await open(page);
  const stand = await page.evaluate(() => {
    const p = (window as any).__vsc.hall.interactables.find((i: any) => i.id === 'dental-stand-check').position;
    return { x: p.x, z: p.z };
  });
  // walk up to it from the plaza, between the stands and the chair
  await place(page, -39 - 8.5, -43.2, Math.PI);
  await page.locator('#view').focus();
  await page.keyboard.down('KeyW');
  await step(page, 1.4);
  await page.keyboard.up('KeyW');
  await step(page, 0.3);
  const me = await page.evaluate(() => {
    const p = (window as any).__vsc.game.player.position;
    return { x: p.x, y: p.y, z: p.z };
  });
  expect(-me.z, 'over the low step and in').toBeGreaterThan(45.5);
  expect(me.y).toBeGreaterThan(0.03);
  await place(page, stand.x + 0.9, stand.z + 0.3, -Math.PI / 2);
  await expect(page.locator('[data-test=prompt]')).toContainText('X-ray check-up');
  await page.keyboard.press('KeyE');
  await step(page, 2.2);
  await page.locator('[data-test=mini-start]').click();
  await step(page, 1);
  // no board: the patient with this job sits there already
  await expect(page.locator('.dc-card.is-patient')).toContainText('X-ray check-up');
  await page.locator('[data-test=dental-treat]').click();
  await step(page, 0.3);
  await treat(page);
  expect(await until(page, '[data-test=dental-option]')).toBe(true);
  await page.locator('[data-test=dental-option]:not([data-right="1"])').first().click();
  await expect(page.locator('.dc-why')).toContainText('Not quite.');
  expect(errors).toEqual([]);
});

test('Dental clinic: drilling on in a deep cavity opens the pulp, and it is covered', async ({ page }) => {
  const errors = await open(page);
  await begin(page, 7);
  await practise(page, 'deep');
  expect(await treat(page, 'bur')).toEqual(['numb', 'suction', 'drill', 'bur']);
  await page.locator('[data-test=mini-bur]').click();
  await settled(page);
  const tooth = (): Promise<{ left: number; open: boolean }> =>
    page.evaluate((id) => {
      const m = (window as any).__vsc.hall.rigs[id].set.molar.tooth;
      return { left: m.left, open: m.hole !== null };
    }, RIG);
  const at = await page.evaluate((id) => {
    const v = (window as any).__vsc;
    const { molar, object } = v.hall.rigs[id].set;
    const p = molar.spot(molar.tooth.at.x, molar.tooth.at.z).clone().applyMatrix4(object.matrixWorld);
    return v.screenAt(p.x, p.y, p.z);
  }, RIG);
  // the bur stays on one place: first the warning, then it is through
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  let warned = false;
  for (let i = 0; i < 80 && !(await tooth()).open; i++) {
    await step(page, 0.1);
    warned ||= (await hud(page)).flash?.text.startsWith('Stop here!') ?? false;
  }
  await page.mouse.up();
  expect(warned).toBe(true);
  expect((await tooth()).open).toBe(true);
  expect((await hud(page)).flash!.text).toContain('Too deep!');
  await expect(page.locator('.dc-steps')).toContainText('Pulp covered');
  expect(await treat(page)).toContain('cap');
  expect(await until(page, '[data-test=dental-option]')).toBe(true);
  await expect(page.locator('.dc-card.is-quiz')).toContainText('The pulp was opened.');
  expect(errors).toEqual([]);
});

test('Dental clinic: a day at the open clinic, with its score on the leaderboard', async ({ page }) => {
  test.setTimeout(600_000);
  const errors = await open(page, `/?manual=1&skip=1&q=low${EXTRA}`);
  const name = await joinClass(page);
  await begin(page, 7);
  await page.locator('[data-test=dental-open]').click();
  await step(page, 1);
  expect((await hud(page)).timeLeft).toBe(300);
  const tools: string[][] = [];
  let score = 0;
  for (let n = 0; n < 40; n++) {
    await page.locator('[data-test=dental-treat]').click();
    await step(page, 0.3);
    // the tool is not named here
    if (n === 0) expect((await hud(page)).task).toBe('Your patient cannot swallow while you work. Get the water out of the mouth first.');
    tools.push(await treat(page));
    expect(await until(page, '[data-test=dental-option]')).toBe(true);
    await page.locator('[data-test=dental-option][data-right="1"]').click();
    await step(page, 0.2);
    const h = await hud(page);
    expect(h.score).toBeGreaterThan(score);
    score = h.score;
    // the clock stands still while a question is up
    await step(page, 3);
    expect((await hud(page)).timeLeft).toBe(h.timeLeft);
    await page.locator('[data-test=dental-next]').click();
    await step(page, 1);
    if (h.timeLeft === 0) break;
  }
  expect(tools[0]).toEqual(['suction', 'scaler', 'polisher']);
  expect(tools).toContainEqual(['numb', 'suction', 'drill', 'gel', 'spray', 'bond', 'light', 'filling', 'light', 'filling', 'light', 'paper', 'trim']);
  await page.locator('[data-test=dental-result]').click();
  await step(page, 1);
  await expect(page.locator('[data-test=mini-result-score]')).toContainText(score.toLocaleString('en-GB').replace(',', '').slice(-3));
  const s = (await save(page)) as unknown as Saved;
  expect(s.scores['dental-clinic']).toBe(score);
  expect(score).toBeGreaterThan(650);
  expect(score).toBeLessThanOrEqual(3000);
  await page.locator('[data-test=mini-boards]').click();
  await step(page, 0.4);
  await page.locator('[data-test=boards-tab][data-board="dental-clinic"]').click();
  await expect(page.locator(`[data-test=boards-row][data-nick="${name}"]`)).toBeVisible();
  expect(errors).toEqual([]);
});

test('Dental clinic gives back everything it built, and stays inside the drawing limits', async ({ page }) => {
  const errors = await open(page);
  const drawn = (): Promise<{ geometries: number; textures: number; triangles: number; calls: number }> =>
    page.evaluate(async () => {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      return (window as any).__vsc.game.d.engine.info();
    });
  const round = async (): Promise<{ geometries: number; textures: number }> => {
    await begin(page, 7);
    for (const job of ['scale', 'fill', 'seal', 'deep', 'crown']) {
      await practise(page, job);
      const f = await drawn();
      expect(f.calls, `draw calls: ${job}`).toBeLessThan(150);
      expect(f.triangles, `triangles: ${job}`).toBeLessThan(200_000);
      await treat(page);
      expect(await until(page, '[data-test=dental-option]')).toBe(true);
      await page.locator('[data-test=dental-option][data-right="1"]').click();
      await page.locator('[data-test=dental-next]').click();
      await step(page, 0.8);
    }
    await page.locator('[data-test=mini-quit]').click();
    await step(page, 1.5);
    const f = await drawn();
    expect(f.calls, 'draw calls in front of the clinic').toBeLessThan(150);
    expect(f.triangles, 'triangles in front of the clinic').toBeLessThan(200_000);
    return f;
  };
  const one = await round();
  const two = await round();
  expect(two.geometries).toBeLessThanOrEqual(one.geometries);
  expect(two.textures).toBeLessThanOrEqual(one.textures);
  expect(errors).toEqual([]);
});
