// Two zodiacs at the campfire: the twelve animals of the Chinese calendar, found by a year, and the twelve signs of a
// horoscope, found by a day. Each comes with its story, and with what is known and what is only told. The year and the
// day that a student sets live on the open page alone: they are not kept and not sent.
import './zodiacs.css';
import { clamp } from '../core/math';
import { fill, h, icon } from '../ui/dom';
import { ANIMALS, animalOf, dateOf, DAYS, daysOf, elementOf, FACTS, lastDay, newYear, pairOf, ROUND, SAME_DAYS, signOn, starsOn, YEARS, ZODIAC } from './fireside/zodiacs.model';
import type { Page, PageApi } from './types';

type Part = 'animals' | 'signs';
const TABS: Record<Part, string> = { animals: 'Twelve animals', signs: 'Twelve signs' };
const SVG = 'http://www.w3.org/2000/svg';

export const page: Page = {
  title: 'Stories of the year',
  wide: true,
  render(body, api) {
    const show = (part: Part): void => {
      api.did(part === 'animals' ? 'beach-animals' : 'beach-signs');
      fill(
        body,
        h(
          'div',
          { class: 'zo' },
          h('div', { class: 'vsc-seg zo-tabs', attrs: { role: 'group', 'aria-label': 'Which zodiac' } }, ...(Object.keys(TABS) as Part[]).map((p) => h('button', { text: TABS[p], attrs: { type: 'button', 'aria-pressed': String(p === part), 'data-test': `zodiac-${p}` }, on: { click: () => p !== part && show(p) } }))),
          part === 'animals' ? animals(api) : signs(api),
        ),
      );
    };
    show(api.part === 'signs' ? 'signs' : 'animals');
  },
};

/** A wheel of twelve fields, the chosen one lit. `mark` draws what stands in a field, at its middle. */
function wheel(label: string, names: readonly string[], mark: (i: number, x: number, y: number) => SVGElement, choose: (i: number) => void): { element: SVGSVGElement; set(i: number): void } {
  const el = (tag: string, attrs: Record<string, string | number>): SVGElement => {
    const e = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
    return e;
  };
  const svg = el('svg', { viewBox: '-102 -102 204 204', class: 'zo-wheel', role: 'group', 'aria-label': label }) as SVGSVGElement;
  svg.append(el('circle', { r: 100, class: 'zo-rim' }));
  const fields = names.map((name, i) => {
    const at = (k: number, r: number): string => {
      const a = ((i + k) / 12) * Math.PI * 2 - Math.PI / 2;
      return `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`;
    };
    const mid = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const g = el('g', { class: 'zo-field', role: 'button', tabindex: 0, 'aria-label': name });
    g.append(el('path', { d: `M${at(-0.5, 97)}A97 97 0 0 1 ${at(0.5, 97)}L${at(0.5, 46)}A46 46 0 0 0 ${at(-0.5, 46)}Z` }), mark(i, Math.cos(mid) * 72, Math.sin(mid) * 72));
    g.addEventListener('click', () => choose(i));
    g.addEventListener('keydown', (e) => {
      const k = (e as KeyboardEvent).key;
      if (k !== 'Enter' && k !== ' ') return;
      e.preventDefault();
      e.stopPropagation();
      choose(i);
    });
    svg.append(g);
    return g;
  });
  return {
    element: svg,
    set(i) {
      fields.forEach((f, k) => {
        f.classList.toggle('is-on', k === i);
        f.setAttribute('aria-pressed', String(k === i));
      });
    },
  };
}
function letters(text: string, x: number, y: number, size: number): SVGElement {
  const t = document.createElementNS(SVG, 'text');
  t.textContent = text;
  for (const [k, v] of Object.entries({ x, y, 'font-size': size, 'text-anchor': 'middle', 'dominant-baseline': 'central' })) t.setAttribute(k, String(v));
  return t;
}

/** A slider with a button for one step on each side of it. */
function stepper(o: { label: string; min: number; max: number; value: number; test: string; text: (v: number) => string; change: (v: number) => void }): { element: HTMLElement; set(v: number): void } {
  const out = h('output', { class: 'zo-value vsc-num' });
  const range = h('input', { attrs: { type: 'range', min: o.min, max: o.max, step: 1, 'aria-label': o.label, 'data-test': `${o.test}-range` } });
  const paint = (v: number): void => {
    range.value = String(v);
    range.setAttribute('aria-valuetext', o.text(v));
    out.textContent = o.text(v);
  };
  const go = (v: number): void => {
    const to = clamp(v, o.min, o.max);
    paint(to);
    o.change(to);
  };
  range.addEventListener('input', () => go(Number(range.value)));
  range.addEventListener('keydown', (e) => e.stopPropagation());
  const step = (by: number, label: string, path: string): HTMLElement => h('button', { class: 'zo-step', attrs: { type: 'button', 'aria-label': label, 'data-test': `${o.test}-${by < 0 ? 'less' : 'more'}` }, on: { click: () => go(Number(range.value) + by) } }, icon(path, 22));
  paint(o.value);
  return { element: h('div', { class: 'zo-set' }, h('span', { class: 'zo-label', text: o.label }), out, h('div', { class: 'zo-slide' }, step(-1, 'One back', 'M15 5l-7 7 7 7'), range, step(1, 'One on', 'M9 5l7 7-7 7'))), set: paint };
}

/* ---------------------------------------------------------------- the animals */

function animals(api: PageApi): HTMLElement {
  // (it opens on the year that has the animal in the story's first place, not on a guess at the student's age)
  let year = 2020;
  const card = h('div', { class: 'zo-card', attrs: { 'aria-live': 'polite' } });
  const w = wheel('The twelve animals', ANIMALS.map((a) => a.name), (i, x, y) => letters(ANIMALS[i].zh, x, y, 27), (i) => {
    // the year of that animal nearest to the one that is set
    let to = year + ((i - animalOf(year) + 18) % 12) - 6;
    if (to < YEARS.from) to += 12;
    if (to > YEARS.to) to -= 12;
    api.sound('click');
    slide.set(to);
    set(to);
  });
  const middle = letters('', 0, 0, 36);
  middle.setAttribute('class', 'zo-middle');
  w.element.append(middle);
  const set = (y: number): void => {
    year = y;
    const [a, [element, zh]] = [ANIMALS[animalOf(y)], elementOf(y)];
    w.set(animalOf(y));
    middle.textContent = a.zh;
    fill(
      card,
      h('h3', { text: `${y}: ${element} ${a.name}` }),
      h('p', { class: 'zo-sub', text: `${pairOf(y)}年, ${zh}${a.zh}` }),
      h('p', { text: `This year ran from ${newYear(y)} ${y} to ${lastDay(y)} ${y + 1}. Somebody born in ${y} before ${newYear(y)} belongs to the ${ANIMALS[animalOf(y - 1)].name}.` }),
      h('p', { class: 'zo-tale' }, h('b', { text: 'In the story of the great race' }), a.race),
      h('p', { class: 'zo-more', text: `The ${a.name} comes back every 12 years, and the ${element} ${a.name} every ${ROUND}.` }),
    );
  };
  const slide = stepper({ label: 'Choose a year', min: YEARS.from, max: YEARS.to, value: year, test: 'zodiac-year', text: String, change: set });
  set(year);
  return h(
    'div',
    { class: 'zo-main' },
    h('div', { class: 'zo-left' }, w.element, slide.element),
    h('div', { class: 'zo-right' }, card, h('p', { class: 'zo-lead', text: 'The Jade Emperor called the animals to a race across a river. The first twelve each got a year. That is the story. This is what is known:' }), ...FACTS.map((f) => h('section', { class: 'zo-fact' }, h('h4', { text: f.head }), h('p', { text: f.text })))),
  );
}

/* ---------------------------------------------------------------- the signs */

function signs(api: PageApi): HTMLElement {
  let day = 79;
  const card = h('div', { class: 'zo-card', attrs: { 'aria-live': 'polite' } });
  const drawn = (i: number, x: number, y: number, size: number): SVGElement => {
    const p = document.createElementNS(SVG, 'path');
    p.setAttribute('d', ZODIAC[i].path);
    p.setAttribute('class', 'zo-pen');
    p.setAttribute('transform', `translate(${x - size / 2} ${y - size / 2}) scale(${size / 24})`);
    return p;
  };
  const first = ZODIAC.map((_, i) => {
    let d = 0;
    while (!(signOn(d) === i && signOn((d + DAYS - 1) % DAYS) !== i)) d++;
    return d;
  });
  const w = wheel('The twelve signs', ZODIAC.map((z) => z.name), (i, x, y) => drawn(i, x, y, 28), (i) => {
    api.sound('click');
    slide.set(first[i]);
    set(first[i]);
  });
  const middle = document.createElementNS(SVG, 'g');
  middle.setAttribute('class', 'zo-middle');
  w.element.append(middle);
  const set = (d: number): void => {
    day = d;
    const i = signOn(d);
    const z = ZODIAC[i];
    const stars = starsOn(d);
    w.set(i);
    middle.replaceChildren(drawn(i, 0, 0, 44));
    fill(
      card,
      h('h3', { text: `${dateOf(d).text}: ${z.name}` }),
      h('p', { class: 'zo-sub', text: `${z.meaning}, ${daysOf(i)}` }),
      h('p', { class: 'zo-tale' }, h('b', { text: 'The story behind it' }), z.tale),
      h('p', { class: 'zo-more' }, h('b', { text: 'Look at the real sky' }), `On ${dateOf(d).text} the Sun stands in front of the stars of ${stars}.`),
    );
  };
  const slide = stepper({ label: 'Choose a day', min: 0, max: DAYS - 1, value: day, test: 'zodiac-day', text: (v) => dateOf(v).text, change: set });
  set(day);
  const fact = (head: string, text: string): HTMLElement => h('section', { class: 'zo-fact' }, h('h4', { text: head }), h('p', { text }));
  return h(
    'div',
    { class: 'zo-main' },
    h('div', { class: 'zo-left' }, w.element, slide.element),
    h(
      'div',
      { class: 'zo-right' },
      card,
      fact('Why sign and stars do not match', `The signs were fixed to the seasons about 2,000 years ago. Since then the slow swing of the Earth’s axis has moved the stars on. Today the two agree on only ${SAME_DAYS} days of the year.`),
      fact('Does the sign shape you?', 'No. When scientists tested it, horoscopes did no better than guessing. The stories are still among the oldest that people tell.'),
      fact('Go and see', 'The zodiac station on the star hill at the camp turns the sky back to the time when the signs fitted.'),
    ),
  );
}
