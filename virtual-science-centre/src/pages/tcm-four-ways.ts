// The scroll of the four ways to examine a patient, 望闻问切. The four characters on the scroll are pressed one by
// one; a fifth, smaller seal tells three odd old stories and lets the student dip a test strip, by dragging it into
// a cup or with the buttons. The words are in tcm/ways.ts and the pictures in tcm/way-pictures.ts.
import { fill, h, icon } from '../ui/dom';
import { PIC, PICTURES, TALE, TALES_DRAWN } from './tcm/way-pictures';
import { TALES, TEN, TODAY, WAYS, type OldTale, type Way } from './tcm/ways';
import type { Page, PageApi } from './types';
import './tcm-four-ways.css';

const read = new Set<string>();

/** a canvas painted in its own units, sharp on any screen */
function paint(w: number, hh: number, draw: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const k = 1100 / w;
  const el = h('canvas', { attrs: { width: 1100, height: Math.round(hh * k) } });
  const c = el.getContext('2d');
  if (c) {
    c.scale(k, k);
    c.lineJoin = 'round';
    draw(c);
  }
  return el;
}

export const page: Page = {
  title: 'The four examinations',
  wide: true,
  render(body, api) {
    const main = h('div', { class: 'tw-main', attrs: { 'aria-live': 'polite' } });
    const keys = WAYS.map((w) =>
      h('button', { class: 'tw-key', attrs: { type: 'button', 'data-test': `way-${w.id}`, 'aria-label': w.name }, on: { click: () => show(w) } }, h('b', { text: w.zh, attrs: { lang: 'zh' } }), h('span', { text: w.name })),
    );
    const old = h('button', { class: 'tw-key is-old', attrs: { type: 'button', 'data-test': 'way-old' }, on: { click: () => showOld() } }, h('span', { text: 'Odd old ways' }));
    body.append(h('div', { class: 'tw' }, h('div', { class: 'tw-scroll' }, h('div', { class: 'tw-silk', attrs: { role: 'group', 'aria-label': 'The four ways' } }, ...keys, old)), main));

    function press(on: HTMLElement): void {
      for (const k of [...keys, old]) k.setAttribute('aria-pressed', String(k === on));
      main.scrollTop = 0;
      on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    let first = true;
    function show(w: Way): void {
      const i = WAYS.indexOf(w);
      press(keys[i]);
      if (!first) api.sound('open');
      first = false;
      const before = WAYS.every((x) => read.has(x.id));
      read.add(w.id);
      keys[i].classList.add('was-read');
      if (!before && WAYS.every((x) => read.has(x.id))) api.did('tcm-saw-scroll');
      const next = WAYS[i + 1];
      main.className = `tw-main is-${w.id}`;
      fill(
        main,
        picture(w),
        h('article', { class: 'tw-words' },
          h('h3', { class: 'vsc-display tw-name' }, h('span', { class: 'tw-zh', text: w.zh, attrs: { lang: 'zh' } }), h('span', { text: w.name }), h('span', { class: 'tw-pinyin', text: w.pinyin })),
          ...w.text.map((t) => h('p', { text: t })),
          h('p', { class: 'tw-source', text: `Source: ${w.source}.` }),
          h('button', { class: 'vsc-btn is-small tw-next', attrs: { type: 'button', 'data-test': 'way-next' }, on: { click: () => {
            if (next) show(next);
            else showOld();
            (next ? keys[i + 1] : old).focus({ preventScroll: true });
          } } }, next ? `Next: ${next.name}` : 'Next: odd old ways', icon('M9 5l7 7-7 7', 16)),
        ),
      );
    }
    function showOld(): void {
      press(old);
      api.sound('open');
      old.classList.add('was-read');
      main.className = 'tw-main is-old';
      fill(main, h('div', { class: 'tw-tales' }, ...TALES.map(tale)), dip(api));
    }
    show(WAYS[0]);
  },
};

function picture(w: Way): HTMLElement {
  if (w.id === 'ask')
    return h('ol', { class: 'tw-pic tw-ten', attrs: { 'aria-label': 'The ten questions' } }, ...TEN.map((q, i) => h('li', {}, icon(q.icon, 34), h('b', { text: String(i + 1) }), h('span', { text: q.name }))));
  const p = PICTURES[w.id]!;
  const canvas = paint(PIC.w, PIC.h, p.draw);
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', p.label);
  return h('div', { class: 'tw-pic', attrs: { 'data-zh': w.zh } }, h('div', { class: 'tw-canvas' }, canvas, ...p.notes.map((n) => {
    const el = h('span', { class: 'tw-note' }, n.text, n.zh ? h('b', { text: ` ${n.zh}`, attrs: { lang: 'zh' } }) : null);
    el.style.left = `${n.x}%`;
    el.style.top = `${(n.y / PIC.h) * 100}%`;
    return el;
  })));
}

function tale(t: OldTale): HTMLElement {
  const pic = paint(TALE.w, TALE.h, TALES_DRAWN[t.id]);
  pic.setAttribute('aria-hidden', 'true');
  return h('article', { class: 'tw-tale' }, pic, h('div', {}, h('h4', { text: t.title }), h('p', { text: t.text }), h('p', { class: 'tw-source', text: `Source: ${t.source}.` })));
}

/** Today's way: two cups and a strip. Drag the strip into a cup, or press a button. */
function dip(api: PageApi): HTMLElement {
  const says = h('p', { class: 'tw-says', text: 'Drag the strip into a cup, or press a button.', attrs: { 'aria-live': 'polite' } });
  const pad = h('i');
  const strip = h('div', { class: 'tw-strip', attrs: { 'data-test': 'strip', 'aria-hidden': 'true' } }, pad);
  const cups = TODAY.cups.map((c, i) => h('div', { class: 'tw-cup', attrs: { 'data-test': `cup-${i + 1}` } }, h('i'), h('span', { text: c.name })));
  const table = h('div', { class: 'tw-table' }, strip, ...cups);
  let busy = 0;

  /** put the strip's lower end at a place on the table, in pixels */
  const put = (x: number, y: number): void => {
    strip.style.transform = `translate(${x}px, ${y}px)`;
  };
  const home = (): void => {
    strip.classList.remove('is-held');
    put(0, 0);
  };
  function test(i: number): void {
    window.clearTimeout(busy);
    const cup = cups[i];
    const a = strip.offsetLeft + strip.offsetWidth / 2;
    const b = strip.offsetTop + strip.offsetHeight;
    pad.style.background = TODAY.key[0].colour;
    strip.classList.remove('is-held');
    put(cup.offsetLeft + cup.offsetWidth / 2 - a, cup.offsetTop + cup.offsetHeight * 0.5 - b);
    api.sound('splash');
    says.textContent = 'Wait for the colour.';
    const wait = api.reducedMotion ? 50 : 900;
    busy = window.setTimeout(() => {
      home();
      const c = TODAY.cups[i];
      pad.style.background = TODAY.key[c.glucose].colour;
      busy = window.setTimeout(() => {
        says.textContent = c.says;
        api.sound(c.glucose ? 'right' : 'pop');
      }, wait);
    }, wait);
  }

  let grab: { x: number; y: number; id: number } | null = null;
  strip.addEventListener('pointerdown', (e) => {
    window.clearTimeout(busy);
    grab = { x: e.clientX, y: e.clientY, id: e.pointerId };
    strip.setPointerCapture(e.pointerId);
    strip.classList.add('is-held');
    pad.style.background = TODAY.key[0].colour;
    e.preventDefault();
  });
  strip.addEventListener('pointermove', (e) => {
    if (grab?.id === e.pointerId) put(e.clientX - grab.x, e.clientY - grab.y);
  });
  const drop = (e: PointerEvent): void => {
    if (grab?.id !== e.pointerId) return;
    grab = null;
    // the pad is at the lower end of the strip: whichever cup that end is over
    const s = strip.getBoundingClientRect();
    const x = s.left + s.width / 2;
    const at = cups.findIndex((c) => {
      const r = c.getBoundingClientRect();
      return x > r.left - 14 && x < r.right + 14 && s.bottom > r.top - 14 && s.bottom < r.bottom + 60;
    });
    if (at >= 0) test(at);
    else home();
  };
  strip.addEventListener('pointerup', drop);
  strip.addEventListener('pointercancel', drop);

  return h('section', { class: 'tw-dip' },
    h('h4', { text: TODAY.title }),
    h('p', { text: TODAY.text }),
    table,
    h('div', { class: 'tw-keyrow' }, ...TODAY.key.map((k) => {
      const chip = h('i');
      chip.style.background = k.colour;
      return h('span', {}, chip, k.name);
    })),
    h('div', { class: 'tw-dips' }, ...TODAY.cups.map((c, i) => h('button', { class: 'vsc-btn is-small', text: `Dip in ${c.name.toLowerCase()}`, attrs: { type: 'button', 'data-test': `dip-${i + 1}` }, on: { click: () => test(i) } }))),
    says,
    h('p', { class: 'tw-close', text: TODAY.close }),
    h('p', { class: 'tw-source', text: TODAY.note }),
  );
}
