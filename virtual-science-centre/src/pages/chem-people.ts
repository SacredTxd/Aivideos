// The chemists on the walls of the Chemistry works, to read about at leisure: the portrait larger, what each of them did,
// why it matters, and where the words come from. Pressing a portrait in the laboratory opens the page at that chemist,
// and the row of small portraits leads to the others.
import './chem-people.css';
import { fill, h } from '../ui/dom';
import { looked, paintPortrait, PEOPLE, personOf, PORTRAIT, type PersonId } from '../world/chem/people';
import type { Page } from './types';

/** what stands under the small portraits */
const SHORT: Record<PersonId, string> = { lavoisier: 'Lavoisier', mendeleev: 'Mendeleev', curie: 'Curie', ball: 'Ball', hou: 'Hou', hodgkin: 'Hodgkin', franklin: 'Franklin', zewail: 'Zewail' };

/** (a word joiner on each side of the hyphen keeps "X-ray" on one line) */
const joined = (t: string): string => t.replace(/X-ray/g, 'X\u2060-\u2060ray');

/** Paint a portrait as large as its canvas is on the screen. */
function paint(art: HTMLCanvasElement, id: PersonId): void {
  const w = Math.round(art.clientWidth * Math.min(2, window.devicePixelRatio || 1));
  if (!w || art.width === w) return;
  art.width = w;
  art.height = Math.round(w / PORTRAIT);
  paintPortrait(art.getContext('2d')!, id, art.width, art.height);
}

export const page: Page = {
  title: 'Eight portraits',
  wide: true,
  render(body, api) {
    const sheet = h('article', { class: 'cp-sheet', attrs: { 'aria-live': 'polite' } });
    const small = PEOPLE.map((p) => {
      const art = h('canvas', { attrs: { 'aria-hidden': 'true' } });
      art.style.aspectRatio = String(PORTRAIT);
      const button = h('button', { attrs: { type: 'button', 'aria-label': p.name }, on: { click: () => show(p.id, true) } }, art, h('span', { text: SHORT[p.id] }));
      return { id: p.id, art, button };
    });
    const large = h('canvas', { attrs: { role: 'img' } });
    large.style.aspectRatio = String(PORTRAIT);
    let now: PersonId = looked.person;
    const show = (id: PersonId, pressed = false): void => {
      if (pressed && id === now) return;
      if (pressed) api.sound('click');
      now = looked.person = id;
      const p = personOf(id);
      for (const s of small) s.button.setAttribute('aria-pressed', String(s.id === id));
      large.setAttribute('aria-label', p.alt);
      // painted afresh for the new chemist
      large.width = 1;
      const name = h('h3', { text: p.name });
      if (p.written) name.append(h('span', { text: p.written, attrs: { lang: 'zh-Hans' } }));
      fill(
        sheet,
        h('figure', { class: 'cp-art' }, large),
        h(
          'div',
          { class: 'cp-text' },
          h('header', {}, name, h('p', { class: 'cp-years', text: p.years })),
          h('p', { class: 'cp-saying', text: p.saying.from ? `“${p.saying.text}”` : p.saying.text }, p.saying.from ? h('small', { text: `(${p.saying.from})` }) : null),
          ...p.story.map((t) => h('p', { text: joined(t) })),
          h('section', {}, h('h4', { text: 'Why it matters' }), h('p', { text: p.matters })),
          h('ul', { class: 'cp-src' }, h('li', {}, h('b', { text: 'Sources' })), ...p.sources.map((s) => h('li', { text: s }))),
        ),
      );
      paint(large, id);
    };
    fill(body, h('div', { class: 'cp' }, h('div', { class: 'cp-row', attrs: { role: 'group', 'aria-label': 'Chemists' } }, ...small.map((s) => s.button)), sheet));
    show(now);
    const watch = new ResizeObserver(() => {
      paint(large, now);
      for (const s of small) paint(s.art, s.id);
    });
    watch.observe(body);
    watch.observe(large);
    return () => watch.disconnect();
  },
};
