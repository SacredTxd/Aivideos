// Walks every screen of the slice at phone and tablet sizes with touch, saves a screenshot of each and lists
// what does not fit: anything a finger must reach that is off the screen or under 44 px, and sideways scrolling.
//   node dev/phone-audit.mjs [baseUrl] [outDir] [sizes]
// sizes: comma-separated, e.g. 360x640,390x844,844x390,1024x768,768x1024 (the default)
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const [base = 'http://127.0.0.1:5173/', outRoot = 'shots/phone/audit', sizes = '360x640,390x844,844x390,1024x768,768x1024', only = ''] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const report = {};

/** Runs in the page: what a thumb could not reach or read. */
function audit() {
  const vw = innerWidth;
  const vh = innerHeight;
  const out = [];
  // measure things at rest: a card caught part-way through its entrance reads a pixel or two small
  for (const a of document.getAnimations()) {
    try {
      if (Number.isFinite(a.effect?.getComputedTiming().endTime)) a.finish();
    } catch {
      /* an animation that cannot be finished is left to run */
    }
  }
  if (document.documentElement.scrollWidth > vw + 1 || document.body.scrollWidth > vw + 1) out.push('page scrolls sideways');
  if (document.documentElement.scrollHeight > vh + 1) out.push('page scrolls down');
  // (a station's row of buttons on a small phone scrolls sideways: what lies beyond its edge is a swipe away)
  const scrollParent = (el) => {
    for (let p = el.parentElement; p; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (/(auto|scroll)/.test(s.overflowY) && p.scrollHeight > p.clientHeight + 1) return p;
      if (p.matches('.st-ctls') && /(auto|scroll)/.test(s.overflowX) && p.scrollWidth > p.clientWidth + 1) return p;
    }
    return null;
  };
  for (const el of document.querySelectorAll('#ui button, #ui input, #ui select, #ui a')) {
    if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const name = (el.getAttribute('data-test') || el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 28);
    const sp = scrollParent(el);
    const off = r.left < -1 || r.right > vw + 1 || r.top < -1 || r.bottom > vh + 1;
    if (off && !sp) out.push(`off screen: ${name} [${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}]`);
    if (el.type !== 'range' && (r.width < 43.5 || r.height < 43.5)) out.push(`small: ${name} ${Math.round(r.width)}x${Math.round(r.height)}`);
    if (el.tagName === 'INPUT' && el.type !== 'range' && parseFloat(getComputedStyle(el).fontSize) < 16) out.push(`input text under 16 px: ${name}`);
  }
  // scrolling boxes that are themselves taller than the screen cannot be scrolled to their end
  for (const el of document.querySelectorAll('#ui .vsc-panel, #ui .st-side, #ui .st-stamp-card, #ui .st-dock, #ui .dlg, #ui .vsc-toasts, #ui .hud-quests')) {
    if (el.checkVisibility && !el.checkVisibility()) continue;
    const r = el.getBoundingClientRect();
    if (r.height && (r.top < -1 || r.bottom > vh + 1 || r.left < -1 || r.right > vw + 1)) out.push(`box off screen: ${el.className.split(' ')[0]} [${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}]`);
  }
  // pieces that should never cover one another
  const box = (sel) => {
    const el = document.querySelector(sel);
    if (!el || (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }))) return null;
    const r = el.getBoundingClientRect();
    return r.width && r.height ? r : null;
  };
  const hit = (a, b) => a && b && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
  const pairs = [
    ['.hud-quests', '.vsc-toasts > *'],
    ['.hud-quests', '.hud-top'],
    ['.hud-top', '.vsc-toasts > *'],
    ['.hud-prompt', '.hud-jump'],
    ['.hud-prompt', '.hud-hint'],
    ['.hud-hint', '.hud-jump'],
    ['.st-cap', '.st-leave'],
    ['.st-cap', '.st-closer'],
    ['.st-leave', '.st-closer'],
    ['.st-closer', '.st-dock'],
    ['.st-closer', '.st-tag'],
    ['.st-cap', '.st-side'],
    ['.st-cap', '.st-dock'],
    ['.st-cap', '.st-tag'],
    ['.st-leave', '.st-side'],
    ['.st-tag', '.st-dock'],
    ['.hud-quests', '.hud-banner'],
  ];
  for (const [a, b] of pairs) {
    const ra = box(a);
    for (const eb of document.querySelectorAll(`#ui ${b}`)) {
      if (eb.checkVisibility && !eb.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
      if (hit(ra, eb.getBoundingClientRect())) out.push(`overlap: ${a} and ${b}`);
    }
  }
  return [...new Set(out)];
}

for (const size of sizes.split(',')) {
  const [w, h] = size.split('x').map(Number);
  const out = `${outRoot}/${size}`;
  mkdirSync(out, { recursive: true });
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 900 || h < 500 });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  const issues = {};
  let n = 0;
  const step = (s) => page.evaluate((x) => window.__vsc.step(x), s);
  const shot = async (name, wait = 1300) => {
    if (only && !only.split(',').some((o) => name.includes(o))) return;
    // LARGE=1 checks every screen with the Large text setting on
    if (process.env.LARGE) await page.evaluate(() => document.documentElement.classList.add('vsc-large'));
    await page.waitForTimeout(wait);
    const found = await page.evaluate(audit);
    if (found.length) issues[name] = found;
    await page.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-${name}.png` });
  };
  const tp = (x, z, yaw) => page.evaluate(([x, z, yaw]) => window.__vsc.game.player.teleport(x, z, yaw), [x, z, yaw]);
  const game = (fn) => page.evaluate(fn);
  const tap = async (test) => {
    await page.locator(`[data-test=${test}]`).first().tap();
    await step(0.3);
  };
  try {
    // the start screen only shows when the game runs by itself, so it gets a page load of its own
    await page.goto(`${base}?fresh=1&q=low`);
    await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 180000 });
    await shot('start');
    await page.goto(`${base}?fresh=1&manual=1&q=low`);
    await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 180000 });
    await step(0.5);
    await shot('spawn-hint');
    await tp(2.2, -6.6, 0.6);
    await step(0.4);
    await shot('kai-prompt');
    await game(() => window.__vsc.game.interact());
    await step(1.5);
    await shot('dialogue');
    for (let i = 0; i < 12 && (await game(() => window.__vsc.game.mode)) === 'dialogue'; i++) {
      await game(() => window.__vsc.game.advanceDialogue());
      await step(0.3);
    }
    await step(0.3);
    await shot('quest-banner', 500);
    await page.waitForTimeout(3600);
    await shot('tracker');
    await tp(8.6, 14.9, Math.PI / 2);
    await step(0.5);
    await shot('ring-prompt');
    await game(() => window.__vsc.game.interact());
    await step(2.5);
    await shot('st-question');
    await tap('station-next');
    await step(3);
    await shot('st-try');
    for (let i = 0; i < 10; i++) {
      await page.locator('[data-test=sim-in]').tap();
      await step(0.05);
    }
    await step(5);
    await shot('st-balanced');
    await tap('station-next');
    await step(1.5);
    await shot('st-explain');
    await tap('station-next');
    await step(0.8);
    await shot('st-check');
    await page.locator('[data-test=answer]').fill('250');
    await tap('mark');
    await shot('st-check-wrong');
    await page.locator('[data-test=answer]').fill('300');
    await tap('mark');
    await shot('st-check-right');
    await tap('station-check-next');
    await shot('st-mcq');
    await tap('opt-1');
    await shot('st-mcq-wrong');
    await tap('opt-0');
    await shot('st-mcq-right');
    await tap('station-check-next');
    await step(1);
    await shot('st-stamp');
    await tap('station-next');
    await step(0.6);
    await shot('after-station', 300);
    await step(2.5);
    await tp(32.5, 1, Math.PI / 2);
    await step(0.6);
    await shot('gateway-note', 300);
    // through the playground gate (x = 5.25) and the garden gate (x = -5.25), both ways
    for (const [name, x, yaw] of [['play-in-3', 8.5, Math.PI / 2], ['play-in-5', 10.5, Math.PI / 2], ['play-at', 5.6, Math.PI / 2], ['play-out', 2.5, -Math.PI / 2], ['garden-in-3', -8.5, -Math.PI / 2], ['garden-in-5', -10.5, -Math.PI / 2], ['garden-out', -2.5, Math.PI / 2]]) {
      await tp(x, 15, yaw);
      await step(1.2);
      await shot(`gate-${name}`, 1200);
    }
    await tp(0, -11.5, 0);
    await step(0.5);
    await tap('hud-menu');
    await shot('menu', 500);
    await tap('menu-passport');
    await shot('passport', 500);
    await tap('panel-close');
    await tap('hud-map');
    await shot('map', 500);
    await tap('panel-close');
    await tap('hud-menu');
    await tap('menu-settings');
    await shot('settings', 500);
    await page.evaluate(() => document.querySelector('.vsc-panel-body')?.scrollTo(0, 99999));
    await shot('settings-end', 300);
    await tap('panel-close');
    await page.evaluate(() => window.__vsc.game.events.emit('use', 'designer'));
    await step(1.5);
    await shot('designer', 1300);
    await tap('look-done');
    await tap('hud-menu');
    await tap('menu-help');
    await shot('help', 500);
    await page.evaluate(() => document.querySelector('.vsc-panel-body')?.scrollTo(0, 99999));
    await shot('help-end', 300);
    // the sign-in and leaderboard panels (skipped quietly where a copy of the centre has none)
    for (const [entry, name] of [['menu-boards', 'boards'], ['menu-signin', 'sign-in']]) {
      await tap('panel-close').catch(() => {});
      await tap('hud-menu');
      if (!(await page.locator(`[data-test=${entry}]`).count())) continue;
      await tap(entry);
      await shot(name, 700);
    }
  } catch (e) {
    errors.push(`STOPPED: ${String(e).split('\n')[0]}`);
    await page.screenshot({ path: `${out}/zz-stopped.png` }).catch(() => {});
  }
  report[size] = { issues, errors };
  await context.close();
}
console.log(JSON.stringify(report, null, 1));
await browser.close();
