// Shared steps for the end-to-end tests. The page is opened with ?manual=1, so the game only moves when a test
// calls step(): results do not depend on how fast the browser draws.
import { expect, type Page } from '@playwright/test';

/** extra address switches, e.g. E2E_QUERY="&world=grey&avatar=stub" to test on the plain-blocks campus */
const EXTRA = process.env.E2E_QUERY ?? '';
export const START = `/?manual=1&fresh=1&q=low${EXTRA}`;

export interface Save {
  xp: number;
  badges: string[];
  stamps: Record<string, { firstTry: number }>;
  quests: Record<string, { status: string; step: number; got: string[] }>;
  halls: string[];
  settings: { foldQuests: boolean; knowsCloser: boolean };
}

export async function open(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto(START);
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 120_000 });
  await step(page, 0.3);
  return errors;
}

/** Advance the game by this many seconds. */
export const step = (page: Page, seconds: number): Promise<void> => page.evaluate((s) => (window as any).__vsc.step(s), seconds);
export const save = (page: Page): Promise<Save> => page.evaluate(() => JSON.parse(JSON.stringify((window as any).__vsc.store.data)));
export const mode = (page: Page): Promise<string> => page.evaluate(() => (window as any).__vsc.game.mode);
export const phase = (page: Page): Promise<string | null> => page.evaluate(() => (window as any).__vsc.game.run?.phase ?? null);

/** Put the player down at a spot, facing a direction (0 = south, π/2 = east). */
export async function place(page: Page, x: number, z: number, yaw = 0, y = 0): Promise<void> {
  await page.evaluate(([px, pz, pyaw, py]) => (window as any).__vsc.game.player.teleport(px, pz, pyaw, py), [x, z, yaw, y]);
  await step(page, 0.3);
}

/** Wait until the picture has stopped sliding, so screen positions read from the game match what is drawn. */
export async function settled(page: Page): Promise<void> {
  await page.waitForFunction(() => (window as any).__vsc.game.viewSettled, null, { timeout: 60_000 });
  // one more drawn frame, so the camera used for picking is the one on screen
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}

/** Stand next to a character and talk until the chat closes. Returns the lines that were shown. */
export async function talkTo(page: Page, id: string, use: 'key' | 'button' = 'key'): Promise<string[]> {
  const at = await page.evaluate((who) => {
    const n = (window as any).__vsc.hall.npcs.find((x: any) => x.id === who);
    return { x: n.position.x, z: n.position.z, name: n.name };
  }, id);
  await place(page, at.x, at.z + 1.7, Math.PI);
  await expect(page.locator('[data-test=prompt]')).toContainText(`Talk to ${at.name}`);
  if (use === 'key') await page.keyboard.press('KeyE');
  else await page.locator('[data-test=prompt]').tap();
  await step(page, 0.4);
  expect(await mode(page)).toBe('dialogue');
  await expect(page.locator('[data-test=dialogue]')).toBeVisible();
  const lines: string[] = [];
  // let the key press that opened the chat pass before pressing again
  await page.waitForTimeout(250);
  for (let i = 0; i < 24 && (await mode(page)) === 'dialogue'; i++) {
    const line: string = await page.evaluate(() => {
      const d = (window as any).__vsc.game.dialogue;
      return d.lines[d.index];
    });
    if (lines[lines.length - 1] !== line) lines.push(line);
    // one press shows the whole line if it is still typing, the next moves on
    if (use === 'key') await page.keyboard.press('Enter');
    else await page.locator('[data-test=dialogue-next]').tap();
    await step(page, 0.1);
  }
  expect(await mode(page)).toBe('explore');
  await step(page, 0.8);
  return lines;
}

const ringAt = (page: Page, stationId: string): Promise<[number, number, number]> => page.evaluate((id) => (window as any).__vsc.stations.find((s: any) => s.id === id).position, stationId);

/** Stand on a station's ring, wherever it is: for one that is not on the ground. */
export async function placeOnRing(page: Page, stationId: string): Promise<void> {
  const p = await ringAt(page, stationId);
  await place(page, p[0], p[2], 0, p[1]);
}

/** Walk the last few metres to a station's ring with the W key, as a student would. */
export async function walkToRing(page: Page, stationId: string): Promise<void> {
  const p = await ringAt(page, stationId);
  // start 3.5 m west of the ring, facing east
  await place(page, p[0] - 3.5, p[2], Math.PI / 2);
  await expect(page.locator('[data-test=prompt]')).toBeHidden();
  await page.locator('#view').focus();
  await page.keyboard.down('KeyW');
  await step(page, 0.9);
  await page.keyboard.up('KeyW');
  await step(page, 0.3);
  const d = await page.evaluate(([x, z]) => {
    const q = (window as any).__vsc.game.player.position;
    return Math.hypot(q.x - x, q.z - z);
  }, [p[0], p[2]]);
  expect(d).toBeLessThan(2);
}

/** Screen position of a point on the seesaw beam, `distance` metres from the pivot on the heavy crate's side. */
export const beamPoint = (page: Page, distance: number): Promise<{ x: number; y: number }> =>
  page.evaluate((d) => {
    const v = (window as any).__vsc;
    const rig = v.hall.rigs['campus-seesaw'];
    rig.root.updateWorldMatrix(true, false);
    const e = rig.root.matrixWorld.elements;
    return v.screenAt(e[12] - e[0] * d, e[13] + rig.pivotHeight + 0.35, e[14] - e[2] * d);
  }, distance);

export const heavyCrate = (page: Page): Promise<{ x: number; y: number }> => page.evaluate(() => (window as any).__vsc.screenOf((window as any).__vsc.hall.rigs['campus-seesaw'].crates.heavy));
export const heavyDistance = (page: Page): Promise<number> =>
  page.evaluate(() => {
    const text = (window as any).__vsc.game.run.sim.readout()[0].value as string;
    return Number(/× ([\d.]+) m/.exec(text)?.[1]);
  });
