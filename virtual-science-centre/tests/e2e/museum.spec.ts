// The museum as one connected place: a walk from the forecourt into each hall and back, then north through both
// openings to the concourse, the avenue, the fun fair and the mangrove, with no page load in between, the passport and the map opened inside a hall, and a station on the campus (the hand generator)
// taken from its ring to its stamp.
import { expect, test, type Page } from '@playwright/test';
import { mode, open, phase, place, save, step, talkTo } from './helpers';

/** the three openings in the campus hedge, in the order the walk takes them, with a spot a few steps inside each hall */
const HALLS = [
  { id: 'plane', inside: { x: 47, z: 1 } },
  { id: 'rocket', inside: { x: 0, z: 42.5 } },
  { id: 'ocean', inside: { x: -47, z: 1 } },
] as const;
/** where the promenade meets the main path: every walk between halls passes through here */
const JUNCTION = { x: 0, z: 1 };

/**
 * The way north, one leg after another: up the east path through its opening in the hedge to the concourse,
 * up the avenue into the fun fair and back, into a hall of the first row and back, west along the concourse
 * to the mangrove and back, then down the west path through the other opening to the promenade.
 * `hall` is where each leg must end: a part's id, or null for the campus, the concourse and the avenue.
 */
const NORTH: { name: string; to: { x: number; z: number }; hall: string | null }[] = [
  { name: 'along the promenade to the east path', to: { x: 23.65, z: 1 }, hall: null },
  { name: 'through the north-east opening', to: { x: 23.65, z: -24 }, hall: null },
  { name: 'on to the concourse', to: { x: 23.65, z: -35.5 }, hall: null },
  { name: 'to the foot of the avenue', to: { x: 26, z: -35.5 }, hall: null },
  { name: 'up the avenue', to: { x: 26, z: -104 }, hall: null },
  { name: 'into the fun fair', to: { x: 26, z: -114 }, hall: 'fair' },
  { name: 'back down the avenue', to: { x: 26, z: -35.5 }, hall: null },
  { name: 'along the concourse to the Chemistry works', to: { x: 3, z: -35.5 }, hall: null },
  { name: 'into the Chemistry works', to: { x: 3, z: -46 }, hall: 'chem' },
  { name: 'back to the concourse', to: { x: 3, z: -35.5 }, hall: null },
  { name: 'west along the concourse', to: { x: -54, z: -35.5 }, hall: null },
  { name: 'through the mangrove opening', to: { x: -64, z: -35.5 }, hall: 'mangrove' },
  { name: 'back to the concourse', to: { x: -54, z: -35.5 }, hall: null },
  { name: 'to the head of the west path', to: { x: -23.65, z: -35.5 }, hall: null },
  { name: 'through the north-west opening', to: { x: -23.65, z: -14 }, hall: null },
  { name: 'down to the promenade', to: { x: -23.65, z: 1 }, hall: null },
];

const hallNow = (page: Page): Promise<string | null> => page.evaluate(() => (window as any).__vsc.hall.current?.id ?? null);
const hallName = (page: Page, id: string): Promise<string> => page.evaluate((hall) => (window as any).__vsc.hall.zones.find((z: any) => z.id === hall).name, id);

/** Walk to a spot as a tap on the ground would, stepping the game until the student is there. */
async function walk(page: Page, to: { x: number; z: number }): Promise<void> {
  await page.evaluate(([x, z]) => {
    const player = (window as any).__vsc.game.player;
    player.walkTo(player.position.clone().set(x, 0, z));
  }, [to.x, to.z]);
  let left = Infinity;
  // a minute and a half of walking is far more than any leg here needs
  for (let t = 0; t < 90 && left > 0.5; t++) {
    await step(page, 1);
    left = await page.evaluate(([x, z]) => {
      const p = (window as any).__vsc.game.player.position;
      return Math.hypot(p.x - x, p.z - z);
    }, [to.x, to.z]);
  }
  expect(left, `walked to within reach of (${to.x}, ${to.z})`).toBeLessThan(0.5);
}

test('one connected museum: a walk into every hall and back, with the passport and the map open inside', async ({ page }) => {
  const errors = await open(page);
  expect(await mode(page)).toBe('explore');

  // the grand tour is open once the first quest is done: that quest has its own test, so here it is marked as finished
  await page.evaluate(() => {
    const store = (window as any).__vsc.store;
    store.data.quests.balance = { status: 'done', step: 0, got: [] };
    store.save();
  });
  await talkTo(page, 'guide');
  expect((await save(page)).quests.tour).toMatchObject({ status: 'active', step: 0 });

  // marks that a page load or a new canvas would lose
  let loads = 0;
  page.on('load', () => loads++);
  await page.evaluate(() => {
    const w = window as any;
    w.__kept = { canvas: document.getElementById('view'), game: w.__vsc.game, scene: w.__vsc.hall.scene };
  });

  // from the forecourt, clear of the sign and the guide, down to the promenade
  await place(page, 9, -4, 0);
  expect(await hallNow(page)).toBeNull();
  await walk(page, { x: 9, z: JUNCTION.z });

  const visited: string[] = [];
  for (const hall of HALLS) {
    const name = await hallName(page, hall.id);
    await walk(page, JUNCTION);
    expect(await hallNow(page)).toBeNull();
    await walk(page, hall.inside);
    expect(await hallNow(page)).toBe(hall.id);
    expect(await mode(page)).toBe('explore');
    visited.push(hall.id);
    // walking in is the visit the grand tour asks for
    const tour = (await save(page)).quests.tour;
    if (visited.length < HALLS.length) expect([...tour.got].sort()).toEqual([...visited].sort());
    else expect(tour).toMatchObject({ status: 'active', step: 1 });

    // the passport opens inside the hall, on this hall's stamps where it has stations
    await page.keyboard.press('Tab');
    const passport = page.locator('[data-panel=passport]');
    await expect(passport).toBeVisible();
    expect(await mode(page)).toBe('menu');
    const stamps = page.locator(`[data-test=stamps-${hall.id}]`);
    if (await stamps.count()) await expect(stamps).toHaveAttribute('open', '');
    await page.keyboard.press('Escape');
    await expect(passport).toBeHidden();

    // and so does the map, which knows where the student is and shows them there
    await page.keyboard.press('KeyM');
    const map = page.locator('[data-panel=map]');
    await expect(map).toBeVisible();
    await expect(page.locator('[data-test=map-where]')).toContainText(name);
    await expect(page.locator('[data-test=map-you]')).toBeVisible();
    // the closer look is of this hall
    await page.locator('[data-test=map-view-part]').click();
    await expect(page.locator('[data-test=map-sheet]')).toHaveAttribute('data-view', hall.id);
    await expect(page.locator('[data-test=map-view-part]')).toHaveText(name);
    await expect(page.locator('[data-test=map-you]')).toBeVisible();
    if (hall.id === 'plane') await page.screenshot({ path: test.info().outputPath('map-in-hall.png') });
    await page.keyboard.press('Escape');
    await expect(map).toBeHidden();
    expect(await mode(page)).toBe('explore');

    // back out the way the student came
    await walk(page, JUNCTION);
    expect(await hallNow(page)).toBeNull();
  }

  // back on the campus the quest tracker sends the student to the guide, and the map says campus again
  await expect(page.locator('[data-test=hud-quests]')).toContainText('Grand tour');
  await page.keyboard.press('KeyM');
  await expect(page.locator('[data-test=map-where]')).toContainText('on the paths');
  await page.keyboard.press('Escape');

  // the way north: both openings in the north hedge, the concourse, the avenue, the fun fair, a hall of the first row and the mangrove
  await walk(page, JUNCTION);
  const seen = new Set<string>();
  for (const leg of NORTH) {
    await walk(page, leg.to);
    expect(await hallNow(page), leg.name).toBe(leg.hall);
    expect(await mode(page)).toBe('explore');
    if (!leg.hall || seen.has(leg.hall)) continue;
    seen.add(leg.hall);
    // the map knows each new part: where the student is, and a closer look at it with the way back out
    const name = await hallName(page, leg.hall);
    await page.keyboard.press('KeyM');
    await expect(page.locator('[data-test=map-where]')).toContainText(name);
    await page.locator('[data-test=map-view-part]').click();
    await expect(page.locator('[data-test=map-sheet]')).toHaveAttribute('data-view', leg.hall);
    await expect(page.locator('[data-test=map-way-all]')).toBeVisible();
    await expect(page.locator('[data-test=map-you]')).toBeVisible();
    // the whole museum shows all fifteen parts and the campus
    await page.locator('[data-test=map-view-all]').click();
    await expect(page.locator('[data-test^=map-part-]')).toHaveCount(16);
    if (leg.hall === 'fair') await page.screenshot({ path: test.info().outputPath('map-whole-museum.png') });
    await page.keyboard.press('Escape');
    // a part with no stations yet has no stamps to list in the passport
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-panel=passport]')).toBeVisible();
    const built = await page.evaluate((hall) => (window as any).__vsc.stations.some((s: any) => s.hall === hall), leg.hall);
    await expect(page.locator(`[data-test=stamps-${leg.hall}]`)).toHaveCount(built ? 1 : 0);
    await page.keyboard.press('Escape');
    expect(await mode(page)).toBe('explore');
  }
  expect([...seen].sort()).toEqual(['chem', 'fair', 'mangrove']);
  // the concourse and the avenue count as the museum's paths
  await walk(page, JUNCTION);
  expect(await hallNow(page)).toBeNull();

  // one page, one canvas, one scene from start to finish: no portal
  expect(loads).toBe(0);
  expect(
    await page.evaluate(() => {
      const w = window as any;
      return { canvas: document.getElementById('view') === w.__kept.canvas, game: w.__vsc.game === w.__kept.game, scene: w.__vsc.hall.scene === w.__kept.scene, canvases: document.querySelectorAll('canvas#view').length };
    }),
  ).toEqual({ canvas: true, game: true, scene: true, canvases: 1 });
  expect(page.url()).toContain('manual=1');
  expect(errors).toEqual([]);
});

test('the hand generator: turned to solved with its buttons, both checks answered, the stamp', async ({ page }) => {
  const STATION = 'campus-generator';
  const errors = await open(page);

  // step into the ring and start the station
  const ring = await page.evaluate((id) => (window as any).__vsc.stations.find((s: any) => s.id === id).position, STATION);
  await place(page, ring[0], ring[2], 0);
  await expect(page.locator('[data-test=prompt]')).toContainText('Start the station');
  await page.keyboard.press('KeyE');
  await step(page, 2.5);
  expect(await mode(page)).toBe('station');
  expect(await phase(page)).toBe('question');
  await expect(page.locator('[data-test=station-question]')).not.toBeEmpty();
  const go = page.locator('[data-test=station-next]');
  await go.click();
  await step(page, 1.5);
  expect(await phase(page)).toBe('try');
  await expect(go).toBeDisabled();

  // every control the experiment offers has its button; turning quickly is what the station asks for
  const controls: string[] = await page.evaluate(() => (window as any).__vsc.game.run.sim.controls().map((c: any) => c.id));
  expect(controls.length).toBeGreaterThan(0);
  for (const id of controls) await expect(page.locator(`[data-test=sim-${id}]`)).toBeVisible();
  const solved = (): Promise<boolean> => page.evaluate(() => !!(window as any).__vsc.game.run.sim.solved);
  expect(await solved()).toBe(false);
  for (const id of [...controls].sort((a, b) => Number(b === 'fast') - Number(a === 'fast'))) {
    const button = page.locator(`[data-test=sim-${id}]`);
    if (await button.isDisabled()) continue;
    await button.click();
    for (let t = 0; t < 8 && !(await solved()); t++) await step(page, 1);
    if (await solved()) break;
  }
  expect(await solved()).toBe(true);
  await expect(go).toBeEnabled();
  await page.screenshot({ path: test.info().outputPath('generator-solved.png') });
  await go.click();
  await step(page, 0.3);

  // the explanation, then the checks, answered from the station's own data
  expect(await phase(page)).toBe('explain');
  await expect(page.locator('[data-test=station-explain] li').first()).toBeVisible();
  await go.click();
  await step(page, 0.2);
  expect(await phase(page)).toBe('check');
  const checks: { kind: 'mcq' | 'number'; answer: number }[] = await page.evaluate(() => (window as any).__vsc.game.run.station.checks.map((c: any) => ({ kind: c.kind, answer: c.answer })));
  expect(checks).toHaveLength(2);
  const feedback = page.locator('[data-test=station-feedback]');
  for (const check of checks) {
    await expect(page.locator('[data-test=station-check-prompt]')).not.toBeEmpty();
    if (check.kind === 'mcq') await page.locator(`[data-test=opt-${check.answer}]`).click();
    else {
      await page.locator('[data-test=answer]').fill(String(check.answer));
      await page.locator('[data-test=answer]').press('Enter');
    }
    await expect(feedback).toContainText('Correct');
    await page.locator('[data-test=station-check-next]').click();
    await step(page, 0.2);
  }

  // the stamp
  expect(await phase(page)).toBe('stamp');
  await expect(page.locator('[data-test=station-stamp]')).toContainText('Stamp added to your passport');
  const s = await save(page);
  expect(s.stamps[STATION]).toEqual({ firstTry: checks.length });
  expect(s.xp).toBeGreaterThan(0);
  expect(s.badges).toContain('first-stamp');
  await go.click();
  await step(page, 2.5);
  expect(await mode(page)).toBe('explore');

  // the passport and the map both show it stamped
  await page.keyboard.press('Tab');
  await expect(page.locator(`[data-test=stamp-${STATION}]`)).toHaveAttribute('data-stamped', 'yes');
  await expect(page.locator('[data-test=stamps-campus]')).toHaveAttribute('data-got', '1');
  await expect(page.locator('[data-test=stamps-count-campus]')).toContainText('1 of');
  await page.keyboard.press('Escape');
  await page.keyboard.press('KeyM');
  await expect(page.locator(`[data-test=map-station-${STATION}]`)).toHaveClass(/is-done/);
  await page.keyboard.press('Escape');
  expect(await mode(page)).toBe('explore');
  expect(errors).toEqual([]);
});
