// The tongue reader's mirror, in front of a made-up camera that holds up a made-up tongue and a sheet of paper: the
// result stays while the student looks at the other tabs, a new look takes its place, and leaving clears it. Nothing is
// written to the browser's storage or sent, and the camera is off whenever it is not needed.
import { expect, test, type Page } from '@playwright/test';
import { BOX, ZONE } from '../../src/pages/tongue-check/mirror';
import { NAMES } from '../../src/pages/tongue-check/names';
import { LIGHTS, SKIN, picture, type Made } from '../tongues';
import { fromLab, toSrgb } from '../../src/pages/tongue-check/model';
import { mode, open, place, step } from './helpers';

/** A camera that shows whatever tongue the test holds up; `refuse` makes the next request fail. */
async function madeUpCamera(page: Page): Promise<void> {
  await page.addInitScript(
    ({ ZONE, BOX, skin }) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 552;
      const g = canvas.getContext('2d')!;
      const w = window as any;
      w.__streams = [];
      w.__hold = (tongue: number[], width: number, height: number, paper: number[]) => {
        const small = document.createElement('canvas');
        small.width = width;
        small.height = height;
        small.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(tongue), width, height), 0, 0);
        // the mirror enlarges the middle of a small picture 1.15 times, and turns left and right round
        g.setTransform(-480, 0, 0, 480, 516, 36);
        g.fillStyle = skin;
        g.fillRect(-1, -1, 3, 3);
        g.drawImage(small, ZONE.x, ZONE.y, ZONE.w, ZONE.h);
        g.fillStyle = `rgb(${paper.join(',')})`;
        g.fillRect(BOX.x - 0.02, BOX.y - 0.02, BOX.w + 0.04, BOX.h + 0.04);
      };
      setInterval(() => {
        // a real camera's picture is never quite still
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.fillStyle = `rgb(${Math.floor(performance.now() / 20) % 255}, 0, 0)`;
        g.fillRect(0, 0, 2, 2);
      }, 40);
      navigator.mediaDevices.getUserMedia = async () => {
        if (w.__refuse) throw new DOMException('no', 'NotAllowedError');
        const s = canvas.captureStream(30);
        w.__streams.push(s);
        return s;
      };
    },
    { ZONE, BOX, skin: `rgb(${fromLab(SKIN).map((c) => Math.round(toSrgb(c))).join(',')})` },
  );
}
async function hold(page: Page, m: Omit<Made, 'light'>): Promise<void> {
  const p = picture({ ...m, light: LIGHTS.day, noise: 2 });
  await page.evaluate(([t, w, h, paper]) => (window as any).__hold(t, w, h, paper), [[...p.tongue.data], p.tongue.width, p.tongue.height, [...p.paper.data.slice(0, 3)]] as const);
}
const tracks = (page: Page): Promise<string[]> => page.evaluate(() => (window as any).__streams.flatMap((s: MediaStream) => s.getTracks().map((t) => t.readyState)));
const tab = (page: Page, name: string) => page.locator('.tc-tabs button', { hasText: name }).click();
/** Walk up to the stand on the porch and open tongue diagnosis. */
async function openReader(page: Page): Promise<void> {
  await place(page, -22.9, 32.1, -Math.PI / 2);
  await expect(page.locator('[data-test=prompt]')).toBeVisible();
  await page.keyboard.press('KeyE');
  await step(page, 0.4);
  await expect(page.locator('.tc-tabs')).toBeVisible();
}
async function takeLook(page: Page): Promise<void> {
  await page.locator('.tc-main .vsc-btn.is-primary').click();
  const take = page.locator('.tc-side .vsc-btn.is-primary');
  await expect(take).toBeEnabled({ timeout: 30_000 });
  await take.click();
  await expect(page.locator('.tc-result')).toBeVisible({ timeout: 30_000 });
}
const names = (page: Page): Promise<string[]> => page.locator('.tc-says h4').evaluateAll((all) => all.map((e) => e.lastChild!.textContent!));

test('the result of the mirror stays on every tab, with its meaning beside it, until a new look or until the page closes', async ({ page }) => {
  test.slow();
  await madeUpCamera(page);
  const errors = await open(page);
  await openReader(page);
  const stored = (): Promise<string> => page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie]));
  const before = await stored();
  const sent: string[] = [];
  page.on('request', (r) => {
    if (!/^(data|blob):/.test(r.url())) sent.push(r.url());
  });

  await hold(page, { body: 'red', coat: 'yellow', cracks: true });
  await tab(page, 'Mirror');
  await expect(page.locator('.tc-notice')).toBeVisible();
  expect(await tracks(page)).toEqual([]);
  await takeLook(page);
  // the camera is off as soon as the still is taken
  expect(await tracks(page)).toEqual(['ended']);
  expect(await names(page)).toEqual([NAMES.red.name, NAMES.yellow.name, NAMES.cracks.name]);
  for (const [i, f] of (['red', 'yellow', 'cracks'] as const).entries()) await expect(page.locator('.tc-says').nth(i)).toContainText(`Tradition: ${NAMES[f].reads}.`);
  // on a computer the meaning stands beside its finding
  const [left, right] = [(await page.locator('.tc-says > div').nth(0).boundingBox())!, (await page.locator('.tc-says > div').nth(1).boundingBox())!];
  expect(right.x).toBeGreaterThanOrEqual(left.x + left.width);
  expect(Math.abs(right.y - left.y)).toBeLessThan(2);
  await page.screenshot({ path: test.info().outputPath('result.png') });

  // the other tabs show it in one line, and coming back shows it in full, without the camera
  for (const other of ['Learn', 'Match']) {
    await tab(page, other);
    await expect(page.locator('.tc-kept')).toBeVisible();
    await expect(page.locator('.tc-kept')).toContainText(NAMES.red.name);
    await expect(page.locator('.tc-kept')).toContainText(`Tradition: ${NAMES.cracks.reads}.`);
    await page.screenshot({ path: test.info().outputPath(`${other.toLowerCase()}.png`) });
    await tab(page, 'Mirror');
    expect(await names(page)).toEqual([NAMES.red.name, NAMES.yellow.name, NAMES.cracks.name]);
    await expect(page.locator('.tc-kept')).toHaveCount(0);
  }
  await tab(page, 'Learn');
  await page.locator('.tc-kept').click();
  await expect(page.locator('.tc-result')).toBeVisible();
  expect(await tracks(page)).toEqual(['ended']);

  // a new look that is given up, by the button or by another tab, leaves the old one and switches the camera off
  await page.getByRole('button', { name: 'Look again' }).click();
  await expect(page.locator('.tc-look')).toBeVisible();
  expect((await tracks(page)).at(-1)).toBe('live');
  await page.getByRole('button', { name: 'Turn the camera off' }).click();
  expect(await names(page)).toContain(NAMES.yellow.name);
  await page.getByRole('button', { name: 'Look again' }).click();
  await expect(page.locator('.tc-look')).toBeVisible();
  await tab(page, 'Learn');
  await expect(page.locator('.tc-kept')).toBeVisible();
  expect(await tracks(page)).toEqual(['ended', 'ended', 'ended']);
  // and so does a camera that is refused the second time
  await tab(page, 'Mirror');
  await page.evaluate(() => ((window as any).__refuse = true));
  await page.getByRole('button', { name: 'Look again' }).click();
  await expect(page.locator('.tc-note.is-warn')).toContainText('not allowed');
  expect(await names(page)).toContain(NAMES.yellow.name);
  await page.evaluate(() => ((window as any).__refuse = false));

  // a new look takes its place
  await hold(page, { body: 'purple', coat: 'thick', marks: true });
  await takeLook(page);
  expect(await names(page)).toEqual([NAMES.purple.name, NAMES.thick.name, NAMES.marks.name]);
  await tab(page, 'Match');
  await expect(page.locator('.tc-kept')).toContainText(NAMES.purple.name);
  await expect(page.locator('.tc-kept')).not.toContainText(NAMES.red.name);

  // closing the page clears it
  await page.keyboard.press('Escape');
  await step(page, 0.4);
  expect(await mode(page)).toBe('explore');
  await openReader(page);
  await expect(page.locator('.tc-kept')).toHaveCount(0);
  await tab(page, 'Mirror');
  await expect(page.locator('.tc-notice')).toBeVisible();
  await expect(page.locator('.tc-result')).toHaveCount(0);
  expect(new Set(await tracks(page))).toEqual(new Set(['ended']));
  expect(await stored()).toBe(before);
  expect(sent).toEqual([]);
  expect(errors).toEqual([]);
});

test('a camera that is refused leaves the notice, with the way back to the game', async ({ page }) => {
  await madeUpCamera(page);
  await page.addInitScript(() => ((window as any).__refuse = true));
  const errors = await open(page);
  await openReader(page);
  await tab(page, 'Mirror');
  await page.locator('.tc-main .vsc-btn.is-primary').click();
  await expect(page.locator('.tc-note.is-warn')).toContainText('The camera was not allowed, and that is fine.');
  await tab(page, 'Learn');
  await expect(page.locator('.tc-kept')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('a page that is loaded again when the camera is allowed comes straight back to the mirror', async ({ page }) => {
  await madeUpCamera(page);
  // the first request is turned down, as on a host that then loads the page again; from then on the camera works
  await page.addInitScript(() => ((window as any).__refuse = window.name !== 'allowed'));
  const errors = await open(page);
  await openReader(page);
  await tab(page, 'Mirror');
  await page.locator('.tc-main .vsc-btn.is-primary').click();
  await expect(page.locator('.tc-note.is-warn')).toContainText('not allowed');
  await page.evaluate(() => (window.name = 'allowed'));
  await page.reload();
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
  await step(page, 0.4);
  await expect(page.locator('.tc-main')).toContainText('The page was loaded again to let the camera in.');
  await hold(page, { body: 'red', coat: 'yellow' });
  await takeLook(page);
  expect(await names(page)).toContain(NAMES.red.name);
  // left by their own choice: next time the game opens as it always does
  await page.keyboard.press('Escape');
  await step(page, 0.4);
  expect(await mode(page)).toBe('explore');
  await page.reload();
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
  await step(page, 0.4);
  expect(await mode(page)).toBe('explore');
  expect(errors).toEqual([]);
});

for (const size of [
  { name: 'upright', width: 390, height: 844 },
  { name: 'on its side', width: 844, height: 390 },
]) {
  test.describe(`on a phone held ${size.name}`, () => {
    test.use({ hasTouch: true, viewport: { width: size.width, height: size.height } });
    test('the result fits, and can be scrolled to its end', async ({ page }) => {
      await madeUpCamera(page);
      const errors = await open(page);
      await openReader(page);
      await hold(page, { body: 'purple', coat: 'peeled', marks: true, cracks: true });
      await tab(page, 'Mirror');
      await takeLook(page);
      await page.screenshot({ path: test.info().outputPath('result.png') });
      const main = (await page.locator('.tc-main').boundingBox())!;
      for (const el of await page.locator('.tc-says, .tc-says p, .tc-pics, .tc-result > .tc-note, .tc-acts, .tc-ask').all()) {
        await el.scrollIntoViewIfNeeded();
        const b = (await el.boundingBox())!;
        expect(b.x).toBeGreaterThanOrEqual(main.x - 0.5);
        expect(b.x + b.width).toBeLessThanOrEqual(main.x + main.width + 0.5);
      }
      const end = (await page.locator('.tc-ask').boundingBox())!;
      expect(end.y + end.height).toBeLessThanOrEqual(main.y + main.height + 1);
      if (size.width < 640) {
        // each meaning right below its finding
        const [a, b] = [(await page.locator('.tc-says > div').nth(0).boundingBox())!, (await page.locator('.tc-says > div').nth(1).boundingBox())!];
        expect(b.x).toBeCloseTo(a.x, 0);
        expect(b.y).toBeGreaterThanOrEqual(a.y + a.height);
      }
      await tab(page, 'Learn');
      const line = (await page.locator('.tc-kept').boundingBox())!;
      expect(line.x).toBeGreaterThanOrEqual(0);
      expect(line.x + line.width).toBeLessThanOrEqual(size.width);
      expect(errors).toEqual([]);
    });
  });
}
