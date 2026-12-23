// The Chinese medicine hall: the walk to it, and the morning class on its court. The class is joined by hand
// (pointer and keys), in front of a camera (a made-up one that shows a picture of a person), and with a camera
// that is refused. Then on a phone, both ways up.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { mode, place, save, step, talkTo } from './helpers';

const START = `/?manual=1&q=low${process.env.E2E_QUERY ?? ''}`;
const picture = (name: string): string => `data:image/jpeg;base64,${readFileSync(new URL(`./fixtures/${name}.jpg`, import.meta.url)).toString('base64')}`;

async function openMuseum(page: Page, expected: RegExp = /^$/): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  // the tracker's own code writes its notes to the console as errors
  page.on('console', (m) => m.type() === 'error' && !m.text().startsWith('INFO:') && !expected.test(m.text()) && errors.push(m.text()));
  await page.goto(START);
  await ready(page);
  return errors;
}
async function ready(page: Page): Promise<void> {
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 120_000 });
  await step(page, 0.3);
}

async function joinCard(page: Page): Promise<void> {
  const post = await page.evaluate(() => {
    const p = (window as any).__vsc.hall.minigames.find((m: any) => m.id === 'baduanjin').position;
    return { x: p.x, z: p.z };
  });
  await place(page, post.x + 1.1, post.z + 0.6, -Math.PI / 2);
  await page.evaluate(() => (window as any).__vsc.game.beginMini('baduanjin', 7));
  await step(page, 2.2);
  await expect(page.locator('[data-test=mini-intro]')).toBeVisible();
}

const hud = (page: Page): Promise<{ score: number; round: number; task: string; form: string }> =>
  page.evaluate(() => {
    const x = (window as any).__vsc.game.mini.sim.hud();
    return { score: x.score, round: x.round, task: x.task, form: x.readout[1].value };
  });

/** Keep the pointer on the gold ring for some seconds, or this many pixels beside it. */
const follow = (page: Page, seconds: number, beside = 0): Promise<void> =>
  page.evaluate(
    ([secs, off]) => {
      const v = (window as any).__vsc;
      const canvas = document.getElementById('view')!;
      let ring: any = null;
      v.hall.dynamic.traverse((o: any) => {
        if (o.name === 'class-lead') ring = o.children[0];
      });
      const send = (type: string, p: { x: number; y: number }) =>
        canvas.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: 1, clientX: p.x + off, clientY: p.y + off }));
      let p = v.screenOf(ring);
      send('pointerdown', p);
      for (let t = 0; t < secs; t += 0.1) {
        p = v.screenOf(ring);
        send('pointermove', p);
        v.step(0.1, 0.05);
      }
      send('pointerup', p);
    },
    [seconds, beside] as const,
  );

/** A camera for the test: it shows whatever picture the test holds up. */
async function madeUpCamera(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 360;
    const g = canvas.getContext('2d')!;
    const w = window as any;
    w.__hold = (src: string) =>
      new Promise<void>((done) => {
        const i = new Image();
        i.onload = () => {
          g.drawImage(i, 0, 0);
          done();
        };
        i.src = src;
      });
    // a real camera's picture is never quite still
    setInterval(() => {
      g.fillStyle = `rgb(${Math.floor(performance.now() / 20) % 255}, 0, 0)`;
      g.fillRect(0, 0, 2, 2);
    }, 40);
    navigator.mediaDevices.getUserMedia = async () => (w.__stream = canvas.captureStream(30));
  });
}

test('the lawn path and the garden gate both lead into the Chinese medicine hall, with no doors to load', async ({ page }) => {
  const errors = await openMuseum(page);
  const here = (): Promise<string | null> => page.evaluate(() => (window as any).__vsc.hall.current?.id ?? null);
  const walk = async (x: number, z: number): Promise<void> => {
    await page.evaluate(([px, pz]) => {
      const player = (window as any).__vsc.game.player;
      player.walkTo(player.position.clone().set(px, 0, pz));
    }, [x, z]);
    let left = Infinity;
    for (let t = 0; t < 40 && left > 0.5; t++) {
      await step(page, 1);
      left = await page.evaluate(([px, pz]) => Math.hypot((window as any).__vsc.game.player.position.x - px, (window as any).__vsc.game.player.position.z - pz), [x, z]);
    }
    expect(left, `walked to (${x}, ${z})`).toBeLessThan(0.5);
  };
  await place(page, 0, 24, -Math.PI / 2);
  expect(await here()).toBeNull();
  await walk(-13.6, 25.7);
  expect(await here()).toBe('tcm');
  await walk(-21.5, 27);
  await walk(-24.2, 29.2);
  await walk(-31, 29.2);
  expect(await here()).toBe('tcm');
  await walk(-24.2, 29.2);
  await walk(-21.5, 27);
  await walk(-18.75, 25.8);
  await walk(-18.75, 22.6);
  expect(await here()).toBeNull();
  expect(errors).toEqual([]);
});

test('the class is joined by hand: the closer the dot stays to the ring, the more points', async ({ page }) => {
  const errors = await openMuseum(page);
  await joinCard(page);
  // the card says what the camera is for before it is asked for
  await expect(page.locator('[data-test=mini-promise]')).toContainText('Nothing is recorded, kept or sent');
  await page.locator('[data-test=mini-start-hand]').click();
  await step(page, 1.2);
  expect((await hud(page)).task).toContain('Hold up the sky');
  await expect(page.locator('[data-test=class-mirror]')).toHaveCount(0);

  await follow(page, 16.6);
  const close = (await hud(page)).score;
  expect(close).toBeGreaterThanOrEqual(45);
  expect(close).toBeLessThanOrEqual(50);
  // loosely, then not at all
  await follow(page, 16.5, 14);
  const loose = (await hud(page)).score - close;
  expect(loose).toBeGreaterThan(5);
  expect(loose).toBeLessThan(close);
  const before = (await hud(page)).score;
  await step(page, 16.5);
  expect((await hud(page)).score - before).toBeLessThanOrEqual(5);

  // the arrow keys move the dot too
  const dot = () => page.evaluate(() => {
    let at: any = null;
    (window as any).__vsc.hall.dynamic.traverse((o: any) => o.name === 'class-lead' && (at = o.children[1].position));
    return { y: at.y, z: at.z };
  });
  const from = await dot();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowLeft');
  await step(page, 0.1);
  const to = await dot();
  expect(to.y).toBeGreaterThan(from.y);
  expect(to.z).toBeGreaterThan(from.z);

  await step(page, 90);
  await expect(page.locator('[data-test=mini-result]')).toBeVisible();
  const kept = (await save(page)) as unknown as { scores: Record<string, number> };
  expect(kept.scores.baduanjin).toBeGreaterThanOrEqual(close + loose);
  await page.locator('[data-test=mini-leave]').click();
  await step(page, 0.5);
  expect(await mode(page)).toBe('explore');

  // the class counts for Mdm Lau's quest, though it was joined before she asked
  await page.evaluate(() => {
    const v = (window as any).__vsc;
    v.store.data.stamps['tcm-baduanjin'] = { firstTry: 2 };
    v.game.reloadProgress();
  });
  await talkTo(page, 'tcm-leader');
  expect((await save(page)).quests['tcm-morning-class']).toMatchObject({ status: 'active', step: 2 });
  await talkTo(page, 'tcm-leader');
  expect((await save(page)).badges).toContain('tcm-classmate');
  expect(errors).toEqual([]);
});

test('the class is joined in front of a camera: raised hands begin it, and the camera goes off at the end', async ({ page }) => {
  await madeUpCamera(page);
  const errors = await openMuseum(page);
  await joinCard(page);
  await page.locator('[data-test=mini-start]').click();
  await expect(page.locator('[data-test=class-mirror]')).toBeVisible();
  const until = (what: string) =>
    page.waitForFunction(
      (text) => {
        (window as any).__vsc.step(0.1);
        return (window as any).__vsc.game.mini.sim.hud().task.includes(text);
      },
      what,
      { timeout: 90_000, polling: 200 },
    );
  // an empty picture: the class waits
  await until('raise both hands');
  await step(page, 1.5);
  await expect(page.locator('[data-test=class-mirror]')).toContainText('I cannot see you');
  // somebody walks in and raises both hands
  await page.evaluate((src) => (window as any).__hold(src), picture('hands-up'));
  await until('Next: Hold up the sky');

  // on to the second movement; holding its pose while the leader does earns points there, and nothing was earned before
  await step(page, 16.5 + 2.5 + 1.8);
  const before = (await hud(page)).score;
  await page.evaluate((src) => (window as any).__hold(src), picture('bow-left'));
  for (let t = 0; t < 4; t += 0.25) {
    await page.waitForTimeout(220);
    await step(page, 0.25);
  }
  expect((await hud(page)).form).toMatch(/Excellent|Good/);
  // the student's own character stretches its left arm out as the picture does
  const arm = await page.evaluate(() => (window as any).__vsc.game.mini.sim.me().pose.upper[0][0]);
  expect(arm).toBeGreaterThan(0.8);
  await step(page, 12);
  expect((await hud(page)).score).toBeGreaterThan(before + 5);

  await page.locator('[data-test=mini-quit]').click();
  await step(page, 0.3);
  expect(await mode(page)).toBe('explore');
  expect(await page.evaluate(() => (window as any).__stream.getTracks().map((t: MediaStreamTrack) => t.readyState))).toEqual(['ended']);
  expect(errors).toEqual([]);
});

test('a camera that is refused leaves the way by hand, and a page loaded again comes straight back to the class', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError'));
  });
  const errors = await openMuseum(page);
  await joinCard(page);
  await page.locator('[data-test=mini-start]').click();
  await step(page, 0.3);
  await expect(page.locator('[data-test=mini-by-hand]')).toBeVisible();
  await expect(page.locator('[data-test=mini-task]')).toContainText('not allowed');
  // some hosts load the page again once the camera is allowed
  await page.reload();
  await ready(page);
  await step(page, 2);
  await expect(page.locator('[data-test=mini-intro]')).toContainText('Morning class');
  await page.locator('[data-test=mini-start]').click();
  await step(page, 0.3);
  await page.locator('[data-test=mini-by-hand]').click();
  await step(page, 0.5);
  await expect(page.locator('[data-test=mini-left]')).toBeVisible();
  await page.locator('[data-test=mini-quit]').click();
  await step(page, 0.3);
  // left by their own choice: next time the page opens as it always does
  await page.reload();
  await ready(page);
  expect(await mode(page)).toBe('explore');
  expect(errors).toEqual([]);
});

for (const size of [
  { name: 'upright', width: 390, height: 844 },
  { name: 'on its side', width: 844, height: 390 },
]) {
  test.describe(`on a phone held ${size.name}`, () => {
    test.use({ hasTouch: true, viewport: { width: size.width, height: size.height } });
    test('the class fits the screen, by hand and by camera', async ({ page }) => {
      await madeUpCamera(page);
      const errors = await openMuseum(page);
      const inside = async (id: string): Promise<void> => {
        const b = (await page.locator(`[data-test=${id}]`).boundingBox())!;
        expect(b.x, id).toBeGreaterThanOrEqual(0);
        expect(b.y, id).toBeGreaterThanOrEqual(0);
        expect(b.x + b.width, id).toBeLessThanOrEqual(size.width + 0.5);
        expect(b.y + b.height, id).toBeLessThanOrEqual(size.height + 0.5);
      };
      await joinCard(page);
      for (const id of ['mini-start', 'mini-start-hand', 'mini-leave', 'mini-promise']) await inside(id);
      await page.locator('[data-test=mini-start-hand]').tap();
      await step(page, 2);
      for (const id of ['mini-left', 'mini-up', 'mini-down', 'mini-right', 'mini-quit', 'mini-task']) await inside(id);
      await follow(page, 14);
      await page.locator('[data-test=mini-quit]').tap();
      await step(page, 0.5);
      await joinCard(page);
      await page.locator('[data-test=mini-start]').tap();
      await step(page, 0.3);
      for (const id of ['class-mirror', 'mini-quit', 'mini-task', 'mini-readout']) await inside(id);
      // the mirror covers neither the line that says what to do nor the dock
      const box = async (id: string) => (await page.locator(`[data-test=${id}]`).boundingBox())!;
      const [mirror, task, dock] = [await box('class-mirror'), await box('mini-task'), await box('mini-readout')];
      expect(mirror.y).toBeGreaterThanOrEqual(task.y + task.height - 1);
      expect(mirror.y + mirror.height).toBeLessThanOrEqual(dock.y);
      expect(errors).toEqual([]);
    });
  });
}
