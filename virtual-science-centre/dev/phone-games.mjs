// Every mini-game on a phone held upright: opens its start card, plays it for a while without touching anything, ends it
// and looks at the result card. Saves a picture of each step and prints what does not fit: words that are cut off, words
// that lie over one another, buttons that are too small or off the screen.
//   node dev/phone-games.mjs [baseUrl] [outDir] [WxH] [part/parts] [game ids, comma-separated]
// "page:tickets" among the ids opens that page of src/pages instead; "pages" stands for all of them.
// LARGE=1 does it with the Large text setting on.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const [base = 'http://127.0.0.1:5173/', out = 'shots/phone/games', size = '411x736', part = '1/1', only = ''] = process.argv.slice(2);
const [W, H] = size.split('x').map(Number);
const [mine, parts] = part.split('/').map(Number);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
const page = await context.newPage();
page.on('pageerror', (e) => console.log('ERROR', String(e).slice(0, 300)));
await page.goto(`${base}?fresh=1&skip=1&manual=1&q=low`);
await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 240000 });
const ids = await page.evaluate((large) => {
  const v = window.__vsc;
  if (large) {
    v.game.d.store.data.settings.largeText = true;
    document.documentElement.classList.add('vsc-large');
  }
  for (const s of v.stations) v.game.d.store.data.stamps[s.id] = { firstTry: 1 };
  return v.hall.minigames.map((m) => m.id);
}, !!process.env.LARGE);
const paint = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));

/** Runs in the page: what does not fit. */
const audit = () =>
  page.evaluate(() => {
    const out = [];
    const shown = (e) => e.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) ?? true;
    const scroller = (e) => {
      for (let p = e.parentElement; p; p = p.parentElement) if (/(auto|scroll)/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight + 1) return p;
      return null;
    };
    const words = [];
    for (const e of document.querySelectorAll('#ui *')) {
      if (!shown(e) || e.closest('svg') || e.closest('.mg-tags')) continue;
      const own = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
      const r = e.getBoundingClientRect();
      if (e.matches('button, input, a') && r.width) {
        const name = (e.getAttribute('data-test') || e.textContent).trim().slice(0, 28);
        if (r.width < 43.5 || r.height < 43.5) out.push(`SMALL ${name} ${Math.round(r.width)}x${Math.round(r.height)}`);
        if (!scroller(e) && (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1)) out.push(`OFF ${name}`);
      }
      if (!own.length || !r.width) continue;
      const cs = getComputedStyle(e);
      if (cs.display !== 'inline' && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2) && cs.overflow !== 'visible') out.push(`CUT ${e.textContent.trim().slice(0, 40)}`);
      const range = document.createRange();
      for (const n of own) {
        range.selectNodeContents(n);
        for (const b of range.getClientRects()) {
          if (b.width < 2) continue;
          const box = scroller(e)?.getBoundingClientRect();
          if (box && (b.bottom > box.bottom + 1 || b.top < box.top - 1)) continue;
          if (b.left < -1 || b.right > innerWidth + 1) out.push(`CUT AT THE SIDE ${n.textContent.trim().slice(0, 40)}`);
          // is it covered by something else of the interface?
          const top = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, b.left + b.width / 2)), Math.min(innerHeight - 1, Math.max(0, b.top + b.height / 2)));
          words.push({ e, b, text: n.textContent.trim().slice(0, 30), top });
        }
      }
    }
    for (let i = 0; i < words.length; i++) for (let j = i + 1; j < words.length; j++) {
      const [a, b] = [words[i], words[j]];
      if (a.e === b.e || a.e.contains(b.e) || b.e.contains(a.e)) continue;
      const [x, y] = [Math.min(a.b.right, b.b.right) - Math.max(a.b.left, b.b.left), Math.min(a.b.bottom, b.b.bottom) - Math.max(a.b.top, b.b.top)];
      if (x > 3 && y > 5) {
        // words under a card that covers them are not a fault
        const seen = (w) => w.top && (w.top === w.e || w.e.contains(w.top) || w.top.contains(w.e));
        if (seen(a) && seen(b)) out.push(`OVER "${a.text}" and "${b.text}"`);
      }
    }
    return [...new Set(out)];
  });

const PAGES = ['aqua-animals', 'aqua-posters', 'chem-people', 'deep-dive', 'deep-dive-why', 'garden-herbs', 'star-names', 'tcm-chart', 'tcm-four-ways', 'tcm-herbs', 'tickets', 'tongue-check'];
const wanted = only.split(',').flatMap((x) => (x === 'pages' ? PAGES.map((id) => `page:${id}`) : [x]));
const list = [...ids.filter((id) => !only || wanted.includes(id)), ...wanted.filter((x) => x.startsWith('page:'))].filter((_, i) => i % parts === mine - 1);
for (const id of list) {
  const say = [];
  const look = async (name) => {
    await paint();
    await page.waitForTimeout(700);
    await paint();
    const faults = await audit();
    await page.screenshot({ path: `${out}/${id.replace(':', '-')}-${name}.jpg`, type: 'jpeg', quality: 82 });
    if (faults.length) say.push(`  ${name}: ${faults.slice(0, 8).join('; ')}`);
  };
  if (id.startsWith('page:')) {
    await page.evaluate((id) => {
      window.__vsc.step(0.3);
      window.__vsc.game.events.emit('use', id);
    }, id.slice(5));
    await look('a');
    // the rest of a page that is longer than the screen
    const more = await page.evaluate(() => {
      const box = [...document.querySelectorAll('.vsc-modal *')].filter((e) => /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 8).sort((a, b) => b.clientHeight - a.clientHeight)[0];
      if (box) box.scrollTop = box.scrollHeight;
      return !!box;
    });
    if (more) await look('b');
    console.log(`${id}: ${more ? 'scrolls' : 'fits'}${say.length ? '\n' + say.join('\n') : ', nothing to say'}`);
    await page.evaluate(() => {
      document.querySelector('[data-test=panel-close]')?.click();
      window.__vsc.step(0.3);
    });
    continue;
  }
  const phase = () => page.evaluate(() => window.__vsc.game.mini?.phase ?? 'none');
  await page.evaluate((id) => {
    const v = window.__vsc;
    const spot = v.hall.minigames.find((m) => m.id === id).position;
    v.game.clock.minutes = /choir|star/.test(id) ? 20.5 * 60 : 600;
    v.game.player.teleport(spot.x + 1.2, spot.z + 0.6, 0, spot.y);
    v.step(0.5);
    v.game.beginMini(id, 7);
    v.step(1.2);
  }, id);
  if ((await phase()) === 'none') {
    // a game on a page of its own
    await look('page');
    console.log(`${id}: opens a page${say.length ? '\n' + say.join('\n') : ''}`);
    await page.keyboard.press('Escape');
    await page.evaluate(() => window.__vsc.step(0.3));
    continue;
  }
  await look('a-intro');
  await page.evaluate(() => {
    window.__vsc.game.miniStart('hand');
    window.__vsc.step(2.5);
  });
  await look('b-play');
  await page.evaluate(() => window.__vsc.step(12));
  if ((await phase()) === 'play') await look('c-later');
  const how = await page.evaluate(() => {
    const v = window.__vsc;
    for (let i = 0; i < 40 && v.game.mini?.phase === 'play'; i++) v.step(5);
    const byItself = v.game.mini?.phase === 'result';
    if (!byItself) v.game.finishMini();
    v.step(1.5);
    return byItself ? 'ended by itself' : 'was ended by hand';
  });
  await look('d-result');
  console.log(`${id}: ${how}${say.length ? '\n' + say.join('\n') : ', nothing to say'}`);
  await page.evaluate(() => {
    const v = window.__vsc;
    v.game.leaveMini();
    v.step(0.5);
  });
}
await browser.close();
