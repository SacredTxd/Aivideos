// Screenshots of the interface at the sizes it has to work at, for checking by eye, with a few measurements
// printed at the end (sideways scrolling, tap targets under 44 px, the gauge against the tracker and the level).
// Not part of the test suite. It needs the dev server on 127.0.0.1:5173 and writes to shots/ui/.
//
// usage: node dev/panels-shots.mjs [size ...] [--only=passport,map,hud,panels] [--full]
//   sizes   desktop (1280x720), tablet (1024x768), phone (360x640), wide (844x390, a phone on its side),
//           tall (390x844), and large, phone-large, wide-large: the same with large text switched on
//   --only  which sets to shoot; all of them if left out
//   --full  fill the museum to its planned size with stand-in stations, characters, quests and badges, to see the
//           passport and the map at full load before every hall is built. The stand-ins exist only in this page.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const HOST = 'http://127.0.0.1:5173/';
const OUT = 'shots/ui';
const SIZES = {
  desktop: { viewport: { width: 1280, height: 720 } },
  tablet: { viewport: { width: 1024, height: 768 }, hasTouch: true },
  phone: { viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true },
  wide: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true },
  tall: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
  large: { viewport: { width: 1280, height: 720 }, large: true },
  'phone-large': { viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, large: true },
  'wide-large': { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, large: true },
};
const SETS = ['passport', 'map', 'hud', 'panels'];

const args = process.argv.slice(2);
const full = args.includes('--full');
const only = (args.find((a) => a.startsWith('--only=')) ?? '').slice(7).split(',').filter(Boolean);
const want = args.filter((a) => !a.startsWith('--'));
const sets = only.length ? SETS.filter((s) => only.includes(s)) : SETS;

/** Progress for the pictures: some stamps in every part, a quest done, some in progress, a few badges. Runs in the page. */
function progress() {
  const { store, game } = window.__vsc;
  const d = store.data;
  d.xp = 135;
  game.stations.forEach((s, i) => {
    if (i % 3 !== 1) d.stamps[s.id] = { firstTry: Math.max(0, s.checks.length - (i % 2)) };
  });
  d.quests.balance = { status: 'done', step: 0, got: [] };
  d.quests.tour = { status: 'active', step: 0, got: ['plane'] };
  d.quests.herbs = { status: 'active', step: 0, got: ['mint', 'pandan'] };
  d.badges = ['first-stamp'];
  for (const id of window.__standins?.done ?? []) d.quests[id] = { status: 'done', step: 0, got: [] };
  for (const id of window.__standins?.active ?? []) d.quests[id] = { status: 'active', step: 0, got: [] };
  d.badges.push(...(window.__standins?.badges ?? []));
  store.save();
}

/**
 * Stand-ins up to the planned size of the museum: campus 7, hangar 9, launch pad 7, dock 12 stations, six characters,
 * a dozen quests and badges. Runs in the page; the modules are the ones the page itself loaded.
 */
async function standIns() {
  const { game } = window.__vsc;
  // the very module the page loaded (the dev server adds a version to the address of a file that has changed)
  const loaded = (path) => performance.getEntriesByType('resource').map((e) => e.name).find((n) => new URL(n).pathname === path) ?? path;
  const data = await import(loaded('/src/game/data.ts'));
  const { LAYOUT } = await import(loaded('/src/world/campus/layout.ts'));
  const PLAN = { campus: 7, plane: 9, rocket: 7, ocean: 12 };
  const AREA = { campus: LAYOUT.bounds, ...Object.fromEntries(LAYOUT.halls.map((h) => [h.id, h.area])) };
  const SUBJECTS = [['Physics'], ['Chemistry'], ['Biology'], ['Physics', 'Chemistry']];
  const real = game.stations;
  const made = [];
  for (const [hall, total] of Object.entries(PLAN)) {
    const have = real.filter((s) => s.hall === hall);
    const a = AREA[hall];
    for (let n = have.length + 1; n <= total; n++) {
      // spread over the ground on a loose grid, clear of the edges
      const col = (n - 1) % 4;
      const row = Math.floor((n - 1) / 4) % 3;
      made.push({
        id: `${hall}-standin-${n}`,
        hall,
        number: Math.max(n, ...have.map((s) => s.number + 1)),
        title: n % 3 ? `Why does stand-in number ${n} sit here?` : `How can a longer stand-in question, number ${n}, still fit on its card?`,
        position: [a.minX + ((col + 0.6) / 4.2) * (a.maxX - a.minX), 0, a.minZ + ((row + 0.7) / 3.4) * (a.maxZ - a.minZ)],
        syllabus: SUBJECTS[n % SUBJECTS.length].map((subject) => ({ subject, code: 'K323', topic: 1, note: 'Stand-in topic: not real content' })),
        checks: [{}, {}],
      });
    }
  }
  const order = ['campus', 'plane', 'rocket', 'ocean'];
  const all = [...real, ...made].sort((x, y) => order.indexOf(x.hall) - order.indexOf(y.hall) || x.number - y.number);
  Object.defineProperty(game, 'stations', { get: () => all });

  const people = [
    { id: 'standin-pilot', name: 'Captain Stand-in', role: 'Pilot', hall: 'plane' },
    { id: 'standin-engineer', name: 'Dr Placeholder', role: 'Launch engineer', hall: 'rocket' },
    { id: 'standin-diver', name: 'Ms Example', role: 'Dive supervisor', hall: 'ocean' },
    { id: 'standin-keeper', name: 'Sample', role: 'Playground keeper', hall: 'campus' },
  ];
  const added = { done: [], active: [], badges: [] };
  for (const p of people) {
    if (data.CHARACTERS.length >= 6) break;
    if (data.CHARACTERS.some((c) => game.anchors.some((a) => a.kind === 'npc' && a.id === c.id && a.hall === p.hall && p.hall !== 'campus'))) continue;
    const a = AREA[p.hall];
    const position = { x: a.minX + 0.5 * (a.maxX - a.minX) + (p.hall === 'campus' ? 20 : 0), y: 1.9, z: a.minZ + 0.42 * (a.maxZ - a.minZ) };
    data.CHARACTERS.push({ id: p.id, name: p.name, role: p.role, idle: [] });
    game.anchors.push({ id: p.id, kind: 'npc', hall: p.hall, title: p.name, sub: p.role, position, range: 9, visible: () => true });
    const mine = all.filter((s) => s.hall === p.hall);
    const quest = (n, extra) => ({
      id: `${p.id}-q${n}`,
      giver: p.id,
      title: ['A first stand-in job', 'A second job with a longer name', 'The last stand-in job'][n - 1],
      summary: 'A stand-in quest, to see how the passport reads when every character has jobs to give.',
      steps: [
        { text: `Try ${Math.min(3, mine.length)} stations here`, kind: 'station', targets: mine.slice(0, 3).map((s) => s.id) },
        { text: `Go back to ${p.name}`, kind: 'talk', targets: [p.id] },
      ],
      offer: [],
      reminder: [],
      thanks: [],
      ...extra,
    });
    data.QUESTS.push(quest(1, { badge: `${p.id}-badge` }), quest(2, { requires: `${p.id}-q1` }), quest(3, { requires: `${p.id}-q2` }));
    data.BADGES.push({ id: `${p.id}-badge`, title: `Stand-in badge ${data.BADGES.length + 1}`, text: 'A stand-in badge with a line of text about how it is earned.' }, { id: `${p.id}-all`, title: `Every station, part ${data.BADGES.length + 2}`, text: 'Stamp every station in this part of the museum.' });
    if (p.hall === 'plane') {
      added.done.push(`${p.id}-q1`);
      added.active.push(`${p.id}-q2`);
      added.badges.push(`${p.id}-badge`);
    }
    if (p.hall === 'rocket') added.active.push(`${p.id}-q1`);
  }
  window.__standins = added;
  return { stations: all.length, characters: data.CHARACTERS.length, quests: data.QUESTS.length, badges: data.BADGES.length };
}

/** What can be measured of the open panel: sideways scrolling, and on touch screens anything to press under 44 px. Runs in the page. */
function measure(touch) {
  const panel = document.querySelector('.vsc-panel');
  const body = panel?.querySelector('.vsc-panel-body');
  if (!panel || !body) return { panel: 'none' };
  const out = { sideways: body.scrollWidth - body.clientWidth, page: document.documentElement.scrollWidth - innerWidth, offScreen: Math.max(0, Math.round(panel.getBoundingClientRect().right - innerWidth)) };
  if (touch) {
    out.small = [...panel.querySelectorAll('button, summary, a[href], input, select')]
      .map((el) => ({ el, r: el.getBoundingClientRect() }))
      .filter(({ r }) => r.width > 0 && (r.width < 43.5 || r.height < 43.5))
      .map(({ el, r }) => `${el.getAttribute('data-test') ?? el.className ?? el.tagName} ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  return out;
}

/** Whether two boxes on the page overlap. Runs in the page. */
function hudClash() {
  const box = (sel) => {
    const el = document.querySelector(sel);
    const r = el?.getBoundingClientRect();
    return r && r.width > 0 && getComputedStyle(el).visibility !== 'hidden' ? r : null;
  };
  const hit = (a, b) => !!a && !!b && a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
  const g = box('[data-test=hud-gauge]');
  const off = g ? Math.round(Math.max(0, -g.left, g.right - innerWidth, -g.top, g.bottom - innerHeight)) : null;
  return {
    gauge: g ? `${Math.round(g.width)}x${Math.round(g.height)} at ${Math.round(g.left)},${Math.round(g.top)}` : 'hidden',
    offScreen: off,
    overTracker: hit(g, box('[data-test=hud-quests]')),
    overLevel: hit(g, box('[data-test=hud-level]')),
    overButtons: ['passport', 'map', 'menu'].some((id) => hit(g, box(`[data-test=hud-${id}]`))),
    overToasts: hit(g, box('.vsc-toast')),
    overJump: hit(g, box('[data-test=hud-jump]')),
    overPrompt: hit(g, box('[data-test=prompt]')),
  };
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const report = { errors: [], measures: {}, standIns: null };

/** One size, start to finish. The dev server is shared: if someone's edit reloads the page part-way, the size is shot again. */
async function shoot(name, size) {
  const { large, ...ctxOptions } = size;
  const touch = !!size.hasTouch;
  const context = await browser.newContext({ ...ctxOptions, deviceScaleFactor: 1 });
  const page = await context.newPage();
  // the dev server reloads every open page when a file changes; other people are editing, so this page does not listen
  await page.routeWebSocket(/.*/, () => {});
  const errors = [];
  let loads = 0;
  page.on('console', (m) => m.type() === 'error' && errors.push(`${name}: ${m.text()}`));
  page.on('pageerror', (e) => errors.push(`${name}: ${e}`));
  page.on('load', () => loads++);
  const ready = async () => {
    await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 180000 });
    // large text is a setting; a fresh start ignores what the device has saved, so it is switched on here
    if (large)
      await page.evaluate(() => {
        window.__vsc.store.data.settings.largeText = true;
        window.__vsc.store.save();
      });
  };
  const step = (seconds) => page.evaluate((s) => window.__vsc.step(s), seconds);
  const shot = async (file, note) => {
    await page.waitForTimeout(350);
    await page.screenshot({ path: `${OUT}/${name}-${file}.png` });
    if (note) report.measures[`${name}-${file}`] = note;
  };
  // a panel grows into place as it opens: measure it once it has stopped
  const panelShot = async (file) => {
    await page.waitForFunction(() => {
      const panel = document.querySelector('.vsc-panel');
      return !!panel && panel.getAnimations().every((a) => a.playState === 'finished');
    });
    await page.waitForTimeout(300);
    await shot(file, await page.evaluate(measure, touch));
  };
  const close = async () => {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
  };
  /** stand somewhere, let the world settle there */
  const stand = async (x, z, yaw = 0) => {
    await page.evaluate(([px, pz, py]) => window.__vsc.game.player.teleport(px, pz, py), [x, z, yaw]);
    await step(0.6);
  };

  if (sets.some((s) => s !== 'panels')) {
    // the game stands still unless stepped, so the pictures cost little and do not depend on the frame rate
    await page.goto(`${HOST}?manual=1&fresh=1&skip=1&q=low&avatar=stub`);
    await ready();
    if (full) report.standIns = await page.evaluate(standIns);
    await page.evaluate(progress);
    await step(0.5);
    const hall = await page.evaluate(async () => {
      const { LAYOUT } = await import('/src/world/campus/layout.ts');
      return LAYOUT.halls.map((h) => ({ id: h.id, x: (h.area.minX + h.area.maxX) / 2, z: (h.area.minZ + h.area.maxZ) / 2, door: { x: h.x, z: h.z } }));
    });

    if (sets.includes('passport')) {
      await page.keyboard.press('Tab');
      await panelShot('passport');
      for (const part of ['quests', 'badges']) {
        await page.locator(`[data-test=pass-jump-${part}]`).click();
        await page.waitForTimeout(500);
        await panelShot(`passport-${part}`);
      }
      // every group of stamps unfolded: the longest the passport gets
      await page.locator('[data-test=pass-jump-stamps]').click();
      await page.evaluate(() => document.querySelectorAll('.vsc-stamp-group:not([open]) > summary').forEach((s) => s.click()));
      await page.waitForTimeout(400);
      await panelShot('passport-unfolded');
      // the whole passport in one picture: the screen is made tall for a moment so nothing is scrolled away
      const tall = await page.evaluate(() => {
        const body = document.querySelector('.vsc-panel-body');
        return Math.min(9000, innerHeight + body.scrollHeight - body.clientHeight + 40);
      });
      await page.setViewportSize({ width: size.viewport.width, height: tall });
      await page.waitForTimeout(700);
      const box = await page.locator('.vsc-panel').boundingBox();
      await page.screenshot({ path: `${OUT}/${name}-passport-whole.png`, clip: box });
      await page.setViewportSize(size.viewport);
      await page.waitForTimeout(300);
      await page.evaluate(() => document.querySelectorAll('.vsc-stamp-group[open] > summary').forEach((s) => s.click()));
      await close();
      // inside a hall the passport opens on that hall's stamps
      await stand(hall[0].x, hall[0].z);
      await page.keyboard.press('Tab');
      await panelShot('passport-in-hall');
      await close();
      await stand(0, -11.5);
    }

    if (sets.includes('map')) {
      await page.keyboard.press('KeyM');
      await panelShot('map-first');
      if (await page.locator('[data-test=map-view-all]').isVisible()) {
        await page.locator('[data-test=map-view-all]').click();
        await panelShot('map-whole');
        await page.locator('[data-test=map-view-part]').click();
        await panelShot('map-campus');
        // through the overview into each hall
        for (const h of hall) {
          await page.locator('[data-test=map-view-all]').click();
          await page.locator(`[data-test=map-part-${h.id}]`).click();
          await panelShot(`map-${h.id}`);
        }
      }
      await close();
      // standing in a hall: "you are here" and the closer look follow
      const last = hall[hall.length - 1];
      await stand(last.x + 12, last.z + 6, 1.2);
      await page.keyboard.press('KeyM');
      await panelShot('map-in-hall');
      report.measures[`${name}-map-in-hall`].where = await page.locator('[data-test=map-where]').textContent();
      await close();
      await stand(0, -11.5);
    }

    if (sets.includes('hud')) {
      // the campus, as it is
      await stand(0, -11.5);
      await shot('hud-campus');
      // a hall with a figure on screen: the gauge against the tracker (three quests) and the level
      await stand(hall[0].door.x + 9, hall[0].door.z, -Math.PI / 2);
      // toasts slide clear of the gauge: measure once they have settled
      const hudShot = async (file) => {
        await page.waitForTimeout(500);
        // on a busy machine the slide can still be running: wait for it, then for two drawn frames
        await page.waitForFunction(() => [...document.querySelectorAll('.vsc-toasts, .vsc-toast')].every((el) => el.getAnimations().every((x) => x.playState === 'finished')));
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        await shot(file, await page.evaluate(hudClash));
      };
      await page.evaluate(() => window.__vsc.game.events.emit('gauge', { label: 'Depth', value: '1 250 m' }));
      await hudShot('hud-gauge');
      await page.evaluate(() => window.__vsc.game.events.emit('gauge', { label: 'Height above the pad', value: '12.5 km' }));
      await hudShot('hud-gauge-long');
      // a toast while the gauge shows
      await page.evaluate(() => window.__vsc.game.events.emit('note', { title: 'A note from the hall', text: 'Toasts start below the gauge.' }));
      await hudShot('hud-gauge-toast');
      await page.evaluate(() => window.__vsc.game.events.emit('gauge', null));
    }
  }

  if (sets.includes('panels')) {
    // the start screen and the panels around it, in real time over the grey-box campus
    const base = `${HOST}?fresh=1&q=low&world=grey&avatar=stub`;
    await page.goto(base);
    await ready();
    await page.waitForTimeout(600);
    await shot('start');
    await page.evaluate(progress);
    await page.locator('[data-test=start-settings]').click();
    await panelShot('settings-top');
    await page.locator('[data-test=set-reset]').scrollIntoViewIfNeeded();
    await page.locator('[data-test=set-reset]').click();
    await panelShot('settings-reset');
    await page.locator('[data-test=set-reset-cancel]').click();
    await page.locator('[data-test=panel-close]').click();
    await shot('start-returning');
    await page.locator('[data-test=start-designer]').click();
    await page.waitForTimeout(2500);
    await shot('designer');
    await page.locator('[data-test=look-done]').click();
    await page.locator('[data-test=start-go]').click();
    await page.waitForTimeout(1500);
    await page.keyboard.press('Escape');
    await panelShot('menu');
    await page.locator('[data-test=menu-help]').click();
    await panelShot('help');
    await close();
    // the grey-box campus has no halls: the passport and the map fall back to the campus alone
    await page.keyboard.press('Tab');
    await panelShot('grey-passport');
    await close();
    await page.keyboard.press('KeyM');
    await panelShot('grey-map');
    await close();
    // an empty save
    await page.goto(`${base}&skip=1`);
    await ready();
    await page.keyboard.press('Tab');
    await panelShot('passport-empty');
  }
  await context.close();
  // one load for each address the script opened; any more and the page was reloaded under it
  const opened = (sets.some((x) => x !== 'panels') ? 1 : 0) + (sets.includes('panels') ? 2 : 0);
  if (loads > opened) throw new Error(`the page reloaded ${loads - opened} time(s) during the run`);
  report.errors.push(...errors);
}

for (const [name, size] of Object.entries(SIZES)) {
  if (want.length ? !want.includes(name) : name === 'tall') continue;
  for (let attempt = 1; ; attempt++) {
    try {
      await shoot(name, size);
      break;
    } catch (e) {
      for (const c of browser.contexts()) await c.close();
      if (attempt === 3) {
        report.errors.push(`${name}: gave up after three tries: ${String(e).split('\n')[0]}`);
        break;
      }
    }
  }
}
console.log(JSON.stringify(report, null, 1));
await browser.close();
