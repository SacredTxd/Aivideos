// The first playable slice from end to end: a quest from Kai, the seesaw station in the world, both checks answered
// wrong and then right, the passport stamp, and the quest handed in.
import { expect, test } from '@playwright/test';
import { beamPoint, heavyCrate, heavyDistance, mode, open, phase, save, settled, step, talkTo, walkToRing } from './helpers';

const STATION = 'campus-seesaw';

test('a quest, the seesaw station with wrong and right answers, the stamp and the reward', async ({ page }) => {
  const errors = await open(page);
  expect(await mode(page)).toBe('explore');
  await expect(page.locator('[data-test=hud-quests]')).toContainText('Find someone');
  await expect(page.locator('[data-test=hud-level]')).toContainText('Visitor');

  // Kai gives the first quest
  const offer = await talkTo(page, 'guide');
  expect(offer[0]).toContain('Kai');
  expect((await save(page)).quests.balance).toMatchObject({ status: 'active', step: 0 });
  await expect(page.locator('[data-test=hud-quests]')).toContainText('Find your balance');
  await expect(page.locator('[data-test=hud-quests]')).toContainText('Balance the seesaw');

  // walk into the ring and start the station
  await walkToRing(page, STATION);
  await expect(page.locator('[data-test=prompt]')).toContainText('Start the station');
  await page.keyboard.press('KeyE');
  await step(page, 2.5);
  expect(await mode(page)).toBe('station');
  expect(await phase(page)).toBe('question');
  await expect(page.locator('[data-test=station-question]')).toHaveText('How can a light load balance a heavy one?');
  await expect(page.locator('[data-test=hud-quests]')).toBeHidden();
  await page.locator('[data-test=station-next]').click();
  await step(page, 1.5);
  expect(await phase(page)).toBe('try');
  const readout = page.locator('[data-test=station-readout]');
  await expect(readout).toContainText('300 N × 2.0 m = 600 N m');
  await expect(readout).toContainText('Turns anticlockwise');
  await expect(page.locator('[data-test=station-next]')).toBeDisabled();

  // balance the beam by dragging the big crate one metre towards the pivot
  await settled(page);
  const grab = await heavyCrate(page);
  const from = await beamPoint(page, 2.0);
  const to = await beamPoint(page, 1.0);
  await page.mouse.move(grab.x, grab.y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) {
    await page.mouse.move(grab.x + ((to.x - from.x) * i) / 8, grab.y + ((to.y - from.y) * i) / 8);
    await step(page, 0.05);
  }
  await page.mouse.up();
  expect(await heavyDistance(page)).toBeCloseTo(1.0, 5);
  await step(page, 5);
  await expect(readout).toContainText('300 N × 1.0 m = 300 N m');
  await expect(readout).toContainText('Balanced');
  await expect(page.locator('[data-test=station-next]')).toBeEnabled();

  // push it out again with the buttons, then back: the buttons do the same job as dragging
  for (let i = 0; i < 3; i++) await page.locator('[data-test=sim-out]').click();
  await step(page, 2);
  expect(await heavyDistance(page)).toBeCloseTo(1.3, 5);
  await expect(readout).toContainText('Turns anticlockwise');
  await expect(page.locator('[data-test=station-next]')).toBeDisabled();
  for (let i = 0; i < 3; i++) await page.locator('[data-test=sim-in]').click();
  await step(page, 5);
  await expect(readout).toContainText('Balanced');
  await page.screenshot({ path: test.info().outputPath('balanced.png') });
  await page.locator('[data-test=station-next]').click();
  await step(page, 0.3);

  // the explanation, with its diagram
  expect(await phase(page)).toBe('explain');
  await expect(page.locator('[data-test=station-explain] li')).toHaveCount(4);
  await expect(page.locator('[data-test=station-explain]')).toContainText('principle of moments');
  await expect(page.locator('.st-figure svg')).toBeVisible();
  await page.locator('[data-test=station-next]').click();
  await step(page, 0.2);

  // check 1, a number: wrong, then right
  expect(await phase(page)).toBe('check');
  const feedback = page.locator('[data-test=station-feedback]');
  const next = page.locator('[data-test=station-check-next]');
  await expect(page.locator('[data-test=station-check-prompt]')).toContainText('200 N crate');
  await page.locator('[data-test=answer]').fill('250');
  await page.locator('[data-test=mark]').click();
  await expect(feedback).toContainText('Not quite');
  await expect(feedback).not.toContainText('300 N m');
  await expect(next).toBeDisabled();
  // going back to the explanation keeps the place
  await page.locator('[data-test=station-back]').click();
  expect(await phase(page)).toBe('explain');
  await page.locator('[data-test=station-next]').click();
  expect(await phase(page)).toBe('check');
  await page.locator('[data-test=answer]').fill('300');
  await page.locator('[data-test=answer]').press('Enter');
  await expect(feedback).toContainText('Correct');
  await expect(feedback).toContainText('200 N × 1.5 m = 300 N m');
  await next.click();

  // check 2, multiple choice: wrong, then right
  await expect(page.locator('[data-test=station-check-prompt]')).toContainText('600 N load');
  await page.locator('[data-test=opt-2]').click();
  await expect(feedback).toContainText('Not quite');
  await expect(page.locator('[data-test=opt-2]')).toBeDisabled();
  await expect(next).toBeDisabled();
  await page.locator('[data-test=opt-0]').click();
  await expect(feedback).toContainText('Correct');
  await next.click();
  await step(page, 0.2);

  // the stamp
  expect(await phase(page)).toBe('stamp');
  await expect(page.locator('[data-test=station-stamp]')).toContainText('Stamp added to your passport');
  await expect(page.locator('[data-test=station-gains]')).toContainText('+10 XP');
  await page.screenshot({ path: test.info().outputPath('stamp.png') });
  let s = await save(page);
  expect(s.stamps[STATION]).toEqual({ firstTry: 0 });
  expect(s.xp).toBe(10);
  expect(s.badges).toContain('first-stamp');
  expect(s.quests.balance).toMatchObject({ status: 'active', step: 1 });
  await page.locator('[data-test=station-next]').click();
  await step(page, 2.5);
  expect(await mode(page)).toBe('explore');
  await expect(page.locator('[data-test=prompt]')).toContainText('Do the station again');
  await expect(page.locator('[data-test=hud-quests]')).toContainText('Go back to Kai');

  // the passport, if that panel is built: it opens with Tab and closes with Esc
  await page.keyboard.press('Tab');
  const passport = page.locator('[data-panel=passport]');
  if (await passport.isVisible().catch(() => false)) {
    expect(await mode(page)).toBe('menu');
    await page.keyboard.press('Escape');
    await expect(passport).toBeHidden();
    expect(await mode(page)).toBe('explore');
  } else test.info().annotations.push({ type: 'note', description: 'passport panel not built yet: not checked' });

  // hand the quest in
  const thanks = await talkTo(page, 'guide');
  expect(thanks[0]).toContain('balanced');
  s = await save(page);
  expect(s.quests.balance.status).toBe('done');
  expect(s.xp).toBe(40);
  await expect(page.locator('[data-test=hud-level]')).toContainText('Explorer');
  await expect(page.locator('[data-test=hud-level]')).toContainText('40 XP');
  expect(errors).toEqual([]);
});

test('right first time earns the bonus, and doing the station again earns nothing more', async ({ page }) => {
  const errors = await open(page);
  const run = async () => {
    await walkToRing(page, STATION);
    await page.keyboard.press('KeyE');
    await step(page, 2.5);
    await page.locator('[data-test=station-next]').click();
    await step(page, 1);
    // nudge with the D key: ten marks towards the pivot
    for (let i = 0; i < 10; i++) await page.keyboard.press('KeyD');
    await step(page, 5);
    await expect(page.locator('[data-test=station-readout]')).toContainText('Balanced');
    await page.locator('[data-test=station-next]').click();
    await page.locator('[data-test=station-next]').click();
    await page.locator('[data-test=answer]').fill('300');
    await page.locator('[data-test=mark]').click();
    await page.locator('[data-test=station-check-next]').click();
    await page.locator('[data-test=opt-0]').click();
    await page.locator('[data-test=station-check-next]').click();
    await step(page, 0.2);
    expect(await phase(page)).toBe('stamp');
  };
  await run();
  await expect(page.locator('[data-test=station-gains]')).toContainText('+10 XP');
  await expect(page.locator('[data-test=station-gains]')).toContainText('Right first time');
  let s = await save(page);
  expect(s.xp).toBe(20);
  expect(s.stamps[STATION]).toEqual({ firstTry: 2 });
  await page.locator('[data-test=station-next]').click();
  await step(page, 2.5);

  await run();
  await expect(page.locator('[data-test=station-stamp]')).toContainText('Station done again');
  s = await save(page);
  expect(s.xp).toBe(20);
  // Esc leaves a station part-way through
  await page.locator('[data-test=station-next]').click();
  await step(page, 2.5);
  await walkToRing(page, STATION);
  await page.keyboard.press('KeyE');
  await step(page, 1);
  expect(await mode(page)).toBe('station');
  await page.keyboard.press('Escape');
  await step(page, 1);
  expect(await mode(page)).toBe('explore');
  await expect(page.locator('[data-test=station]')).toBeHidden();
  expect(errors).toEqual([]);
});

test('the herb hunt reports to its quest and each bed is named once found', async ({ page }) => {
  const errors = await open(page);
  await talkTo(page, 'gardener');
  expect((await save(page)).quests.herbs).toMatchObject({ status: 'active', step: 0 });
  const herbs = await page.evaluate(() => (window as unknown as { __vsc: { hall: { finds: { id: string; name: string; position: { x: number; z: number } }[] } } }).__vsc.hall.finds.map((h) => ({ id: h.id, name: h.name, x: h.position.x, z: h.position.z })))
    // (the garden also has nine pots of kitchen herbs, for the second hunt)
    .then((all) => all.filter((h) => ['pandan', 'butterfly-pea', 'lemongrass', 'mint', 'laksa-leaf'].includes(h.id)));
  expect(herbs).toHaveLength(5);
  for (const h of herbs) {
    await page.evaluate(([x, z]) => (window as unknown as { __vsc: { game: { player: { teleport(x: number, z: number, yaw: number): void } } } }).__vsc.game.player.teleport(x, z + 1.6, Math.PI), [h.x, h.z]);
    await step(page, 0.3);
    await expect(page.locator('[data-test=prompt]')).toContainText('Take a close look');
    await page.keyboard.press('KeyE');
    await step(page, 0.3);
    // once found, the bed carries its name
    await expect(page.locator(`[data-tag="${h.id}"]`)).toBeVisible();
    await expect(page.locator(`[data-tag="${h.id}"]`)).toContainText(h.name);
  }
  let s = await save(page);
  expect(s.quests.herbs).toMatchObject({ status: 'active', step: 1 });
  await talkTo(page, 'gardener');
  s = await save(page);
  expect(s.quests.herbs.status).toBe('done');
  expect(s.badges).toContain('green-fingers');
  expect(s.xp).toBe(30);
  expect(errors).toEqual([]);
});
